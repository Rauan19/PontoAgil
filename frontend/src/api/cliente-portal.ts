import { apiFetch, parseApiError } from '@/api/http';

export type ClientePortalMe = {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  criadoEm: string;
  tenantSlug: string;
};

export async function getClientePortalMe(token: string): Promise<ClientePortalMe> {
  const res = await apiFetch('/cliente/me', { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json() as Promise<ClientePortalMe>;
}

export async function patchClientePortalMe(
  token: string,
  body: Partial<{ nome: string; email: string; telefone: string }>,
): Promise<ClientePortalMe> {
  const res = await apiFetch('/cliente/me', {
    token,
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json() as Promise<ClientePortalMe>;
}
