import { apiFetch, parseApiError } from '@/api/http';

export type ConexaoWhatsappStatus = {
  status: 'DISCONNECTED' | 'PENDING_QR' | 'CONNECTED' | 'ERROR';
  phoneNumber: string | null;
  waId: string | null;
  qrCode: string | null;
  qrPng?: string | null;
  lastError: string | null;
};

export async function getConexaoWhatsappMe(token: string): Promise<ConexaoWhatsappStatus> {
  const res = await apiFetch('/conexao-whatsapp/me', { token });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as ConexaoWhatsappStatus;
}

export async function startConexaoWhatsappMe(token: string): Promise<ConexaoWhatsappStatus> {
  const res = await apiFetch('/conexao-whatsapp/me/start', { token, method: 'POST', body: JSON.stringify({}) });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as ConexaoWhatsappStatus;
}

export async function disconnectConexaoWhatsappMe(token: string): Promise<ConexaoWhatsappStatus> {
  const res = await apiFetch('/conexao-whatsapp/me', { token, method: 'DELETE' });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as ConexaoWhatsappStatus;
}

export async function pairingCodeConexaoWhatsappMe(token: string, phoneNumber: string): Promise<{ pairingCode: string }> {
  const res = await apiFetch('/conexao-whatsapp/me/pairing-code', {
    token,
    method: 'POST',
    body: JSON.stringify({ phoneNumber }),
  });
  if (!res.ok) throw new Error(await parseApiError(res));
  return (await res.json()) as { pairingCode: string };
}

