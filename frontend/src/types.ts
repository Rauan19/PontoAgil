export type StatusAgendamento =
  | 'PENDENTE'
  | 'CONFIRMADO'
  | 'CANCELADO'
  | 'CONCLUIDO';

export type Role = 'OWNER' | 'BARBEIRO' | 'CLIENTE';

export type Servico = {
  id: string;
  nome: string;
  preco: string;
  duracaoMin: number;
  ativo: boolean;
  criadoEm: string;
};

export type UsuarioBarbeiro = {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  role: Role;
  ativo: boolean;
  criadoEm: string;
};

export type Cliente = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  ativo: boolean;
  criadoEm: string;
};

export type Agendamento = {
  id: string;
  dataHora: string;
  status: StatusAgendamento;
  observacao: string | null;
  /** Motivo informado pela equipe ao cancelar (cliente vê na área dele). */
  motivoCancelamento?: string | null;
  criadoEm: string;
  cliente: Cliente;
  servico: Servico;
  usuario: UsuarioBarbeiro;
};

/** Plano da barbearia (backend: `FREE` | `PRO`). */
export type PlanoTenant = 'FREE' | 'PRO';

export type TenantMe = {
  id: string;
  nome: string;
  slug: string;
  /** `YYYY-MM` do mês em que `slugChangesCount` foi contabilizado. */
  slugChangesMonth?: string | null;
  /** Alterações de slug já feitas nesse mês (máx. 2). */
  slugChangesCount?: number;
  plano: PlanoTenant | string;
  /** Fim do trial (3 dias após registro). Ausente/`null` = tenant legado sem trial rastreado. */
  trialEndsAt?: string | null;
  ativo: boolean;
  criadoEm: string;
};

export type DisponibilidadeBarbeiro = {
  id: string;
  diaSemana: number;
  inicioMin: number;
  fimMin: number;
  ativo: boolean;
  criadoEm: string;
};

export type BloqueioAgenda = {
  id: string;
  inicio: string;
  fim: string;
  motivo: string | null;
  criadoEm: string;
};

export type DisponibilidadePayload = {
  disponibilidade: DisponibilidadeBarbeiro[];
  bloqueios: BloqueioAgenda[];
};
