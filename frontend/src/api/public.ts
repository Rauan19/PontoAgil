import { apiFetch, parseApiError } from './http';
import type { Agendamento, Servico, UsuarioBarbeiro } from '@/types';

export async function publicResumo(
  slug: string,
): Promise<{ nome: string; slug: string; tenantId: string }> {
  const res = await apiFetch(`/public/${encodeURIComponent(slug)}`);
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function publicServicos(slug: string): Promise<Servico[]> {
  const res = await apiFetch(`/public/${encodeURIComponent(slug)}/servicos`);
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function publicBarbeiros(slug: string): Promise<UsuarioBarbeiro[]> {
  const res = await apiFetch(`/public/${encodeURIComponent(slug)}/barbeiros`);
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function publicHorarios(
  slug: string,
  params: { data: string; usuarioId: string; servicoId?: string },
): Promise<{ horarios: string[] }> {
  const q = new URLSearchParams({
    data: params.data,
    usuarioId: params.usuarioId,
  });
  if (params.servicoId) q.set('servicoId', params.servicoId);
  const res = await apiFetch(
    `/public/${encodeURIComponent(slug)}/horarios-disponiveis?${q.toString()}`,
  );
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export type CriarAgendamentoPublicoInput = {
  nome: string;
  telefone: string;
  email: string;
  senha: string;
  senhaConfirmacao: string;
  servicoId: string;
  usuarioId: string;
  dataHora: string;
  observacao?: string;
};

/** Cliente já autenticado (JWT): só horário e serviço. */
export type CriarAgendamentoPublicoLogadoInput = {
  servicoId: string;
  usuarioId: string;
  dataHora: string;
  observacao?: string;
};

export async function publicCriarAgendamento(
  slug: string,
  body: CriarAgendamentoPublicoInput | CriarAgendamentoPublicoLogadoInput,
  opts?: { token?: string | null },
): Promise<Agendamento> {
  const res = await apiFetch(`/public/${encodeURIComponent(slug)}/agendamentos`, {
    method: 'POST',
    body: JSON.stringify(body),
    token: opts?.token ?? undefined,
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export type PublicBarbeariaHit = { slug: string; nome: string };

/** Busca pública por nome ou slug (login, campo pesquisável). */
export async function publicBuscarBarbearias(q: string): Promise<PublicBarbeariaHit[]> {
  const t = q.trim();
  if (t.length < 2) return [];
  const res = await apiFetch(
    `/public/directory/barbearias?${new URLSearchParams({ q: t }).toString()}`,
  );
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
