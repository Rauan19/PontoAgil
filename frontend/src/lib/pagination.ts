/** Tamanho padrão de página nas listas do painel. */
export const PAGE_SIZE = 20;

export function totalPaginas(total: number, limite: number): number {
  if (total <= 0) return 1;
  return Math.max(1, Math.ceil(total / limite));
}
