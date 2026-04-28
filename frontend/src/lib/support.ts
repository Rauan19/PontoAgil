/** Nome exibido na interface (produto). */
export const APP_DISPLAY_NAME = 'PontoAgil';

const defaultWhatsText = () =>
  encodeURIComponent(`Olá! Preciso de suporte com o ${APP_DISPLAY_NAME}.`);

const proPlanWhatsText = () =>
  encodeURIComponent(
    `Olá! Quero ativar o plano Profissional (PRO) da minha barbearia no ${APP_DISPLAY_NAME}.`,
  );

/**
 * URL do WhatsApp para suporte.
 * - `VITE_SUPPORT_WHATSAPP_URL`: link completo (prioridade).
 * - `VITE_SUPPORT_WHATSAPP`: só dígitos com DDI (ex.: 5511999999999).
 */
export function supportWhatsAppHref(): string | null {
  const explicit = String(import.meta.env.VITE_SUPPORT_WHATSAPP_URL ?? '').trim();
  if (explicit) return explicit;
  const phone = String(import.meta.env.VITE_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');
  if (phone.length >= 10) {
    return `https://wa.me/${phone}?text=${defaultWhatsText()}`;
  }
  return null;
}

/** Mesma base do suporte, com texto sugerido para contratar o plano PRO (só difere quando usa `wa.me` + telefone). */
export function supportWhatsAppHrefProPlan(): string | null {
  const explicit = String(import.meta.env.VITE_SUPPORT_WHATSAPP_URL ?? '').trim();
  if (explicit) return explicit;
  const phone = String(import.meta.env.VITE_SUPPORT_WHATSAPP ?? '').replace(/\D/g, '');
  if (phone.length >= 10) {
    return `https://wa.me/${phone}?text=${proPlanWhatsText()}`;
  }
  return null;
}
