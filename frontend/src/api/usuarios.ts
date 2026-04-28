import { apiFetch, parseApiError } from './http';
import type { Role, UsuarioBarbeiro } from '@/types';

export async function listUsuarios(token: string): Promise<UsuarioBarbeiro[]> {
  const res = await apiFetch('/usuarios', { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export type CreateUsuarioEquipeInput = {
  nome: string;
  email: string;
  telefone: string;
  senha: string;
  role: Extract<Role, 'BARBEIRO'>;
};

export async function createUsuario(
  token: string,
  body: CreateUsuarioEquipeInput,
): Promise<UsuarioBarbeiro> {
  const res = await apiFetch('/usuarios', {
    method: 'POST',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export type UpdateUsuarioEquipeInput = {
  nome?: string;
  email?: string;
  telefone?: string;
  senha?: string;
};

export async function updateUsuario(
  token: string,
  id: string,
  body: UpdateUsuarioEquipeInput,
): Promise<UsuarioBarbeiro> {
  const res = await apiFetch(`/usuarios/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function deactivateUsuario(token: string, id: string): Promise<void> {
  const res = await apiFetch(`/usuarios/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
  if (!res.ok) throw new Error(await parseApiError(res));
}
