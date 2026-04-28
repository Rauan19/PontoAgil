import { apiFetch, parseApiError } from '@/api/http';
import type { DisponibilidadePayload } from '@/types';

export async function getDisponibilidade(token: string, usuarioId: string): Promise<DisponibilidadePayload> {
  const res = await apiFetch(`/disponibilidade/${usuarioId}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as DisponibilidadePayload;
}

export type SaveDisponibilidadeInput = {
  items: { diaSemana: number; inicioMin: number; fimMin: number; ativo: boolean }[];
};

export async function saveDisponibilidade(
  token: string,
  usuarioId: string,
  dto: SaveDisponibilidadeInput,
): Promise<void> {
  const res = await apiFetch(`/disponibilidade/${usuarioId}`, {
    token,
    method: 'PUT',
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
}

export type CreateBloqueioInput = { inicio: string; fim: string; motivo?: string };

export async function createBloqueio(
  token: string,
  usuarioId: string,
  dto: CreateBloqueioInput,
) {
  const res = await apiFetch(`/disponibilidade/${usuarioId}/bloqueios`, {
    token,
    method: 'POST',
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json() as Promise<unknown>;
}

export async function deleteBloqueio(token: string, usuarioId: string, id: string): Promise<void> {
  const res = await apiFetch(`/disponibilidade/${usuarioId}/bloqueios/${id}`, {
    token,
    method: 'DELETE',
  });
  if (!res.ok) throw new Error(await parseApiError(res));
}

export async function horariosLivres(
  token: string,
  usuarioId: string,
  data: string,
  duracaoMin = 30,
): Promise<{ horarios: string[] }> {
  const qs = new URLSearchParams({ data, duracaoMin: String(duracaoMin) });
  const res = await apiFetch(`/disponibilidade/${usuarioId}/horarios-livres?${qs.toString()}`, { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as { horarios: string[] };
}

