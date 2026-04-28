import type { AgendamentosResumo } from '@/api/agendamentos';
import type { Agendamento, StatusAgendamento } from '@/types';

const statusOrder: StatusAgendamento[] = ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO'];

const statusPt: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

export type PorServicoLinha = {
  servicoId: string;
  nome: string;
  quantidade: number;
  totalPreco: number;
};

/** Consolida agendamentos do período por serviço (quantidade e soma do preço cadastrado). */
export function aggregatePorServico(items: Agendamento[]): PorServicoLinha[] {
  const map = new Map<string, { nome: string; quantidade: number; totalPreco: number }>();
  for (const a of items) {
    const id = a.servico.id;
    const preco = Number(a.servico.preco);
    const p = Number.isFinite(preco) ? preco : 0;
    const cur = map.get(id) ?? { nome: a.servico.nome, quantidade: 0, totalPreco: 0 };
    cur.quantidade += 1;
    cur.totalPreco += p;
    map.set(id, cur);
  }
  return [...map.entries()]
    .map(([servicoId, v]) => ({ servicoId, nome: v.nome, quantidade: v.quantidade, totalPreco: v.totalPreco }))
    .sort((a, b) => b.quantidade - a.quantidade || b.totalPreco - a.totalPreco);
}

/** Linhas [Status, Quantidade] a partir do resumo da API. */
export function rowsPorStatusFromResumo(resumo: AgendamentosResumo): string[][] {
  return statusOrder.map((s) => [statusPt[s], String(resumo.porStatus[s] ?? 0)]);
}

/**
 * Produção no período para o barbeiro logado (mesma regra do backend: concluído = faturado;
 * pendente + confirmado = previsto).
 */
export function aggregateProducaoProfissional(items: Agendamento[], nomeFallback: string) {
  let nome = nomeFallback;
  if (items.length && items[0]?.usuario?.nome) nome = items[0].usuario.nome;
  let faturado = 0;
  let previsto = 0;
  for (const a of items) {
    const preco = Number(a.servico.preco);
    const p = Number.isFinite(preco) ? preco : 0;
    if (a.status === 'CONCLUIDO') faturado += p;
    if (a.status === 'PENDENTE' || a.status === 'CONFIRMADO') previsto += p;
  }
  return {
    nome,
    total: items.length,
    faturado,
    previsto,
  };
}
