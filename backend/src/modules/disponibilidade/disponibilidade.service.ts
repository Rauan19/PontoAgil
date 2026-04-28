import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Not, Repository } from 'typeorm';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { StatusAgendamento } from '../../common/enums/status-agendamento.enum';
import { Agendamento } from '../agendamento/agendamento.entity';
import { addMinutes, intervalosSobrepostos } from '../agendamento/agendamento.utils';
import { BloqueioAgenda } from './bloqueio.entity';
import { DisponibilidadeBarbeiro } from './disponibilidade.entity';
import { CreateBloqueioDto } from './dto/create-bloqueio.dto';
import { SaveDisponibilidadeDto } from './dto/save-disponibilidade.dto';

function assertPodeEditar(user: JwtUsuarioPayload, usuarioId: string) {
  if (user.role === Role.BARBEIRO && user.usuarioId !== usuarioId) {
    throw new ForbiddenException('Você só pode editar a sua própria disponibilidade.');
  }
}

@Injectable()
export class DisponibilidadeService {
  constructor(
    @InjectRepository(DisponibilidadeBarbeiro)
    private readonly dispRepo: Repository<DisponibilidadeBarbeiro>,
    @InjectRepository(BloqueioAgenda)
    private readonly blockRepo: Repository<BloqueioAgenda>,
    @InjectRepository(Agendamento)
    private readonly agendamentoRepo: Repository<Agendamento>,
  ) {}

  async get(tenantId: string, user: JwtUsuarioPayload, usuarioId: string) {
    assertPodeEditar(user, usuarioId);
    const [disp, blocks] = await Promise.all([
      this.dispRepo.find({
        where: { tenant: { id: tenantId }, usuario: { id: usuarioId } },
        order: { diaSemana: 'ASC', inicioMin: 'ASC' },
      }),
      this.blockRepo.find({
        where: { tenant: { id: tenantId }, usuario: { id: usuarioId } },
        order: { inicio: 'DESC' },
        take: 100,
      }),
    ]);
    return { disponibilidade: disp, bloqueios: blocks };
  }

  async saveDisponibilidade(
    tenantId: string,
    user: JwtUsuarioPayload,
    usuarioId: string,
    dto: SaveDisponibilidadeDto,
  ) {
    assertPodeEditar(user, usuarioId);

    for (const it of dto.items) {
      if (it.fimMin <= it.inicioMin) {
        throw new BadRequestException('Fim deve ser maior que início.');
      }
    }

    await this.dispRepo.delete({ tenant: { id: tenantId }, usuario: { id: usuarioId } });
    const rows = dto.items.map((it) =>
      this.dispRepo.create({
        tenant: { id: tenantId } as any,
        usuario: { id: usuarioId } as any,
        diaSemana: it.diaSemana,
        inicioMin: it.inicioMin,
        fimMin: it.fimMin,
        ativo: it.ativo,
      }),
    );
    await this.dispRepo.save(rows);
    return { message: 'Disponibilidade salva.' };
  }

  async createBloqueio(
    tenantId: string,
    user: JwtUsuarioPayload,
    usuarioId: string,
    dto: CreateBloqueioDto,
  ) {
    assertPodeEditar(user, usuarioId);
    const inicio = new Date(dto.inicio);
    const fim = new Date(dto.fim);
    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
      throw new BadRequestException('Datas inválidas.');
    }
    if (fim <= inicio) {
      throw new BadRequestException('Fim deve ser maior que início.');
    }
    const block = this.blockRepo.create({
      tenant: { id: tenantId } as any,
      usuario: { id: usuarioId } as any,
      inicio,
      fim,
      motivo: dto.motivo?.trim() ? dto.motivo.trim() : null,
    });
    return this.blockRepo.save(block);
  }

  async deleteBloqueio(tenantId: string, user: JwtUsuarioPayload, usuarioId: string, id: string) {
    assertPodeEditar(user, usuarioId);
    await this.blockRepo.delete({ id, tenant: { id: tenantId }, usuario: { id: usuarioId } });
    return { message: 'Bloqueio removido.' };
  }

  async horariosLivresNoDia(
    tenantId: string,
    user: JwtUsuarioPayload,
    usuarioId: string,
    data: string,
    duracaoMin = 30,
  ) {
    assertPodeEditar(user, usuarioId);

    const [y, m, d] = data.split('-').map(Number);
    const inicioDia = new Date(y, m - 1, d, 0, 0, 0, 0);
    const fimDia = new Date(y, m - 1, d, 23, 59, 59, 999);
    const diaSemana = inicioDia.getDay();

    const disponibilidade = await this.dispRepo.find({
      where: {
        tenant: { id: tenantId },
        usuario: { id: usuarioId },
        diaSemana,
        ativo: true,
      },
      order: { inicioMin: 'ASC' },
    });

    if (disponibilidade.length === 0) return { horarios: [] };

    const [agendamentos, bloqueios] = await Promise.all([
      this.agendamentoRepo.find({
        where: {
          tenant: { id: tenantId },
          usuario: { id: usuarioId },
          status: Not(StatusAgendamento.CANCELADO),
        },
        relations: { servico: true },
      }),
      this.blockRepo.find({
        where: { tenant: { id: tenantId }, usuario: { id: usuarioId }, inicio: Between(inicioDia, fimDia) },
        order: { inicio: 'ASC' },
      }),
    ]);

    const ocupados = agendamentos.filter((a) => {
      const dh = new Date(a.dataHora);
      return dh.getFullYear() === y && dh.getMonth() === m - 1 && dh.getDate() === d;
    });

    const SLOT_MIN = 30;
    const agora = new Date();
    const slots: string[] = [];

    for (const disp of disponibilidade) {
      const iniDisp = new Date(y, m - 1, d, 0, 0, 0, 0);
      iniDisp.setMinutes(disp.inicioMin);
      const fimDisp = new Date(y, m - 1, d, 0, 0, 0, 0);
      fimDisp.setMinutes(disp.fimMin);

      for (let cur = iniDisp.getTime(); cur < fimDisp.getTime(); cur += SLOT_MIN * 60_000) {
        const inicioSlot = new Date(cur);
        const fimSlot = addMinutes(inicioSlot, duracaoMin);
        if (fimSlot > fimDisp) break;
        if (inicioSlot < agora) continue;

        let livre = true;
        for (const a of ocupados) {
          if (intervalosSobrepostos(inicioSlot, duracaoMin, a.dataHora, a.servico.duracaoMin)) {
            livre = false;
            break;
          }
        }
        if (!livre) continue;

        for (const b of bloqueios) {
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

  async listBloqueiosNoDia(tenantId: string, usuarioId: string, inicioDia: Date, fimDia: Date) {
    return this.blockRepo.find({
      where: {
        tenant: { id: tenantId },
        usuario: { id: usuarioId },
        inicio: Between(inicioDia, fimDia),
      },
      order: { inicio: 'ASC' },
    });
  }
}

