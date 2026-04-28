import { normalizarPlano } from '@/lib/planos';

export { TRIAL_DIAS } from '@/lib/trial-constants';

/** Trial encerrado: plano ainda FREE e data passou (e havia `trialEndsAt`). */
export function tenantTrialExpirado(plano: string, trialEndsAt: string | null | undefined): boolean {
  if (normalizarPlano(plano) === 'PRO') return false;
  if (!trialEndsAt) return false;
  return Date.now() > new Date(trialEndsAt).getTime();
}

/** Dias restantes (arredondado para cima). `null` = sem trial rastreado. */
export function tenantTrialDiasRestantes(trialEndsAt: string | null | undefined): number | null {
  if (!trialEndsAt) return null;
  const ms = new Date(trialEndsAt).getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (24 * 60 * 60 * 1000));
}

export function rotasLiberadasComTrialExpirado(pathname: string): boolean {
  return pathname.startsWith('/app/planos') || pathname.startsWith('/app/conta');
}
