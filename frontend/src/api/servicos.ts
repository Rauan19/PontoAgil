import { apiFetch, parseApiError } from './http';
import type { Servico } from '@/types';

export async function listServicos(token: string): Promise<Servico[]> {
  const res = await apiFetch('/servicos', { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function createServico(
  token: string,
  body: { nome: string; preco: number; duracaoMin: number },
): Promise<Servico> {
  const res = await apiFetch('/servicos', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function updateServico(
  token: string,
  id: string,
  body: Partial<{ nome: string; preco: number; duracaoMin: number }>,
): Promise<Servico> {
  const res = await apiFetch(`/servicos/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function deleteServico(
  token: string,
  id: string,
): Promise<{ message: string }> {
  const res = await apiFetch(`/servicos/${id}`, { method: 'DELETE', token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
