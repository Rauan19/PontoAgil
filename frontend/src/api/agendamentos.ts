import { apiFetch, parseApiError } from './http';
import type { Agendamento, StatusAgendamento } from '@/types';

export type ListAgParams = {
  data?: string;
  dataInicio?: string;
  dataFim?: string;
  usuarioId?: string;
  status?: StatusAgendamento;
  /** Padrão no backend: `asc`. Use `desc` na lista para o mais recente primeiro. */
  ordem?: 'asc' | 'desc';
  pagina?: number;
  limite?: number;
  busca?: string;
};

export type ListAgendamentosResponse = {
  items: Agendamento[];
  total: number;
  pagina?: number;
  limite?: number;
};

export type AgendamentosResumo = {
  total: number;
  porStatus: Record<StatusAgendamento, number>;
  faturado: number;
  previsto: number;
};

export type ResumoEquipeLinha = {
  usuarioId: string;
  nome: string;
  total: number;
  faturado: number;
  previsto: number;
};

export type ResumoEquipeResponse = {
  linhas: ResumoEquipeLinha[];
  totais: { total: number; faturado: number; previsto: number };
};

function appendListAgParams(sp: URLSearchParams, q: ListAgParams) {
  if (q.data) sp.set('data', q.data);
  if (q.dataInicio) sp.set('dataInicio', q.dataInicio);
  if (q.dataFim) sp.set('dataFim', q.dataFim);
  if (q.usuarioId) sp.set('usuarioId', q.usuarioId);
  if (q.status) sp.set('status', q.status);
  if (q.ordem) sp.set('ordem', q.ordem);
  if (q.pagina != null) sp.set('pagina', String(q.pagina));
  if (q.limite != null) sp.set('limite', String(q.limite));
  if (q.busca?.trim()) sp.set('busca', q.busca.trim());
}

export async function listAgendamentos(
  token: string,
  q: ListAgParams,
): Promise<ListAgendamentosResponse> {
  const sp = new URLSearchParams();
  appendListAgParams(sp, q);
  const qs = sp.toString();
  const res = await apiFetch(`/agendamentos${qs ? `?${qs}` : ''}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  const j = (await res.json()) as ListAgendamentosResponse | Agendamento[];
  if (Array.isArray(j)) {
    return { items: j, total: j.length };
  }
  return {
    items: j.items ?? [],
    total: typeof j.total === 'number' ? j.total : 0,
    pagina: j.pagina,
    limite: j.limite,
  };
}

export async function resumoAgendamentos(
  token: string,
  q: ListAgParams,
): Promise<AgendamentosResumo> {
  const sp = new URLSearchParams();
  appendListAgParams(sp, {
    ...q,
    pagina: undefined,
    limite: undefined,
  });
  const qs = sp.toString();
  const res = await apiFetch(`/agendamentos/resumo${qs ? `?${qs}` : ''}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as AgendamentosResumo;
}

/** Só o dono (OWNER) — consolidação por profissional no período. */
export async function resumoEquipeAgendamentos(
  token: string,
  q: ListAgParams,
): Promise<ResumoEquipeResponse> {
  const sp = new URLSearchParams();
  appendListAgParams(sp, {
    ...q,
    pagina: undefined,
    limite: undefined,
  });
  const qs = sp.toString();
  const res = await apiFetch(`/agendamentos/resumo-equipe${qs ? `?${qs}` : ''}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as ResumoEquipeResponse;
}

/** Cancelamento pelo cliente (área logada); motivo opcional para a equipe. */
export async function cancelarAgendamento(
  token: string,
  id: string,
  opts?: { motivoCancelamento?: string },
): Promise<{ message: string }> {
  const body: Record<string, unknown> = {};
  const m = opts?.motivoCancelamento?.trim();
  if (m) body.motivoCancelamento = m;
  const res = await apiFetch(`/agendamentos/${id}/cancelamento-cliente`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function patchStatusAgendamento(
  token: string,
  id: string,
  status: 'CONFIRMADO' | 'CANCELADO' | 'CONCLUIDO',
  opts?: { motivoCancelamento?: string },
): Promise<Agendamento> {
  const body: Record<string, unknown> = { status };
  if (status === 'CANCELADO' && opts?.motivoCancelamento?.trim()) {
    body.motivoCancelamento = opts.motivoCancelamento.trim();
  }
  const res = await apiFetch(`/agendamentos/${id}/status`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function createAgendamento(
  token: string,
  body: {
    clienteId: string;
    servicoId: string;
    usuarioId: string;
    dataHora: string;
    observacao?: string;
  },
): Promise<Agendamento> {
  const res = await apiFetch('/agendamentos', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
