import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import type { ListAgParams } from '@/api/agendamentos';
import {
  resumoAgendamentos,
  resumoEquipeAgendamentos,
  type AgendamentosResumo,
  type ResumoEquipeResponse,
} from '@/api/agendamentos';
import { listServicos } from '@/api/servicos';
import { listUsuarios } from '@/api/usuarios';
import type { Agendamento, Cliente, Servico, StatusAgendamento, UsuarioBarbeiro } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { formatBRL, formatDateTimePt, localDateInputValue, startOfMonth, toISODateString } from '@/lib/format';
import { fetchAllAgendamentosReport } from '@/lib/fetch-all-agendamentos';
import { fetchAllClientesReport } from '@/lib/fetch-all-clientes';
import {
  aggregatePorServico,
  aggregateProducaoProfissional,
  rowsPorStatusFromResumo,
} from '@/lib/relatorio-aggregates';
import {
  RELATORIO_AGENDAMENTOS_HEADERS,
  RELATORIO_CLIENTES_HEADERS,
  RELATORIO_EQUIPE_HEADERS,
  RELATORIO_POR_SERVICO_HEADERS,
  RELATORIO_POR_STATUS_HEADERS,
  RELATORIO_SERVICOS_HEADERS,
  agendamentosToExportRows,
  clientesToRows,
  equipeResumoToRows,
  exportTableCsv,
  exportTablePdf,
  exportTableTxt,
  exportTableXlsx,
  exportWorkbookMultiSheet,
  porServicoToRows,
  relatorioFilenameBase,
  servicosToRows,
} from '@/lib/relatorio-export';
import styles from './RelatoriosPage.module.css';

const statusLabel: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

type RelTab =
  | 'visao'
  | 'agendamentos'
  | 'producao'
  | 'por-servico'
  | 'por-status'
  | 'clientes'
  | 'servicos';

type ExportKind = 'csv' | 'txt' | 'xlsx' | 'pdf';

const TABS: { id: RelTab; label: string; hint?: string }[] = [
  { id: 'visao', label: 'Visão geral', hint: 'Totais e indicadores do período' },
  { id: 'agendamentos', label: 'Agendamentos', hint: 'Lista detalhada' },
  { id: 'producao', label: 'Por funcionário', hint: 'Dono: equipe inteira. Barbeiro: só o seu' },
  { id: 'por-servico', label: 'Por serviço', hint: 'Volume e soma de preços no período' },
  { id: 'por-status', label: 'Por status', hint: 'Quantidade por situação' },
  { id: 'clientes', label: 'Clientes', hint: 'Cadastro (não filtra por data do período)' },
  { id: 'servicos', label: 'Serviços', hint: 'Cadastro de serviços' },
];

function tabLabelForRole(tab: RelTab, owner: boolean): string {
  if (tab === 'producao' && !owner) return 'Minha produção';
  if (tab === 'producao' && owner) return 'Por funcionário';
  return TABS.find((t) => t.id === tab)?.label ?? tab;
}

export function RelatoriosPage() {
  const { token, role, usuarioId } = useAuth();
  const owner = role === 'OWNER';

  const defaultRange = useMemo(() => {
    const today = new Date();
    return { ini: toISODateString(startOfMonth(today)), fim: localDateInputValue(today) };
  }, []);

  const [{ ini, fim }, setRange] = useState(defaultRange);
  const [filtroStatus, setFiltroStatus] = useState<StatusAgendamento | ''>('');
  const [filtroBarbeiro, setFiltroBarbeiro] = useState('');
  const [busca, setBusca] = useState('');
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [barbeirosLoading, setBarbeirosLoading] = useState(() => owner && Boolean(token));

  const [activeTab, setActiveTab] = useState<RelTab>('visao');

  const [resumo, setResumo] = useState<AgendamentosResumo | null>(null);
  const [resumoEquipe, setResumoEquipe] = useState<ResumoEquipeResponse | null>(null);
  const [items, setItems] = useState<Agendamento[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);

  const [filtroClienteNome, setFiltroClienteNome] = useState('');
  const [filtroClienteTel, setFiltroClienteTel] = useState('');

  const autoLoadClientesRef = useRef(false);
  const autoLoadServicosRef = useRef(false);

  const [loadingPeriodo, setLoadingPeriodo] = useState(false);
  const [loadingClientes, setLoadingClientes] = useState(false);
  const [loadingServicos, setLoadingServicos] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !owner) {
      setBarbeirosLoading(false);
      return;
    }
    let c = true;
    setBarbeirosLoading(true);
    void (async () => {
      try {
        const u = await listUsuarios(token);
        if (c) setBarbeiros(u.filter((x) => x.ativo));
      } catch {
        if (c) setBarbeiros([]);
      } finally {
        if (c) setBarbeirosLoading(false);
      }
    })();
    return () => {
      c = false;
    };
  }, [token, owner]);

  const queryBase = useMemo((): Omit<ListAgParams, 'pagina' | 'limite'> | null => {
    if (!ini.trim() || !fim.trim()) return null;
    const p: Omit<ListAgParams, 'pagina' | 'limite'> = {
      dataInicio: ini.trim(),
      dataFim: fim.trim(),
      ordem: 'asc',
    };
    if (filtroStatus) p.status = filtroStatus;
    if (owner && filtroBarbeiro) p.usuarioId = filtroBarbeiro;
    if (!owner && usuarioId) p.usuarioId = usuarioId;
    if (busca.trim()) p.busca = busca.trim();
    return p;
  }, [ini, fim, filtroStatus, filtroBarbeiro, owner, usuarioId, busca]);

  const loadPeriodo = useCallback(async () => {
    if (!token || !queryBase) return;
    setLoadingPeriodo(true);
    setError('');
    try {
      const sumP = resumoAgendamentos(token, queryBase);
      const agP = fetchAllAgendamentosReport(token, queryBase);
      const eqP = owner ? resumoEquipeAgendamentos(token, queryBase) : Promise.resolve(null);
      const [sum, ag, eq] = await Promise.all([sumP, agP, eqP]);
      setResumo(sum);
      setItems(ag);
      setResumoEquipe(eq);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar os dados do período.');
      setResumo(null);
      setItems([]);
      setResumoEquipe(null);
    } finally {
      setLoadingPeriodo(false);
    }
  }, [token, queryBase, owner]);

  useEffect(() => {
    void loadPeriodo();
  }, [loadPeriodo]);

  const loadClientes = useCallback(async () => {
    if (!token) return;
    setLoadingClientes(true);
    setError('');
    try {
      const list = await fetchAllClientesReport(token, {
        nome: filtroClienteNome.trim() || undefined,
        telefone: filtroClienteTel.trim() || undefined,
      });
      setClientes(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar clientes.');
      setClientes([]);
    } finally {
      setLoadingClientes(false);
    }
  }, [token, filtroClienteNome, filtroClienteTel]);

  const loadServicos = useCallback(async () => {
    if (!token) return;
    setLoadingServicos(true);
    setError('');
    try {
      const list = await listServicos(token);
      setServicos(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível carregar serviços.');
      setServicos([]);
    } finally {
      setLoadingServicos(false);
    }
  }, [token]);

  useEffect(() => {
    if (activeTab !== 'clientes' || !token || autoLoadClientesRef.current) return;
    autoLoadClientesRef.current = true;
    void loadClientes();
  }, [activeTab, token, loadClientes]);

  useEffect(() => {
    if (activeTab !== 'servicos' || !token || autoLoadServicosRef.current) return;
    autoLoadServicosRef.current = true;
    void loadServicos();
  }, [activeTab, token, loadServicos]);

  const porServicoLinhas = useMemo(() => aggregatePorServico(items), [items]);
  const statusRows = useMemo(() => (resumo ? rowsPorStatusFromResumo(resumo) : []), [resumo]);
  const minhaProducao = useMemo(() => {
    const nome = barbeiros.find((b) => b.id === usuarioId)?.nome ?? 'Profissional';
    return aggregateProducaoProfissional(items, nome);
  }, [items, usuarioId, barbeiros]);

  const visaoKpiRows = useMemo((): string[][] => {
    if (!resumo) return [];
    const periodo = `${ini} a ${fim}`;
    return [
      ['Período', periodo],
      ...statusRows.map(([s, n]) => [s, n]),
      ['Total de agendamentos', String(resumo.total)],
      ['Faturado (concluídos)', formatBRL(resumo.faturado)],
      ['Previsto (pendente + confirmado)', formatBRL(resumo.previsto)],
    ];
  }, [resumo, statusRows, ini, fim]);

  const equipeExportRows = useMemo(() => {
    if (owner && resumoEquipe?.linhas?.length) return equipeResumoToRows(resumoEquipe.linhas);
    if (!owner) return equipeResumoToRows([minhaProducao]);
    return [];
  }, [owner, resumoEquipe, minhaProducao]);

  async function runExport(tab: RelTab, kind: ExportKind, fn: () => void | Promise<void>) {
    const key = `${tab}:${kind}`;
    setExporting(key);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao gerar o arquivo.');
    } finally {
      setExporting(null);
    }
  }

  function isExporting(tab: RelTab, kind: ExportKind) {
    return exporting === `${tab}:${kind}`;
  }

  const periodoTitulo = `${ini} a ${fim}`;

  async function exportConsolidadoXlsx() {
    if (!token || !resumo) {
      setError('Carregue os dados do período antes (aguarde a visão geral).');
      return;
    }
    setExporting('consolidado:xlsx');
    setError('');
    try {
      const [cli, srv] = await Promise.all([
        fetchAllClientesReport(token, {
          nome: filtroClienteNome.trim() || undefined,
          telefone: filtroClienteTel.trim() || undefined,
        }),
        listServicos(token),
      ]);

      const sheets: { name: string; headers: readonly string[]; rows: string[][] }[] = [
        { name: 'Visão geral', headers: ['Indicador', 'Valor'], rows: visaoKpiRows },
        { name: 'Por status', headers: RELATORIO_POR_STATUS_HEADERS, rows: statusRows },
        { name: 'Agendamentos', headers: RELATORIO_AGENDAMENTOS_HEADERS, rows: agendamentosToExportRows(items) },
        { name: 'Por serviço', headers: RELATORIO_POR_SERVICO_HEADERS, rows: porServicoToRows(porServicoLinhas) },
        {
          name: owner ? 'Por funcionário' : 'Minha produção',
          headers: RELATORIO_EQUIPE_HEADERS,
          rows: equipeExportRows.length ? equipeExportRows : [['—', '0', formatBRL(0), formatBRL(0)]],
        },
        { name: 'Clientes', headers: RELATORIO_CLIENTES_HEADERS, rows: clientesToRows(cli) },
        { name: 'Serviços', headers: RELATORIO_SERVICOS_HEADERS, rows: servicosToRows(srv) },
      ];

      const base = relatorioFilenameBase('relatorio-consolidado');
      await exportWorkbookMultiSheet(sheets, `${base}.xlsx`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Falha ao gerar o consolidado.');
    } finally {
      setExporting(null);
    }
  }

  function ExportButtons({
    tab,
    disabled,
    onCsv,
    onTxt,
    onXlsx,
    onPdf,
    sheetName,
  }: {
    tab: RelTab;
    disabled?: boolean;
    onCsv: () => void | Promise<void>;
    onTxt: () => void | Promise<void>;
    onXlsx: () => void | Promise<void>;
    onPdf: () => void | Promise<void>;
    sheetName?: string;
  }) {
    const d = disabled || !!exporting;
    return (
      <div className={styles.exportRow}>
        <Button type="button" onClick={() => void runExport(tab, 'csv', onCsv)} disabled={d || isExporting(tab, 'csv')}>
          {isExporting(tab, 'csv') ? '…' : 'CSV'}
        </Button>
        <Button type="button" onClick={() => void runExport(tab, 'txt', onTxt)} disabled={d || isExporting(tab, 'txt')}>
          {isExporting(tab, 'txt') ? '…' : 'Texto'}
        </Button>
        <Button
          type="button"
          onClick={() => void runExport(tab, 'xlsx', onXlsx)}
          disabled={d || isExporting(tab, 'xlsx')}
        >
          {isExporting(tab, 'xlsx') ? '…' : 'Excel'}
        </Button>
        <Button type="button" onClick={() => void runExport(tab, 'pdf', onPdf)} disabled={d || isExporting(tab, 'pdf')}>
          {isExporting(tab, 'pdf') ? '…' : 'PDF'}
        </Button>
        {sheetName ? <span className={styles.exportHint}>Aba: {sheetName}</span> : null}
      </div>
    );
  }

  return (
    <div>
      <div className={styles.top}>
        <div>
          <h1 className={styles.title}>Relatórios</h1>
          <p className={styles.sub}>
            Indicadores do período, análises por funcionário, serviço e status, cadastro de clientes e serviços — com
            exportação em CSV, texto, Excel e PDF. Use o Excel consolidado para baixar tudo em um arquivo com várias
            abas.
          </p>
        </div>
        <div className={styles.topActions}>
          <Button type="button" variant="secondary" onClick={() => void loadPeriodo()} disabled={loadingPeriodo}>
            {loadingPeriodo ? 'Atualizando…' : 'Atualizar período'}
          </Button>
          <Button
            type="button"
            onClick={() => void exportConsolidadoXlsx()}
            disabled={loadingPeriodo || !resumo || exporting === 'consolidado:xlsx'}
          >
            {exporting === 'consolidado:xlsx' ? 'Gerando…' : 'Excel consolidado'}
          </Button>
        </div>
      </div>

      {error ? (
        <p className={styles.err} role="alert">
          {error}
        </p>
      ) : null}

      <Card className={styles.filters}>
        <div className={styles.row}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="rel-ini">
              Data início
            </label>
            <input
              id="rel-ini"
              className={styles.input}
              type="date"
              value={ini}
              onChange={(e) => setRange((r) => ({ ...r, ini: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="rel-fim">
              Data fim
            </label>
            <input
              id="rel-fim"
              className={styles.input}
              type="date"
              value={fim}
              onChange={(e) => setRange((r) => ({ ...r, fim: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="rel-status">
              Status
            </label>
            <select
              id="rel-status"
              className={styles.select}
              value={filtroStatus}
              onChange={(e) => setFiltroStatus((e.target.value as StatusAgendamento | '') || '')}
            >
              <option value="">Todos</option>
              {(Object.keys(statusLabel) as StatusAgendamento[]).map((s) => (
                <option key={s} value={s}>
                  {statusLabel[s]}
                </option>
              ))}
            </select>
          </div>
          {owner ? (
            <div className={styles.fieldGrow}>
              <label className={styles.label} htmlFor="rel-barbeiro">
                Profissional
              </label>
              <select
                id="rel-barbeiro"
                className={styles.select}
                value={filtroBarbeiro}
                onChange={(e) => setFiltroBarbeiro(e.target.value)}
                disabled={barbeirosLoading}
                aria-busy={barbeirosLoading}
              >
                <option value="">Todos</option>
                {barbeiros.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nome}
                  </option>
                ))}
              </select>
              {barbeirosLoading ? (
                <LoadingState compact label="Carregando equipe…" />
              ) : null}
            </div>
          ) : null}
          <div className={styles.fieldGrow}>
            <label className={styles.label} htmlFor="rel-busca">
              Busca (agendamentos)
            </label>
            <input
              id="rel-busca"
              className={styles.input}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Nome, telefone…"
            />
          </div>
        </div>
      </Card>

      <div className={styles.tabs} role="tablist" aria-label="Tipos de relatório">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={activeTab === t.id}
            className={`${styles.tab} ${activeTab === t.id ? styles.tab_active : ''}`}
            onClick={() => setActiveTab(t.id)}
            title={t.hint}
          >
            {tabLabelForRole(t.id, owner)}
          </button>
        ))}
      </div>

      {activeTab === 'visao' && (
        <section className={styles.section} aria-labelledby="rel-visao-h">
          <h2 id="rel-visao-h" className={styles.sectionTitle}>
            Visão geral
          </h2>
          {loadingPeriodo && !resumo ? (
            <LoadingState label="Carregando indicadores…" />
          ) : resumo ? (
            <>
              <div className={styles.kpiGrid}>
                <div className={styles.kpi}>
                  <span className={styles.kpiLabel}>Total</span>
                  <strong className={styles.kpiValue}>{resumo.total}</strong>
                  <span className={styles.kpiHint}>agendamentos no período</span>
                </div>
                <div className={styles.kpi}>
                  <span className={styles.kpiLabel}>Faturado</span>
                  <strong className={styles.kpiValue}>{formatBRL(resumo.faturado)}</strong>
                  <span className={styles.kpiHint}>concluídos</span>
                </div>
                <div className={styles.kpi}>
                  <span className={styles.kpiLabel}>Previsto</span>
                  <strong className={styles.kpiValue}>{formatBRL(resumo.previsto)}</strong>
                  <span className={styles.kpiHint}>pendente + confirmado</span>
                </div>
              </div>
              <h3 className={styles.subsectionTitle}>Por status</h3>
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>Quantidade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statusRows.map(([label, n]) => (
                      <tr key={label}>
                        <td>{label}</td>
                        <td>{n}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {owner && resumoEquipe && resumoEquipe.linhas.length > 0 ? (
                <>
                  <h3 className={styles.subsectionTitle}>Equipe no período</h3>
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Profissional</th>
                          <th>Agend.</th>
                          <th>Faturado</th>
                          <th>Previsto</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resumoEquipe.linhas.map((r) => (
                          <tr key={r.usuarioId}>
                            <td>{r.nome}</td>
                            <td>{r.total}</td>
                            <td className="data-table-valor">{formatBRL(r.faturado)}</td>
                            <td className="data-table-valor">{formatBRL(r.previsto)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
              {!owner ? (
                <>
                  <h3 className={styles.subsectionTitle}>Sua produção no período</h3>
                  <div className={styles.tableWrap}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Profissional</th>
                          <th>Agend.</th>
                          <th>Faturado</th>
                          <th>Previsto</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>{minhaProducao.nome}</td>
                          <td>{minhaProducao.total}</td>
                          <td className="data-table-valor">{formatBRL(minhaProducao.faturado)}</td>
                          <td className="data-table-valor">{formatBRL(minhaProducao.previsto)}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </>
              ) : null}
              <ExportButtons
                tab="visao"
                disabled={!visaoKpiRows.length}
                sheetName="Visão geral"
                onCsv={() => exportTableCsv(['Indicador', 'Valor'], visaoKpiRows, `${relatorioFilenameBase('relatorio-visao')}.csv`)}
                onTxt={() => exportTableTxt(['Indicador', 'Valor'], visaoKpiRows, `${relatorioFilenameBase('relatorio-visao')}.txt`)}
                onXlsx={() =>
                  exportTableXlsx(['Indicador', 'Valor'], visaoKpiRows, `${relatorioFilenameBase('relatorio-visao')}.xlsx`, 'Visão geral')
                }
                onPdf={() =>
                  exportTablePdf(['Indicador', 'Valor'], visaoKpiRows, `Visão geral — ${periodoTitulo}`, `${relatorioFilenameBase('relatorio-visao')}.pdf`)
                }
              />
            </>
          ) : (
            <p className={styles.meta}>Sem dados para o período.</p>
          )}
        </section>
      )}

      {activeTab === 'agendamentos' && (
        <section className={styles.section} aria-labelledby="rel-ag-h">
          <h2 id="rel-ag-h" className={styles.sectionTitle}>
            Agendamentos (detalhe)
          </h2>
          <p className={styles.meta}>
            {loadingPeriodo ? 'Carregando…' : `${items.length} registro(s).`}
          </p>
          <ExportButtons
            tab="agendamentos"
            disabled={!items.length}
            sheetName="Agendamentos"
            onCsv={() =>
              exportTableCsv(RELATORIO_AGENDAMENTOS_HEADERS, agendamentosToExportRows(items), `${relatorioFilenameBase('relatorio-agendamentos')}.csv`)
            }
            onTxt={() =>
              exportTableTxt(RELATORIO_AGENDAMENTOS_HEADERS, agendamentosToExportRows(items), `${relatorioFilenameBase('relatorio-agendamentos')}.txt`)
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_AGENDAMENTOS_HEADERS,
                agendamentosToExportRows(items),
                `${relatorioFilenameBase('relatorio-agendamentos')}.xlsx`,
                'Agendamentos',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_AGENDAMENTOS_HEADERS,
                agendamentosToExportRows(items),
                `Agendamentos — ${periodoTitulo}`,
                `${relatorioFilenameBase('relatorio-agendamentos')}.pdf`,
              )
            }
          />
          {loadingPeriodo && !items.length ? (
            <LoadingState label="Carregando agendamentos…" />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Status</th>
                    <th>Cliente</th>
                    <th>Serviço</th>
                    <th>Preço</th>
                    <th>Profissional</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((a) => (
                    <tr key={a.id}>
                      <td>{formatDateTimePt(a.dataHora)}</td>
                      <td>{statusLabel[a.status]}</td>
                      <td>
                        <span className={styles.cellClip} title={a.cliente.nome}>
                          {a.cliente.nome}
                        </span>
                      </td>
                      <td>
                        <span className={styles.cellClip} title={a.servico.nome}>
                          {a.servico.nome}
                        </span>
                      </td>
                      <td className="data-table-valor">{formatBRL(a.servico.preco)}</td>
                      <td>{a.usuario.nome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'producao' && (
        <section className={styles.section} aria-labelledby="rel-eq-h">
          <h2 id="rel-eq-h" className={styles.sectionTitle}>
            {owner ? 'Por funcionário' : 'Minha produção'}
          </h2>
          <p className={styles.meta}>
            {owner
              ? 'Totais por profissional no período (mesma base do faturamento da equipe).'
              : 'Resumo dos seus agendamentos no período selecionado.'}
          </p>
          <ExportButtons
            tab="producao"
            disabled={!equipeExportRows.length}
            sheetName={owner ? 'Por funcionário' : 'Minha produção'}
            onCsv={() =>
              exportTableCsv(RELATORIO_EQUIPE_HEADERS, equipeExportRows, `${relatorioFilenameBase('relatorio-funcionarios')}.csv`)
            }
            onTxt={() =>
              exportTableTxt(RELATORIO_EQUIPE_HEADERS, equipeExportRows, `${relatorioFilenameBase('relatorio-funcionarios')}.txt`)
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_EQUIPE_HEADERS,
                equipeExportRows,
                `${relatorioFilenameBase('relatorio-funcionarios')}.xlsx`,
                owner ? 'Por funcionário' : 'Minha produção',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_EQUIPE_HEADERS,
                equipeExportRows,
                `${owner ? 'Por funcionário' : 'Minha produção'} — ${periodoTitulo}`,
                `${relatorioFilenameBase('relatorio-funcionarios')}.pdf`,
              )
            }
          />
          {loadingPeriodo && !items.length ? (
            <LoadingState label="Carregando…" />
          ) : owner && resumoEquipe ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Agend.</th>
                    <th>Faturado</th>
                    <th>Previsto</th>
                  </tr>
                </thead>
                <tbody>
                  {resumoEquipe.linhas.map((r) => (
                    <tr key={r.usuarioId}>
                      <td>{r.nome}</td>
                      <td>{r.total}</td>
                      <td className="data-table-valor">{formatBRL(r.faturado)}</td>
                      <td className="data-table-valor">{formatBRL(r.previsto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : !owner ? (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Profissional</th>
                    <th>Agend.</th>
                    <th>Faturado</th>
                    <th>Previsto</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{minhaProducao.nome}</td>
                    <td>{minhaProducao.total}</td>
                    <td className="data-table-valor">{formatBRL(minhaProducao.faturado)}</td>
                    <td className="data-table-valor">{formatBRL(minhaProducao.previsto)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <p className={styles.meta}>Nenhuma linha para exibir.</p>
          )}
        </section>
      )}

      {activeTab === 'por-servico' && (
        <section className={styles.section} aria-labelledby="rel-sv-h">
          <h2 id="rel-sv-h" className={styles.sectionTitle}>
            Por serviço
          </h2>
          <p className={styles.meta}>Agregado dos agendamentos do período (preço conforme cadastro do serviço).</p>
          <ExportButtons
            tab="por-servico"
            disabled={!porServicoLinhas.length}
            sheetName="Por serviço"
            onCsv={() =>
              exportTableCsv(
                RELATORIO_POR_SERVICO_HEADERS,
                porServicoToRows(porServicoLinhas),
                `${relatorioFilenameBase('relatorio-por-servico')}.csv`,
              )
            }
            onTxt={() =>
              exportTableTxt(
                RELATORIO_POR_SERVICO_HEADERS,
                porServicoToRows(porServicoLinhas),
                `${relatorioFilenameBase('relatorio-por-servico')}.txt`,
              )
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_POR_SERVICO_HEADERS,
                porServicoToRows(porServicoLinhas),
                `${relatorioFilenameBase('relatorio-por-servico')}.xlsx`,
                'Por serviço',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_POR_SERVICO_HEADERS,
                porServicoToRows(porServicoLinhas),
                `Por serviço — ${periodoTitulo}`,
                `${relatorioFilenameBase('relatorio-por-servico')}.pdf`,
              )
            }
          />
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Serviço</th>
                  <th>Qtd.</th>
                  <th>Soma preço</th>
                </tr>
              </thead>
              <tbody>
                {porServicoLinhas.map((l) => (
                  <tr key={l.servicoId}>
                    <td>{l.nome}</td>
                    <td>{l.quantidade}</td>
                    <td className="data-table-valor">{formatBRL(l.totalPreco)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'por-status' && (
        <section className={styles.section} aria-labelledby="rel-st-h">
          <h2 id="rel-st-h" className={styles.sectionTitle}>
            Por status
          </h2>
          <ExportButtons
            tab="por-status"
            disabled={!statusRows.length}
            sheetName="Por status"
            onCsv={() =>
              exportTableCsv(RELATORIO_POR_STATUS_HEADERS, statusRows, `${relatorioFilenameBase('relatorio-por-status')}.csv`)
            }
            onTxt={() =>
              exportTableTxt(RELATORIO_POR_STATUS_HEADERS, statusRows, `${relatorioFilenameBase('relatorio-por-status')}.txt`)
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_POR_STATUS_HEADERS,
                statusRows,
                `${relatorioFilenameBase('relatorio-por-status')}.xlsx`,
                'Por status',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_POR_STATUS_HEADERS,
                statusRows,
                `Por status — ${periodoTitulo}`,
                `${relatorioFilenameBase('relatorio-por-status')}.pdf`,
              )
            }
          />
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                {statusRows.map(([label, n]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {activeTab === 'clientes' && (
        <section className={styles.section} aria-labelledby="rel-cli-h">
          <h2 id="rel-cli-h" className={styles.sectionTitle}>
            Clientes
          </h2>
          <p className={styles.meta}>Lista do cadastro. Filtros abaixo; depois clique em atualizar.</p>
          <Card className={styles.innerFilters}>
            <div className={styles.row}>
              <div className={styles.fieldGrow}>
                <label className={styles.label} htmlFor="cli-nome">
                  Nome
                </label>
                <input
                  id="cli-nome"
                  className={styles.input}
                  value={filtroClienteNome}
                  onChange={(e) => setFiltroClienteNome(e.target.value)}
                  placeholder="Contém…"
                />
              </div>
              <div className={styles.fieldGrow}>
                <label className={styles.label} htmlFor="cli-tel">
                  Telefone
                </label>
                <input
                  id="cli-tel"
                  className={styles.input}
                  value={filtroClienteTel}
                  onChange={(e) => setFiltroClienteTel(e.target.value)}
                  placeholder="Contém…"
                />
              </div>
              <div className={styles.field} style={{ alignSelf: 'flex-end' }}>
                <Button type="button" onClick={() => void loadClientes()} disabled={loadingClientes}>
                  {loadingClientes ? 'Carregando…' : 'Aplicar filtros'}
                </Button>
              </div>
            </div>
          </Card>
          <p className={styles.meta}>{loadingClientes ? 'Carregando…' : `${clientes.length} cliente(s).`}</p>
          <ExportButtons
            tab="clientes"
            disabled={!clientes.length}
            sheetName="Clientes"
            onCsv={() =>
              exportTableCsv(RELATORIO_CLIENTES_HEADERS, clientesToRows(clientes), `${relatorioFilenameBase('relatorio-clientes')}.csv`)
            }
            onTxt={() =>
              exportTableTxt(RELATORIO_CLIENTES_HEADERS, clientesToRows(clientes), `${relatorioFilenameBase('relatorio-clientes')}.txt`)
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_CLIENTES_HEADERS,
                clientesToRows(clientes),
                `${relatorioFilenameBase('relatorio-clientes')}.xlsx`,
                'Clientes',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_CLIENTES_HEADERS,
                clientesToRows(clientes),
                'Cadastro de clientes',
                `${relatorioFilenameBase('relatorio-clientes')}.pdf`,
              )
            }
          />
          {loadingClientes && !clientes.length ? (
            <LoadingState label="Carregando clientes…" />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Telefone</th>
                    <th>E-mail</th>
                    <th>Ativo</th>
                  </tr>
                </thead>
                <tbody>
                  {clientes.map((c) => (
                    <tr key={c.id}>
                      <td>{c.nome}</td>
                      <td>{c.telefone}</td>
                      <td className={styles.cellClip} title={c.email}>
                        {c.email}
                      </td>
                      <td>{c.ativo ? 'Sim' : 'Não'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === 'servicos' && (
        <section className={styles.section} aria-labelledby="rel-svc-h">
          <h2 id="rel-svc-h" className={styles.sectionTitle}>
            Serviços
          </h2>
          <p className={styles.meta}>Catálogo atual da barbearia.</p>
          <div className={styles.exportRow}>
            <Button type="button" variant="secondary" onClick={() => void loadServicos()} disabled={loadingServicos}>
              {loadingServicos ? 'Carregando…' : 'Recarregar'}
            </Button>
          </div>
          <p className={styles.meta}>{loadingServicos ? 'Carregando…' : `${servicos.length} serviço(s).`}</p>
          <ExportButtons
            tab="servicos"
            disabled={!servicos.length}
            sheetName="Serviços"
            onCsv={() =>
              exportTableCsv(RELATORIO_SERVICOS_HEADERS, servicosToRows(servicos), `${relatorioFilenameBase('relatorio-servicos')}.csv`)
            }
            onTxt={() =>
              exportTableTxt(RELATORIO_SERVICOS_HEADERS, servicosToRows(servicos), `${relatorioFilenameBase('relatorio-servicos')}.txt`)
            }
            onXlsx={() =>
              exportTableXlsx(
                RELATORIO_SERVICOS_HEADERS,
                servicosToRows(servicos),
                `${relatorioFilenameBase('relatorio-servicos')}.xlsx`,
                'Serviços',
              )
            }
            onPdf={() =>
              exportTablePdf(
                RELATORIO_SERVICOS_HEADERS,
                servicosToRows(servicos),
                'Cadastro de serviços',
                `${relatorioFilenameBase('relatorio-servicos')}.pdf`,
              )
            }
          />
          {loadingServicos && !servicos.length ? (
            <LoadingState label="Carregando serviços…" />
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Preço</th>
                    <th>Duração</th>
                    <th>Ativo</th>
                  </tr>
                </thead>
                <tbody>
                  {servicos.map((s) => (
                    <tr key={s.id}>
                      <td>{s.nome}</td>
                      <td className="data-table-valor">{formatBRL(s.preco)}</td>
                      <td>{s.duracaoMin} min</td>
                      <td>{s.ativo ? 'Sim' : 'Não'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
