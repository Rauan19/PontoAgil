import { listClientes } from '@/api/clientes';
import type { Cliente } from '@/types';

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

export async function fetchAllClientesReport(
  token: string,
  filtros?: { nome?: string; telefone?: string },
): Promise<Cliente[]> {
  const out: Cliente[] = [];
  let pagina = 1;
  while (pagina <= MAX_PAGES) {
    const r = await listClientes(token, {
      ...filtros,
      pagina,
      limite: PAGE_SIZE,
    });
    out.push(...r.items);
    if (r.items.length === 0 || out.length >= r.total) break;
    pagina += 1;
  }
  return out;
}
