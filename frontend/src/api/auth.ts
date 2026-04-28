import { apiFetch, parseApiError } from './http';

export type LoginInput = { email: string; senha: string; tenantSlug?: string };
export type RegisterInput = {
  nomeBarbearia: string;
  nomeUsuario: string;
  email: string;
  telefone: string;
  senha: string;
};

export async function loginApi(dto: LoginInput): Promise<{ access_token: string }> {
  const body: Record<string, string> = { email: dto.email, senha: dto.senha };
  const ts = dto.tenantSlug?.trim();
  if (ts) body.tenantSlug = ts;
  const res = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function registerApi(
  dto: RegisterInput,
): Promise<{ access_token: string }> {
  const res = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(dto) });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
