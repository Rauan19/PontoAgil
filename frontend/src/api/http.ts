function baseUrl(): string {
  const env = import.meta.env.VITE_API_URL?.trim();
  if (env) return env.replace(/\/$/, '');
  return '/api';
}

export type ApiErrorBody = { message?: string | string[]; error?: string };

export async function parseApiError(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as ApiErrorBody;
    if (Array.isArray(j.message)) return j.message.join(' ');
    if (typeof j.message === 'string') return j.message;
    if (typeof j.error === 'string') return j.error;
  } catch {
    /* ignore */
  }
  return res.statusText || 'Erro na requisição';
}

export async function apiFetch(
  path: string,
  init: RequestInit & { token?: string | null } = {},
): Promise<Response> {
  const { token, headers: h, ...rest } = init;
  const headers = new Headers(h);
  if (!headers.has('Content-Type') && rest.body && !(rest.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const url = `${baseUrl()}${path.startsWith('/') ? '' : '/'}${path}`;
  return fetch(url, { ...rest, headers });
}
