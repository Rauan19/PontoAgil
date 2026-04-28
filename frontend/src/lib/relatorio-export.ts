import type { Agendamento, Cliente, Servico, StatusAgendamento } from '@/types';
import type { PorServicoLinha } from '@/lib/relatorio-aggregates';
import { formatBRL } from '@/lib/format';

const statusLabel: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

export const RELATORIO_AGENDAMENTOS_HEADERS = [
  'Data e hora',
  'Status',
  'Cliente',
  'Telefone',
  'E-mail',
  'Serviço',
  'Preço',
  'Profissional',
  'Observação',
] as const;

export const RELATORIO_EQUIPE_HEADERS = [
  'Profissional',
  'Total agendamentos',
  'Faturado (concluídos)',
  'Previsto (pendente + confirmado)',
] as const;

export const RELATORIO_CLIENTES_HEADERS = ['Nome', 'Telefone', 'E-mail', 'Ativo', 'Cadastro em'] as const;

export const RELATORIO_SERVICOS_HEADERS = ['Nome', 'Preço', 'Duração (min)', 'Ativo', 'Cadastro em'] as const;

export const RELATORIO_POR_SERVICO_HEADERS = ['Serviço', 'Quantidade', 'Soma preço (cadastro)'] as const;

export const RELATORIO_POR_STATUS_HEADERS = ['Status', 'Quantidade'] as const;

export function agendamentosToExportRows(items: Agendamento[]): string[][] {
  return items.map((a) => [
    new Date(a.dataHora).toLocaleString('pt-BR'),
    statusLabel[a.status],
    a.cliente.nome,
    a.cliente.telefone ?? '',
    a.cliente.email ?? '',
    a.servico.nome,
    formatBRL(a.servico.preco),
    a.usuario.nome,
    (a.observacao ?? '').replace(/\r?\n/g, ' ').trim(),
  ]);
}

export function equipeResumoToRows(
  linhas: { nome: string; total: number; faturado: number; previsto: number }[],
): string[][] {
  return linhas.map((r) => [r.nome, String(r.total), formatBRL(r.faturado), formatBRL(r.previsto)]);
}

export function clientesToRows(clientes: Cliente[]): string[][] {
  return clientes.map((c) => [
    c.nome,
    c.telefone ?? '',
    c.email ?? '',
    c.ativo ? 'Sim' : 'Não',
    new Date(c.criadoEm).toLocaleString('pt-BR'),
  ]);
}

export function servicosToRows(servicos: Servico[]): string[][] {
  return servicos.map((s) => [
    s.nome,
    formatBRL(s.preco),
    String(s.duracaoMin),
    s.ativo ? 'Sim' : 'Não',
    new Date(s.criadoEm).toLocaleString('pt-BR'),
  ]);
}

export function porServicoToRows(linhas: PorServicoLinha[]): string[][] {
  return linhas.map((l) => [l.nome, String(l.quantidade), formatBRL(l.totalPreco)]);
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.click();
  URL.revokeObjectURL(url);
}

function csvEscapeCell(s: string): string {
  if (/[";\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** CSV com separador `;` e BOM UTF-8 (abre bem no Excel em PT-BR). */
export function exportTableCsv(headers: readonly string[], rows: string[][], filename: string) {
  const headerLine = headers.map(csvEscapeCell).join(';');
  const lines = rows.map((r) => r.map(csvEscapeCell).join(';'));
  const csv = `\ufeff${headerLine}\r\n${lines.join('\r\n')}`;
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename);
}

export function exportTableTxt(headers: readonly string[], rows: string[][], filename: string) {
  const esc = (c: string) => c.replace(/\t/g, ' ');
  const headerLine = headers.map(esc).join('\t');
  const body = rows.map((r) => r.map(esc).join('\t')).join('\r\n');
  const txt = `${headerLine}\r\n${body}`;
  triggerDownload(new Blob([txt], { type: 'text/plain;charset=utf-8' }), filename);
}

export async function exportTableXlsx(
  headers: readonly string[],
  rows: string[][],
  filename: string,
  sheetName = 'Dados',
) {
  const XLSX = await import('xlsx');
  const aoa = [headers.slice() as string[], ...rows];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  const safeName = sheetName.slice(0, 31).replace(/[:\\/?*[\]]/g, '');
  XLSX.utils.book_append_sheet(wb, ws, safeName || 'Dados');
  XLSX.writeFile(wb, filename);
}

export async function exportTablePdf(
  headers: readonly string[],
  rows: string[][],
  title: string,
  filename: string,
) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  doc.setFontSize(11);
  doc.text(title, 40, 32);
  autoTable(doc, {
    startY: 42,
    head: [headers.slice() as string[]],
    body: rows,
    styles: { fontSize: 7, cellPadding: 2.5, overflow: 'linebreak' },
    headStyles: { fillColor: [55, 65, 81] },
    margin: { left: 36, right: 36 },
  });
  doc.save(filename);
}

/** Exporta várias abas em um único .xlsx (nome da aba limitado a 31 caracteres). */
export async function exportWorkbookMultiSheet(
  sheets: { name: string; headers: readonly string[]; rows: string[][] }[],
  filename: string,
) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  for (const s of sheets) {
    if (!s.rows.length && s.headers.length === 0) continue;
    const aoa = [s.headers.slice() as string[], ...s.rows];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const safeName = s.name.slice(0, 31).replace(/[:\\/?*[\]]/g, '') || 'Aba';
    XLSX.utils.book_append_sheet(wb, ws, safeName);
  }
  if (!wb.SheetNames.length) return;
  XLSX.writeFile(wb, filename);
}

/** Compat: mesmos nomes usados na primeira versão da página de relatórios. */
export const exportAgendamentosCsv = exportTableCsv;
export const exportAgendamentosTxt = exportTableTxt;
export const exportAgendamentosXlsx = (h: readonly string[], r: string[][], f: string) =>
  exportTableXlsx(h, r, f, 'Agendamentos');
export const exportAgendamentosPdf = exportTablePdf;

export function relatorioFilenameBase(prefix: string): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(
    d.getMinutes(),
  )}`;
  return `${prefix}-${stamp}`;
}
