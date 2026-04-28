import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, In, Not, Repository, SelectQueryBuilder } from 'typeorm';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { StatusAgendamento } from '../../common/enums/status-agendamento.enum';
import { Cliente } from '../cliente/cliente.entity';
import { Servico } from '../servico/servico.entity';
import { Usuario } from '../usuario/usuario.entity';
import { Agendamento } from './agendamento.entity';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto';
import { ListAgendamentosQueryDto } from './dto/list-agendamentos-query.dto';
import { CancelClienteDto } from './dto/cancel-cliente.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { addMinutes, intervalosSobrepostos } from './agendamento.utils';
import { ConexaoWhatsappSession } from '../conexao-whatsapp/conexao-whatsapp.session';

@Injectable()
export class AgendamentoService {
  constructor(
    @InjectRepository(Agendamento)
    private readonly agendamentoRepo: Repository<Agendamento>,
    @InjectRepository(Servico)
    private readonly servicoRepo: Repository<Servico>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Cliente)
    private readonly clienteRepo: Repository<Cliente>,
    private readonly wa: ConexaoWhatsappSession,
  ) {}

  async assertSemConflitoHorario(
    tenantId: string,
    usuarioId: string,
    dataHora: Date,
    duracaoMin: number,
    ignorarAgendamentoId?: string,
  ): Promise<void> {
    const existentes = await this.agendamentoRepo.find({
      where: {
        tenant: { id: tenantId },
        usuario: { id: usuarioId },
        status: Not(StatusAgendamento.CANCELADO),
      },
      relations: { servico: true },
    });
    for (const a of existentes) {
      if (ignorarAgendamentoId && a.id === ignorarAgendamentoId) continue;
      if (
        intervalosSobrepostos(
          dataHora,
          duracaoMin,
          a.dataHora,
          a.servico.duracaoMin,
        )
      ) {
        throw new BadRequestException(
          'Este horário conflita com outro agendamento do mesmo barbeiro.',
        );
      }
    }
  }

  private applyAgendamentoListFilters(
    qb: SelectQueryBuilder<Agendamento>,
    tenantId: string,
    user: JwtUsuarioPayload,
    q: ListAgendamentosQueryDto,
  ) {
    qb.where('a.tenant_id = :tenantId', { tenantId });

    if (user.role === Role.BARBEIRO) {
      qb.andWhere('a.usuario_id = :uid', { uid: user.usuarioId });
    } else if (user.role === Role.CLIENTE) {
      if (!user.clienteId) {
        throw new ForbiddenException('Conta de cliente inválida.');
      }
      qb.andWhere('a.cliente_id = :cid', { cid: user.clienteId });
    } else if (q.usuarioId) {
      qb.andWhere('a.usuario_id = :filtroUid', { filtroUid: q.usuarioId });
    }

    if (q.status) {
      qb.andWhere('a.status = :st', { st: q.status });
    }

    if (q.data) {
      const [y, m, d] = q.data.split('-').map(Number);
      const inicio = new Date(y, m - 1, d, 0, 0, 0, 0);
      const fim = addMinutes(inicio, 24 * 60);
      qb.andWhere('a.data_hora >= :ini AND a.data_hora < :fim', {
        ini: inicio,
        fim,
      });
    } else if (q.dataInicio && q.dataFim) {
      const [y1, m1, d1] = q.dataInicio.split('-').map(Number);
      const [y2, m2, d2] = q.dataFim.split('-').map(Number);
      const iniR = new Date(y1, m1 - 1, d1, 0, 0, 0, 0);
      const ultimoDia = new Date(y2, m2 - 1, d2, 0, 0, 0, 0);
      const fimR = addMinutes(ultimoDia, 24 * 60);
      qb.andWhere('a.data_hora >= :iniR AND a.data_hora < :fimR', {
        iniR,
        fimR,
      });
    }

    const b = q.busca?.trim();
    if (b) {
      const likeNome = `%${b.toLowerCase()}%`;
      const digits = b.replace(/\D/g, '');
      qb.andWhere(
        new Brackets((w) => {
          w.where('LOWER(c.nome) LIKE :likeNome', { likeNome }).orWhere(
            'LOWER(s.nome) LIKE :likeNome',
            { likeNome },
          );
          if (digits.length >= 3) {
            w.orWhere(`regexp_replace(c.telefone, '[^0-9]', '', 'g') LIKE :likeTel`, {
              likeTel: `%${digits}%`,
            });
          }
        }),
      );
    }
  }

  /**
   * Totais e somas no mesmo filtro da listagem (útil com paginação na UI).
   */
  async resumo(tenantId: string, user: JwtUsuarioPayload, q: ListAgendamentosQueryDto) {
    const qb = this.agendamentoRepo
      .createQueryBuilder('a')
      .leftJoin('a.cliente', 'c')
      .innerJoin('a.servico', 's');

    this.applyAgendamentoListFilters(qb, tenantId, user, q);

    const total = await qb.clone().getCount();

    const grouped = await qb
      .clone()
      .select('a.status', 'status')
      .addSelect('COUNT(a.id)', 'cnt')
      .addSelect('COALESCE(SUM(s.preco), 0)', 'soma')
      .groupBy('a.status')
      .getRawMany();

    const porStatus: Record<StatusAgendamento, number> = {
      PENDENTE: 0,
      CONFIRMADO: 0,
      CANCELADO: 0,
      CONCLUIDO: 0,
    };
    let faturado = 0;
    let previsto = 0;
    for (const row of grouped) {
      const st = row.status as StatusAgendamento;
      porStatus[st] = parseInt(String(row.cnt), 10) || 0;
      const soma = Number(row.soma) || 0;
      if (st === StatusAgendamento.CONCLUIDO) faturado += soma;
      if (st === StatusAgendamento.PENDENTE || st === StatusAgendamento.CONFIRMADO) {
        previsto += soma;
      }
    }

    return { total, porStatus, faturado, previsto };
  }

  /**
   * Totais por profissional (dono vê toda a equipe). Barbeiros não podem chamar este método.
   */
  async resumoEquipe(tenantId: string, user: JwtUsuarioPayload, q: ListAgendamentosQueryDto) {
    if (user.role !== Role.OWNER) {
      throw new ForbiddenException(
        'Somente o dono da barbearia pode ver o faturamento consolidado da equipe.',
      );
    }

    const qb = this.agendamentoRepo
      .createQueryBuilder('a')
      .innerJoin('a.usuario', 'u')
      .innerJoin('a.servico', 's')
      .leftJoin('a.cliente', 'c');
    this.applyAgendamentoListFilters(qb, tenantId, user, q);

    const stConc = StatusAgendamento.CONCLUIDO;
    const stPen = [StatusAgendamento.PENDENTE, StatusAgendamento.CONFIRMADO];

    const raw = await qb
      .clone()
      .select('u.id', 'barbeiro_id')
      .addSelect('u.nome', 'barbeiro_nome')
      .addSelect('COUNT(a.id)', 'total_agg')
      .addSelect(
        `COALESCE(SUM(CASE WHEN a.status = :stConc THEN CAST(s.preco AS DECIMAL) ELSE 0 END), 0)`,
        'faturado_agg',
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN a.status IN (:...stPen) THEN CAST(s.preco AS DECIMAL) ELSE 0 END), 0)`,
        'previsto_agg',
      )
      .setParameter('stConc', stConc)
      .setParameter('stPen', stPen)
      .groupBy('u.id')
      .addGroupBy('u.nome')
      .orderBy('u.nome', 'ASC')
      .getRawMany<Record<string, string>>();

    const linhas = raw.map((row) => ({
      usuarioId: row.barbeiro_id,
      nome: row.barbeiro_nome,
      total: parseInt(String(row.total_agg), 10) || 0,
      faturado: Number(row.faturado_agg) || 0,
      previsto: Number(row.previsto_agg) || 0,
    }));

    const totais = linhas.reduce(
      (acc, r) => ({
        total: acc.total + r.total,
        faturado: acc.faturado + r.faturado,
        previsto: acc.previsto + r.previsto,
      }),
      { total: 0, faturado: 0, previsto: 0 },
    );

    return { linhas, totais };
  }

  async list(tenantId: string, user: JwtUsuarioPayload, q: ListAgendamentosQueryDto) {
    const dir = q.ordem === 'desc' ? 'DESC' : 'ASC';

    if (q.limite != null && q.limite > 0) {
      const limite = q.limite;
      const pagina = q.pagina != null && q.pagina > 0 ? q.pagina : 1;

      const countQb = this.agendamentoRepo
        .createQueryBuilder('a')
        .leftJoin('a.cliente', 'c')
        .leftJoin('a.servico', 's');
      this.applyAgendamentoListFilters(countQb, tenantId, user, q);
      const total = await countQb.getCount();

      // TypeORM 0.3: skip/take + vários JOIN + orderBy em getMany() pode estourar
      // "databaseName" em createOrderByCombinedWithSelectExpression. Paginar só em `a.id` e depois carregar relações.
      const idsQb = this.agendamentoRepo
        .createQueryBuilder('a')
        .select('a.id')
        .leftJoin('a.cliente', 'c')
        .leftJoin('a.servico', 's');
      this.applyAgendamentoListFilters(idsQb, tenantId, user, q);
      idsQb.orderBy('a.data_hora', dir).skip((pagina - 1) * limite).take(limite);
      const idRows = await idsQb.getRawMany<Record<string, unknown>>();
      const ids = idRows
        .map((row) => {
          for (const v of Object.values(row)) {
            if (typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v)) return v;
          }
          return null;
        })
        .filter((id): id is string => id !== null);

      if (ids.length === 0) {
        return { items: [], total, pagina, limite };
      }

      const loaded = await this.agendamentoRepo.find({
        where: { id: In(ids), tenant: { id: tenantId } },
        relations: { cliente: true, servico: true, usuario: true },
      });
      const ordem = new Map(ids.map((id, i) => [id, i]));
      loaded.sort((x, y) => (ordem.get(x.id) ?? 0) - (ordem.get(y.id) ?? 0));

      return { items: loaded, total, pagina, limite };
    }

    const qb = this.agendamentoRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.cliente', 'c')
      .leftJoinAndSelect('a.servico', 's')
      .leftJoinAndSelect('a.usuario', 'u');
    this.applyAgendamentoListFilters(qb, tenantId, user, q);
    qb.orderBy('a.data_hora', dir);
    const items = await qb.getMany();
    return { items, total: items.length };
  }

  async createInterno(tenantId: string, user: JwtUsuarioPayload, dto: CreateAgendamentoDto) {
    if (user.role === Role.CLIENTE) {
      throw new ForbiddenException('Clientes não podem criar agendamentos por aqui.');
    }
    let usuarioId = dto.usuarioId;
    if (user.role === Role.BARBEIRO && usuarioId !== user.usuarioId) {
      throw new ForbiddenException(
        'Você só pode criar agendamentos para si mesmo.',
      );
    }

    const dataHora = new Date(dto.dataHora);
    if (Number.isNaN(dataHora.getTime())) {
      throw new BadRequestException('Data e hora inválidas.');
    }

    const servico = await this.servicoRepo.findOne({
      where: { id: dto.servicoId, tenant: { id: tenantId }, ativo: true },
    });
    if (!servico) {
      throw new BadRequestException(
        'Serviço não encontrado, inativo ou não pertence a esta barbearia.',
      );
    }

    const barbeiro = await this.usuarioRepo.findOne({
      where: { id: usuarioId, tenant: { id: tenantId }, ativo: true },
    });
    if (!barbeiro) {
      throw new BadRequestException(
        'Barbeiro não encontrado, inativo ou não pertence a esta barbearia.',
      );
    }

    const cliente = await this.clienteRepo.findOne({
      where: { id: dto.clienteId, tenant: { id: tenantId }, ativo: true },
    });
    if (!cliente) {
      throw new BadRequestException(
        'Cliente não encontrado, inativo ou não pertence a esta barbearia.',
      );
    }

    await this.assertSemConflitoHorario(
      tenantId,
      usuarioId,
      dataHora,
      servico.duracaoMin,
    );

    const ag = this.agendamentoRepo.create({
      dataHora,
      observacao: dto.observacao?.trim() ?? null,
      status: StatusAgendamento.PENDENTE,
      tenant: { id: tenantId },
      cliente,
      servico,
      usuario: barbeiro,
    });
    const saved = await this.agendamentoRepo.save(ag);

    // Notifica o barbeiro no WhatsApp dele (mensagem para si) sobre novo pendente.
    // Falha aqui não deve impedir o agendamento.
    void this.wa.sendText(
      tenantId,
      barbeiro.id,
      barbeiro.telefone,
      `Novo agendamento PENDENTE: ${cliente.nome} · ${servico.nome} · ${new Date(saved.dataHora).toLocaleString('pt-BR')}`,
    );

    return saved;
  }

  private async getAgendamentoDoTenant(tenantId: string, id: string) {
    const a = await this.agendamentoRepo.findOne({
      where: { id, tenant: { id: tenantId } },
      relations: { usuario: true, cliente: true, servico: true },
    });
    if (!a) {
      throw new NotFoundException('Agendamento não encontrado.');
    }
    return a;
  }

  async updateStatus(
    tenantId: string,
    id: string,
    dto: UpdateStatusDto,
    user: JwtUsuarioPayload,
  ) {
    const a = await this.getAgendamentoDoTenant(tenantId, id);
    if (user.role === Role.CLIENTE) {
      throw new ForbiddenException('Você não pode alterar o status deste agendamento.');
    }
    if (user.role === Role.BARBEIRO && a.usuario.id !== user.usuarioId) {
      throw new ForbiddenException(
        'Você não pode alterar agendamentos de outro barbeiro.',
      );
    }
    if (dto.status === StatusAgendamento.CANCELADO) {
      const m = dto.motivoCancelamento?.trim();
      a.motivoCancelamento = m && m.length > 0 ? m : null;
    }
    const prev = a.status;
    a.status = dto.status;
    const saved = await this.agendamentoRepo.save(a);

    // Se confirmou, avisa o cliente via WhatsApp do barbeiro.
    if (prev !== StatusAgendamento.CONFIRMADO && dto.status === StatusAgendamento.CONFIRMADO) {
      void this.wa.sendText(
        tenantId,
        saved.usuario.id,
        saved.cliente.telefone,
        `Agendamento CONFIRMADO: ${saved.servico?.nome ?? ''} · ${new Date(saved.dataHora).toLocaleString('pt-BR')}. Qualquer coisa me chame aqui.`,
      );
    }

    return saved;
  }

  async cancelar(tenantId: string, id: string, user: JwtUsuarioPayload) {
    const a = await this.getAgendamentoDoTenant(tenantId, id);
    if (user.role === Role.CLIENTE) {
      if (!user.clienteId || a.cliente.id !== user.clienteId) {
        throw new ForbiddenException('Você não pode cancelar este agendamento.');
      }
    }
    if (user.role === Role.BARBEIRO && a.usuario.id !== user.usuarioId) {
      throw new ForbiddenException(
        'Você não pode cancelar agendamentos de outro barbeiro.',
      );
    }
    a.status = StatusAgendamento.CANCELADO;
    /** Cancelamento via DELETE (equipe): sem motivo no fluxo legado. */
    a.motivoCancelamento = null;
    await this.agendamentoRepo.save(a);
    return { message: 'Agendamento cancelado com sucesso.' };
  }

  async cancelarCliente(
    tenantId: string,
    id: string,
    user: JwtUsuarioPayload,
    dto: CancelClienteDto,
  ) {
    if (user.role !== Role.CLIENTE) {
      throw new ForbiddenException(
        'Esta rota é só para clientes. A equipe usa cancelar pela agenda.',
      );
    }
    const a = await this.getAgendamentoDoTenant(tenantId, id);
    if (!user.clienteId || a.cliente.id !== user.clienteId) {
      throw new ForbiddenException('Você não pode cancelar este agendamento.');
    }
    if (
      a.status !== StatusAgendamento.PENDENTE &&
      a.status !== StatusAgendamento.CONFIRMADO
    ) {
      throw new BadRequestException(
        'Só é possível cancelar agendamentos pendentes ou confirmados.',
      );
    }
    a.status = StatusAgendamento.CANCELADO;
    const m = dto.motivoCancelamento?.trim();
    a.motivoCancelamento = m && m.length > 0 ? m : null;
    await this.agendamentoRepo.save(a);
    return { message: 'Agendamento cancelado com sucesso.' };
  }
}
