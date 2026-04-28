import { apiFetch, parseApiError } from './http';
import type { TenantMe } from '@/types';

export async function tenantMe(token: string): Promise<TenantMe> {
  const res = await apiFetch('/tenant', { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}

export async function patchTenant(
  token: string,
  body: { nome?: string; slug?: string },
): Promise<TenantMe> {
  const res = await apiFetch('/tenant', {
    method: 'PATCH',
    token,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return res.json();
}
