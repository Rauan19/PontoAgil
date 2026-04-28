import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { StatusAgendamento } from '../../common/enums/status-agendamento.enum';
import { AgendamentoService } from '../agendamento/agendamento.service';
import {
  addMinutes,
  intervalosSobrepostos,
} from '../agendamento/agendamento.utils';
import { Agendamento } from '../agendamento/agendamento.entity';
import { ClienteService } from '../cliente/cliente.service';
import { ConexaoWhatsappSession } from '../conexao-whatsapp/conexao-whatsapp.session';
import { Servico } from '../servico/servico.entity';
import { TenantService } from '../tenant/tenant.service';
import { Usuario } from '../usuario/usuario.entity';
import { HorariosDisponiveisQueryDto } from './dto/horarios-disponiveis-query.dto';
import { PublicAgendamentoDto } from './dto/public-agendamento.dto';
import { DisponibilidadeBarbeiro } from '../disponibilidade/disponibilidade.entity';
import { BloqueioAgenda } from '../disponibilidade/bloqueio.entity';

const SLOT_MIN = 30;
const DURACAO_PADRAO_MIN = 30;

@Injectable()
export class PublicService {
  constructor(
    private readonly tenantService: TenantService,
    private readonly clienteService: ClienteService,
    private readonly agendamentoService: AgendamentoService,
    private readonly wa: ConexaoWhatsappSession,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Servico)
    private readonly servicoRepo: Repository<Servico>,
    @InjectRepository(Agendamento)
    private readonly agendamentoRepo: Repository<Agendamento>,
    @InjectRepository(DisponibilidadeBarbeiro)
    private readonly dispRepo: Repository<DisponibilidadeBarbeiro>,
    @InjectRepository(BloqueioAgenda)
    private readonly blockRepo: Repository<BloqueioAgenda>,
  ) {}

  async resumoBarbearia(slug: string) {
    const t = await this.tenantService.findBySlugPublic(slug);
    return { nome: t.nome, slug: t.slug, tenantId: t.id };
  }

  async listarServicos(slug: string) {
    const t = await this.tenantService.findBySlugPublic(slug);
    return this.servicoRepo.find({
      where: { tenant: { id: t.id }, ativo: true },
      order: { nome: 'ASC' },
    });
  }

  async listarBarbeiros(slug: string) {
    const t = await this.tenantService.findBySlugPublic(slug);
    return this.usuarioRepo.find({
      where: {
        tenant: { id: t.id },
        ativo: true,
        role: In([Role.OWNER, Role.BARBEIRO]),
      },
      order: { nome: 'ASC' },
    });
  }

  async horariosDisponiveis(slug: string, q: HorariosDisponiveisQueryDto) {
    const t = await this.tenantService.findBySlugPublic(slug);
    const barbeiro = await this.usuarioRepo.findOne({
      where: { id: q.usuarioId, tenant: { id: t.id }, ativo: true },
    });
    if (!barbeiro) {
      throw new NotFoundException('Barbeiro não encontrado.');
    }

    let duracao = DURACAO_PADRAO_MIN;
    if (q.servicoId) {
      const servico = await this.servicoRepo.findOne({
        where: { id: q.servicoId, tenant: { id: t.id }, ativo: true },
      });
      if (!servico) {
        throw new BadRequestException(
          'Serviço não encontrado ou não está disponível para agendamento.',
        );
      }
      duracao = servico.duracaoMin;
    }

    const [y, m, d] = q.data.split('-').map(Number);
    const inicioDia = new Date(y, m - 1, d, 0, 0, 0, 0);
    const fimDia = new Date(y, m - 1, d, 23, 59, 59, 999);
    const diaSemana = inicioDia.getDay();

    const disponibilidade = await this.dispRepo.find({
      where: {
        tenant: { id: t.id },
        usuario: { id: q.usuarioId },
        diaSemana,
        ativo: true,
      },
      order: { inicioMin: 'ASC' },
    });

    if (disponibilidade.length === 0) {
      return { horarios: [] };
    }

    const agendamentos = await this.agendamentoRepo.find({
      where: {
        tenant: { id: t.id },
        usuario: { id: q.usuarioId },
        status: Not(StatusAgendamento.CANCELADO),
      },
      relations: { servico: true },
    });

    const bloqueios = await this.blockRepo.find({
      where: { tenant: { id: t.id }, usuario: { id: q.usuarioId } },
      order: { inicio: 'ASC' },
    });

    const ocupados = agendamentos.filter((a) => {
      const dh = new Date(a.dataHora);
      return (
        dh.getFullYear() === y &&
        dh.getMonth() === m - 1 &&
        dh.getDate() === d
      );
    });

    const slots: string[] = [];
    const agora = new Date();
    for (const disp of disponibilidade) {
      const iniDisp = new Date(y, m - 1, d, 0, 0, 0, 0);
      iniDisp.setMinutes(disp.inicioMin);
      const fimDisp = new Date(y, m - 1, d, 0, 0, 0, 0);
      fimDisp.setMinutes(disp.fimMin);

      for (
        let cur = iniDisp.getTime();
        cur < fimDisp.getTime();
        cur += SLOT_MIN * 60_000
      ) {
        const inicioSlot = new Date(cur);
        const fimSlot = addMinutes(inicioSlot, duracao);
        if (fimSlot > fimDisp) break;

        if (inicioSlot < agora) continue;

        let livre = true;
        for (const a of ocupados) {
          if (
            intervalosSobrepostos(
              inicioSlot,
              duracao,
              a.dataHora,
              a.servico.duracaoMin,
            )
          ) {
            livre = false;
            break;
          }
        }
        if (!livre) continue;

        for (const b of bloqueios) {
          // overlap slot interval with block interval
          if (inicioSlot < b.fim && fimSlot > b.inicio) {
            livre = false;
            break;
          }
        }
        if (!livre) continue;

        slots.push(inicioSlot.toISOString());
      }
    }

    return { horarios: slots };
  }

  async criarAgendamento(
    slug: string,
    dto: PublicAgendamentoDto,
    user?: JwtUsuarioPayload,
  ) {
    const t = await this.tenantService.findBySlugPublic(slug);

    const servico = await this.servicoRepo.findOne({
      where: { id: dto.servicoId, tenant: { id: t.id }, ativo: true },
    });
    if (!servico) {
      throw new BadRequestException(
        'Serviço não encontrado ou não está disponível para agendamento.',
      );
    }

    const barbeiro = await this.usuarioRepo.findOne({
      where: { id: dto.usuarioId, tenant: { id: t.id }, ativo: true },
    });
    if (!barbeiro) {
      throw new BadRequestException('Barbeiro não encontrado ou inativo.');
    }

    let cliente;
    if (user?.role === Role.CLIENTE && user.clienteId) {
      if (user.tenantId !== t.id) {
        throw new ForbiddenException(
          'Esta sessão é de outra barbearia. Saia da conta ou entre com o login de cliente desta barbearia.',
        );
      }
      const c = await this.clienteService.findAtivoPorId(t.id, user.clienteId);
      if (!c) {
        throw new ForbiddenException('Cliente não encontrado nesta barbearia.');
      }
      cliente = c;
    } else {
      const nome = dto.nome?.trim();
      const telefone = dto.telefone?.trim();
      const email = dto.email?.trim().toLowerCase();
      const senha = dto.senha;
      const senhaConfirmacao = dto.senhaConfirmacao;
      if (!nome || !telefone || !email || !senha || !senhaConfirmacao) {
        throw new BadRequestException(
          'Preencha nome, telefone, e-mail, senha e confirmação — ou entre com sua conta de cliente.',
        );
      }
      cliente = await this.clienteService.findOrCreatePorTelefone(
        t.id,
        nome,
        telefone,
        email,
        senha,
        senhaConfirmacao,
      );
    }

    await this.agendamentoService.assertSemConflitoHorario(
      t.id,
      dto.usuarioId,
      dto.dataHora,
      servico.duracaoMin,
    );

    const ag = this.agendamentoRepo.create({
      dataHora: dto.dataHora,
      observacao: dto.observacao?.trim() ?? null,
      status: StatusAgendamento.PENDENTE,
      tenant: t,
      cliente,
      servico,
      usuario: barbeiro,
    });
    const saved = await this.agendamentoRepo.save(ag);

    void this.wa.sendText(
      t.id,
      barbeiro.id,
      barbeiro.telefone,
      `Novo agendamento PENDENTE: ${cliente.nome} · ${servico.nome} · ${new Date(saved.dataHora).toLocaleString('pt-BR')}`,
    );

    return saved;
  }
}
