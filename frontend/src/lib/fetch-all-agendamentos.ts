import { listAgendamentos, type ListAgParams } from '@/api/agendamentos';
import type { Agendamento } from '@/types';

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

/**
 * Busca todos os agendamentos do período/filtros (paginando no cliente; API limita 100 por página).
 */
export async function fetchAllAgendamentosReport(
  token: string,
  base: Omit<ListAgParams, 'pagina' | 'limite'>,
): Promise<Agendamento[]> {
  const out: Agendamento[] = [];
  let pagina = 1;
  while (pagina <= MAX_PAGES) {
    const r = await listAgendamentos(token, {
      ...base,
      pagina,
      limite: PAGE_SIZE,
      ordem: 'asc',
    });
    out.push(...r.items);
    if (r.items.length === 0 || out.length >= r.total) break;
    pagina += 1;
  }
  return out;
}
