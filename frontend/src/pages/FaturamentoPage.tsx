import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  listAgendamentos,
  resumoAgendamentos,
  resumoEquipeAgendamentos,
  type AgendamentosResumo,
  type ListAgParams,
  type ResumoEquipeResponse,
} from '@/api/agendamentos';
import { listUsuarios } from '@/api/usuarios';
import type { Agendamento, StatusAgendamento, UsuarioBarbeiro } from '@/types';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { PeriodoToolbar } from '@/components/PeriodoToolbar';
import { PaginationBar } from '@/components/PaginationBar';
import { agendamentoParamsPorPeriodo, type PeriodoVista } from '@/lib/periodo-agenda';
import { formatBRL, formatDateTimePt } from '@/lib/format';
import { PAGE_SIZE } from '@/lib/pagination';
import styles from './FaturamentoPage.module.css';

const statusPt: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

export function FaturamentoPage() {
  const { token, usuarioId, role } = useAuth();
  const owner = role === 'OWNER';
  const [vista, setVista] = useState<PeriodoVista>('mes');
  const [cursor, setCursor] = useState(() => new Date());
  const [filtroBarbeiro, setFiltroBarbeiro] = useState('');
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [barbeirosLoading, setBarbeirosLoading] = useState(() => owner && Boolean(token));

  const [resumo, setResumo] = useState<AgendamentosResumo | null>(null);
  const [resumoEquipe, setResumoEquipe] = useState<ResumoEquipeResponse | null>(null);
  const [items, setItems] = useState<Agendamento[]>([]);
  const [totalLista, setTotalLista] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [loading, setLoading] = useState(true);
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

  const queryBase = useMemo((): ListAgParams | null => {
    const periodo = agendamentoParamsPorPeriodo(vista, cursor);
    if (owner) {
      if (filtroBarbeiro) return { ...periodo, usuarioId: filtroBarbeiro };
      return periodo;
    }
    if (!usuarioId) return null;
    return { ...periodo, usuarioId };
  }, [vista, cursor, owner, filtroBarbeiro, usuarioId]);

  useEffect(() => {
    setPagina(1);
  }, [queryBase]);

  const load = useCallback(async () => {
    if (!token || !queryBase) return;
    setLoading(true);
    setError('');
    try {
      if (owner) {
        const [sum, eq, page] = await Promise.all([
          resumoAgendamentos(token, queryBase),
          resumoEquipeAgendamentos(token, queryBase),
          listAgendamentos(token, {
            ...queryBase,
            pagina,
            limite: PAGE_SIZE,
          }),
        ]);
        setResumo(sum);
        setResumoEquipe(eq);
        setItems(page.items);
        setTotalLista(page.total);
      } else {
        const [sum, page] = await Promise.all([
          resumoAgendamentos(token, queryBase),
          listAgendamentos(token, {
            ...queryBase,
            pagina,
            limite: PAGE_SIZE,
          }),
        ]);
        setResumo(sum);
        setResumoEquipe(null);
        setItems(page.items);
        setTotalLista(page.total);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
      setResumo(null);
      setResumoEquipe(null);
      setTotalLista(0);
    } finally {
      setLoading(false);
    }
  }, [token, queryBase, pagina, owner]);

  useEffect(() => {
    void load();
  }, [load]);

  const porStatus = resumo?.porStatus ?? {
    PENDENTE: 0,
    CONFIRMADO: 0,
    CANCELADO: 0,
    CONCLUIDO: 0,
  };

  const faturado = resumo?.faturado ?? 0;
  const previsto = resumo?.previsto ?? 0;

  const linhas = useMemo(
    () =>
      [...items].sort(
        (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime(),
      ),
    [items],
  );

  const kpiAgendamentosLabel = owner
    ? filtroBarbeiro
      ? 'Agendamentos no período (filtro)'
      : 'Agendamentos da loja no período'
    : 'Seus agendamentos no período';

  const kpiFaturadoLabel = owner
    ? filtroBarbeiro
      ? 'Faturado no período (filtro)'
      : 'Faturado da loja (concluídos)'
    : 'Seu faturado (concluídos)';

  const kpiPrevistoLabel = owner
    ? filtroBarbeiro
      ? 'Em aberto no período (filtro)'
      : 'Em aberto na loja (pend. + conf.)'
    : 'Seu em aberto (pend. + conf.)';

  return (
    <div>
      <h2 style={{ margin: 0 }}>Faturamento</h2>

      <PeriodoToolbar vista={vista} setVista={setVista} cursor={cursor} setCursor={setCursor} />

      {owner ? (
        <Card className={styles.filterCard}>
          <div className={styles.filterRow}>
            <label className={styles.filterLabel} htmlFor="fat-barb">
              Profissional
            </label>
            <select
              id="fat-barb"
              className={styles.filterSelect}
              value={filtroBarbeiro}
              onChange={(e) => setFiltroBarbeiro(e.target.value)}
              disabled={barbeirosLoading}
              aria-busy={barbeirosLoading}
            >
              <option value="">Todos (visão da loja)</option>
              {barbeiros.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.nome}
                  {b.role === 'OWNER' ? ' (dono)' : ''}
                </option>
              ))}
            </select>
            {barbeirosLoading ? (
              <LoadingState compact label="Carregando equipe…" />
            ) : null}
          </div>
          <p className="caption" style={{ margin: '8px 0 0' }}>
            Só você vê o consolidado de toda a equipe. Cada barbeiro no painel vê apenas o próprio
            faturamento.
          </p>
        </Card>
      ) : null}

      {error ? <p className={styles.err}>{error}</p> : null}

      {!owner && !usuarioId ? (
        <p className="body-md">Sessão inválida. Entre novamente.</p>
      ) : loading ? (
        <LoadingState block label="Carregando faturamento…" />
      ) : (
        <>
          <div className={styles.gridKpis}>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>{kpiAgendamentosLabel}</span>
              <strong className={styles.kpiVal}>{resumo?.total ?? 0}</strong>
            </Card>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>{kpiFaturadoLabel}</span>
              <strong className={styles.kpiVal}>{formatBRL(faturado)}</strong>
            </Card>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>{kpiPrevistoLabel}</span>
              <strong className={styles.kpiVal}>{formatBRL(previsto)}</strong>
            </Card>
          </div>

          <Card className={styles.statusCard}>
            <h3 className={styles.h3}>Quantidade por status</h3>
            <ul className={styles.statusList}>
              {(Object.keys(porStatus) as StatusAgendamento[]).map((s) => (
                <li key={s}>
                  <span>{statusPt[s]}</span>
                  <strong>{porStatus[s]}</strong>
                </li>
              ))}
            </ul>
          </Card>

          {owner && resumoEquipe && resumoEquipe.linhas.length > 0 ? (
            <Card className={styles.statusCard}>
              <h3 className={styles.h3}>Por profissional (período)</h3>
              <p className="caption" style={{ marginTop: 0 }}>
                Quantidade de agendamentos e valores por serviço (concluídos = recebido; pendente +
                confirmado = previsto).
              </p>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Profissional</th>
                      <th className="data-table-num">Agend.</th>
                      <th className="data-table-num data-table-valor">Faturado</th>
                      <th className="data-table-num data-table-valor">Em aberto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumoEquipe.linhas.map((r) => (
                      <tr key={r.usuarioId}>
                        <td>{r.nome}</td>
                        <td className="data-table-num">{r.total}</td>
                        <td className="data-table-num data-table-valor">{formatBRL(r.faturado)}</td>
                        <td className="data-table-num data-table-valor">{formatBRL(r.previsto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          <Card>
            <h3 className={styles.h3}>
              {owner ? 'Detalhe dos agendamentos' : 'Detalhe dos seus agendamentos'}
            </h3>
            {totalLista === 0 ? (
              <p className="body-md">Nenhum agendamento neste período.</p>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Data e hora</th>
                      {owner ? <th>Profissional</th> : null}
                      <th>Cliente</th>
                      <th>Serviço</th>
                      <th className="data-table-num data-table-valor">Valor</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.map((a) => (
                      <tr key={a.id}>
                        <td>{formatDateTimePt(a.dataHora)}</td>
                        {owner ? <td>{a.usuario?.nome ?? '—'}</td> : null}
                        <td>{a.cliente.nome}</td>
                        <td>{a.servico.nome}</td>
                        <td className="data-table-num data-table-valor">{formatBRL(a.servico.preco)}</td>
                        <td>
                          <span className={`${styles.st} ${styles[`st_${a.status}`]}`}>
                            {statusPt[a.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <PaginationBar
              pagina={pagina}
              total={totalLista}
              limite={PAGE_SIZE}
              onPagina={setPagina}
              disabled={loading}
            />
          </Card>
        </>
      )}
    </div>
  );
}
