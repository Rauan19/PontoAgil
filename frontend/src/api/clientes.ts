import { apiFetch, parseApiError } from './http';
import type { Agendamento, Cliente } from '@/types';

export type ListClientesParams = {
  nome?: string;
  telefone?: string;
  pagina?: number;
  limite?: number;
};

export type ListClientesResponse = {
  items: Cliente[];
  total: number;
  pagina?: number;
  limite?: number;
};

export async function listClientes(
  token: string,
  q?: ListClientesParams,
): Promise<ListClientesResponse> {
  const sp = new URLSearchParams();
  if (q?.nome?.trim()) sp.set('nome', q.nome.trim());
  if (q?.telefone?.trim()) sp.set('telefone', q.telefone.trim());
  if (q?.pagina != null) sp.set('pagina', String(q.pagina));
  if (q?.limite != null) sp.set('limite', String(q.limite));
  const qs = sp.toString();
  const res = await apiFetch(`/clientes${qs ? `?${qs}` : ''}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  const j = (await res.json()) as ListClientesResponse | Cliente[];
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

export async function createCliente(
  token: string,
  body: { nome: string; telefone: string; email: string },
): Promise<Cliente> {
  const res = await apiFetch('/clientes', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export type ClienteDetalhe = Cliente & { agendamentos: Agendamento[] };

export async function getCliente(token: string, id: string): Promise<ClienteDetalhe> {
  const res = await apiFetch(`/clientes/${id}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
