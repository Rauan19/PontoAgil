/** Dias de teste após o registro da barbearia (plano Essencial / FREE). */
export const TRIAL_DIAS = 3;

export function dataFimTrialPadrao(agora = new Date()): Date {
  return new Date(agora.getTime() + TRIAL_DIAS * 24 * 60 * 60 * 1000);
}
