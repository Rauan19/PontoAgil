import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  listAgendamentos,
  patchStatusAgendamento,
  resumoAgendamentos,
  type AgendamentosResumo,
} from '@/api/agendamentos';
import { listUsuarios } from '@/api/usuarios';
import type { Agendamento, StatusAgendamento, UsuarioBarbeiro } from '@/types';
import { Link } from 'react-router-dom';
import { CancelarAgendamentoDialog } from '@/components/CancelarAgendamentoDialog';
import { NewAgendamentoModal } from '@/components/NewAgendamentoModal';
import { LoadingState } from '@/components/LoadingState';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import {
  addCalendarDays,
  formatBRL,
  formatDateShort,
  formatDateTimePt,
  formatTimePt,
  startOfWeekMonday,
  toISODateString,
} from '@/lib/format';
import { agendamentoParamsPorPeriodo, type PeriodoVista } from '@/lib/periodo-agenda';
import { PeriodoToolbar } from '@/components/PeriodoToolbar';
import { PAGE_SIZE } from '@/lib/pagination';
import styles from './AgendaPage.module.css';

const statusLabel: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

const MOTIVO_RESUMO_MAX = 110;

function chaveDiaLocal(iso: string): string {
  const d = new Date(iso);
  return toISODateString(d);
}

function mergeAgendamentosPorId(prev: Agendamento[], next: Agendamento[]): Agendamento[] {
  const seen = new Set(prev.map((x) => x.id));
  const out = [...prev];
  for (const a of next) {
    if (!seen.has(a.id)) {
      seen.add(a.id);
      out.push(a);
    }
  }
  return out;
}

export function AgendaPage() {
  const { token, role, usuarioId } = useAuth();
  const owner = role === 'OWNER';
  const [vista, setVista] = useState<PeriodoVista>('dia');
  const [cursor, setCursor] = useState(() => new Date());
  const [filtroStatus, setFiltroStatus] = useState<StatusAgendamento | ''>('');
  const [filtroBarbeiro, setFiltroBarbeiro] = useState('');
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [barbeirosLoading, setBarbeirosLoading] = useState(() => owner && Boolean(token));

  const [resumo, setResumo] = useState<AgendamentosResumo | null>(null);
  const [items, setItems] = useState<Agendamento[]>([]);
  const [totalLista, setTotalLista] = useState(0);
  const [paginaCarregada, setPaginaCarregada] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMais, setLoadingMais] = useState(false);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modalNovo, setModalNovo] = useState(false);
  const [cancelAlvo, setCancelAlvo] = useState<{
    id: string;
    nome: string;
    dataLabel: string;
  } | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [motivoLeitura, setMotivoLeitura] = useState<string | null>(null);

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

  const queryBase = useMemo(() => {
    const p = { ...agendamentoParamsPorPeriodo(vista, cursor), ordem: 'asc' as const };
    if (filtroStatus) p.status = filtroStatus;
    if (owner && filtroBarbeiro) p.usuarioId = filtroBarbeiro;
    return p;
  }, [vista, cursor, filtroStatus, filtroBarbeiro, owner]);

  const loadInitial = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    setLoadingMais(false);
    try {
      const [sum, first] = await Promise.all([
        resumoAgendamentos(token, queryBase),
        listAgendamentos(token, { ...queryBase, pagina: 1, limite: PAGE_SIZE }),
      ]);
      setResumo(sum);
      setItems(first.items);
      setTotalLista(first.total);
      setPaginaCarregada(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar agenda');
      setItems([]);
      setResumo(null);
      setTotalLista(0);
    } finally {
      setLoading(false);
    }
  }, [token, queryBase]);

  useEffect(() => {
    void loadInitial();
  }, [loadInitial]);

  const loadMais = useCallback(async () => {
    if (!token || loadingMais || items.length >= totalLista) return;
    const next = paginaCarregada + 1;
    setLoadingMais(true);
    setError('');
    try {
      const r = await listAgendamentos(token, {
        ...queryBase,
        pagina: next,
        limite: PAGE_SIZE,
      });
      if (r.items.length === 0) return;
      setPaginaCarregada(next);
      setItems((prev) => mergeAgendamentosPorId(prev, r.items));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar mais');
    } finally {
      setLoadingMais(false);
    }
  }, [token, queryBase, paginaCarregada, items.length, totalLista, loadingMais]);

  const stats = resumo?.porStatus ?? {
    PENDENTE: 0,
    CONFIRMADO: 0,
    CANCELADO: 0,
    CONCLUIDO: 0,
  };

  const porDia = useMemo(() => {
    const m = new Map<string, Agendamento[]>();
    for (const a of items) {
      const k = chaveDiaLocal(a.dataHora);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(a);
    }
    const keys = [...m.keys()].sort();
    return keys.map((k) => ({ dia: k, list: m.get(k)! }));
  }, [items]);

  const porMesAno = useMemo(() => {
    const m = new Map<string, Agendamento[]>();
    for (const a of items) {
      const d = new Date(a.dataHora);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(a);
    }
    const keys = [...m.keys()].sort();
    return keys.map((k) => ({ mes: k, list: m.get(k)! }));
  }, [items]);

  const diasSemana = useMemo(() => {
    const ini = startOfWeekMonday(cursor);
    return Array.from({ length: 7 }, (_, i) => addCalendarDays(ini, i));
  }, [cursor]);

  const itensPorDiaSemana = useMemo(() => {
    const map = new Map<string, Agendamento[]>();
    for (const d of diasSemana) map.set(toISODateString(d), []);
    for (const a of items) {
      const k = chaveDiaLocal(a.dataHora);
      if (map.has(k)) map.get(k)!.push(a);
    }
    return map;
  }, [items, diasSemana]);

  async function act(id: string, fn: () => Promise<unknown>) {
    setBusyId(id);
    try {
      await fn();
      await loadInitial();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ação não concluída');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmarCancelar(motivo: string) {
    if (!token || !cancelAlvo) return;
    setCancelBusy(true);
    setError('');
    try {
      await patchStatusAgendamento(token, cancelAlvo.id, 'CANCELADO', {
        motivoCancelamento: motivo,
      });
      setCancelAlvo(null);
      await loadInitial();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível cancelar');
    } finally {
      setCancelBusy(false);
    }
  }

  function cardAgendamento(a: Agendamento) {
    return (
      <Card key={a.id} className={styles.card}>
        <div className={styles.head}>
          <span className={styles.badge}>{formatDateTimePt(a.dataHora)}</span>
          <span className={`${styles.status} ${styles[`st_${a.status}`]}`}>
            {statusLabel[a.status]}
          </span>
        </div>
        <h3 className={styles.client}>{a.cliente.nome}</h3>
        <p className="body-md">
          {a.servico.nome} · <span className="data-table-valor">{formatBRL(a.servico.preco)}</span> ·{' '}
          {a.servico.duracaoMin} min
        </p>
        <p className="caption">Profissional: {a.usuario.nome}</p>
        {a.observacao ? <p className="caption">Obs.: {a.observacao}</p> : null}
        {a.status === 'CANCELADO' && (a.motivoCancelamento?.trim() ?? '').length > 0 ? (
          <div className={styles.motivoBox}>
            <div className={styles.motivoTitulo}>
              <span className={styles.motivoDot} aria-hidden />
              <span>Motivo do cancelamento</span>
            </div>
            <p className={styles.motivoTexto}>
              {(a.motivoCancelamento ?? '').trim().length > MOTIVO_RESUMO_MAX
                ? `${(a.motivoCancelamento ?? '').trim().slice(0, MOTIVO_RESUMO_MAX)}…`
                : (a.motivoCancelamento ?? '').trim()}
            </p>
            {(a.motivoCancelamento ?? '').trim().length > MOTIVO_RESUMO_MAX ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setMotivoLeitura((a.motivoCancelamento ?? '').trim())}
              >
                Exibir motivo completo
              </Button>
            ) : null}
          </div>
        ) : null}
        <hr className={styles.divider} />
        <div className={styles.actions}>
          {a.status === 'PENDENTE' && (
            <>
              <Button
                disabled={busyId === a.id}
                onClick={() =>
                  act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONFIRMADO'))
                }
              >
                Confirmar
              </Button>
              <Button
                variant="danger"
                disabled={busyId === a.id || cancelBusy}
                onClick={() =>
                  setCancelAlvo({
                    id: a.id,
                    nome: a.cliente.nome,
                    dataLabel: formatDateTimePt(a.dataHora),
                  })
                }
              >
                Cancelar
              </Button>
            </>
          )}
          {a.status === 'CONFIRMADO' && (
            <>
              <Button
                variant="secondary"
                disabled={busyId === a.id}
                onClick={() => act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONCLUIDO'))}
              >
                Concluir
              </Button>
              <Button
                variant="danger"
                disabled={busyId === a.id || cancelBusy}
                onClick={() =>
                  setCancelAlvo({
                    id: a.id,
                    nome: a.cliente.nome,
                    dataLabel: formatDateTimePt(a.dataHora),
                  })
                }
              >
                Cancelar
              </Button>
            </>
          )}
        </div>
      </Card>
    );
  }

  return (
    <div>
      <div className={styles.topRow}>
        <div>
          <h2 style={{ margin: 0 }}>Agenda</h2>
          <p className="caption">
            Visualize por dia, semana, mês ou ano e gerencie status.{' '}
            <Link to="/app/agendamentos" className={styles.agendaLink}>
              Ver lista de agendamentos
            </Link>
          </p>
        </div>
        <Button type="button" onClick={() => setModalNovo(true)}>
          Novo agendamento
        </Button>
      </div>

      <PeriodoToolbar vista={vista} setVista={setVista} cursor={cursor} setCursor={setCursor} />

      <div className={styles.filters}>
        <div className={styles.filterBlock}>
          <label className="label-md" htmlFor="f-st">
            Status
          </label>
          <select
            id="f-st"
            className={styles.select}
            value={filtroStatus}
            onChange={(e) => setFiltroStatus((e.target.value || '') as StatusAgendamento | '')}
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
          <div className={styles.filterBlock}>
            <label className="label-md" htmlFor="f-barb">
              Profissional
            </label>
            <select
              id="f-barb"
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
      </div>

      <div className={styles.stats}>
        <span>
          <strong>{resumo?.total ?? items.length}</strong> no período
          {items.length < (resumo?.total ?? 0) ? (
            <span className="caption"> ({items.length} carregados)</span>
          ) : null}
        </span>
        <span>Pend.: {stats.PENDENTE}</span>
        <span>Conf.: {stats.CONFIRMADO}</span>
        <span>Conc.: {stats.CONCLUIDO}</span>
        <span>Canc.: {stats.CANCELADO}</span>
      </div>

      {error ? <p className={styles.err}>{error}</p> : null}

      {loading ? (
        <LoadingState block label="Carregando agenda…" />
      ) : vista === 'semana' ? (
        <div className={styles.weekGrid}>
          {diasSemana.map((d) => {
            const k = toISODateString(d);
            const list = itensPorDiaSemana.get(k) ?? [];
            return (
              <div key={k} className={styles.weekCol}>
                <div className={styles.weekHead}>
                  <span className={styles.weekDow}>
                    {d.toLocaleDateString('pt-BR', { weekday: 'short' })}
                  </span>
                  <span className={styles.weekDayNum}>{d.getDate()}</span>
                </div>
                <div className={styles.weekList}>
                  {list.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      className={styles.weekPill}
                      title={
                        a.status === 'CANCELADO' && (a.motivoCancelamento?.trim() ?? '').length > 0
                          ? `${a.cliente.nome} — ${statusLabel[a.status]} — Motivo: ${(a.motivoCancelamento ?? '').trim().slice(0, 100)}${(a.motivoCancelamento ?? '').trim().length > 100 ? '…' : ''}`
                          : `${a.cliente.nome} — ${statusLabel[a.status]}`
                      }
                      onClick={() => {
                        setVista('dia');
                        setCursor(new Date(a.dataHora));
                      }}
                    >
                      <span className={styles.weekTime}>{formatTimePt(a.dataHora)}</span>
                      <span className={styles.weekName}>{a.cliente.nome}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : vista === 'mes' ? (
        items.length === 0 ? (
          <Card>
            <p className="body-md">Nenhum agendamento neste período.</p>
          </Card>
        ) : (
          <div className={styles.grouped}>
            {porDia.map(({ dia, list }) => (
              <section key={dia} className={styles.daySection}>
                <h3 className={styles.dayHeading}>{formatDateShort(`${dia}T12:00:00`)}</h3>
                <ul className={styles.list}>{list.map((a) => cardAgendamento(a))}</ul>
              </section>
            ))}
          </div>
        )
      ) : vista === 'ano' ? (
        items.length === 0 ? (
          <Card>
            <p className="body-md">Nenhum agendamento neste ano.</p>
          </Card>
        ) : (
          <div className={styles.grouped}>
            {porMesAno.map(({ mes, list }) => (
              <section key={mes} className={styles.daySection}>
                <h3 className={styles.dayHeading}>
                  {mes.slice(5, 7)}/{mes.slice(0, 4)} — {list.length} agend.
                </h3>
                <ul className={styles.list}>{list.map((a) => cardAgendamento(a))}</ul>
              </section>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <Card>
          <p className="body-md">Nenhum agendamento nesta data.</p>
        </Card>
      ) : (
        <ul className={styles.list}>{items.map((a) => cardAgendamento(a))}</ul>
      )}

      {!loading && items.length < totalLista ? (
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
          <Button type="button" variant="secondary" disabled={loadingMais} onClick={() => void loadMais()}>
            {loadingMais ? 'Carregando…' : 'Carregar mais agendamentos'}
          </Button>
        </div>
      ) : null}

      {token && role ? (
        <NewAgendamentoModal
          open={modalNovo}
          token={token}
          role={role}
          usuarioId={usuarioId}
          onClose={() => setModalNovo(false)}
          onCreated={() => void loadInitial()}
        />
      ) : null}

      <CancelarAgendamentoDialog
        open={Boolean(cancelAlvo)}
        clienteNome={cancelAlvo?.nome ?? ''}
        dataHoraLabel={cancelAlvo?.dataLabel}
        busy={cancelBusy}
        onClose={() => !cancelBusy && setCancelAlvo(null)}
        onConfirm={(motivo) => void confirmarCancelar(motivo)}
      />

      {motivoLeitura ? (
        <div className={styles.readOverlay}>
          <div
            className={styles.readBackdrop}
            onClick={() => setMotivoLeitura(null)}
            aria-hidden
          />
          <Card className={styles.readModal} elevated compact>
            <h2 className={styles.readTitle}>Motivo do cancelamento</h2>
            <p className={styles.readBody}>{motivoLeitura}</p>
            <div className={styles.readActions}>
              <Button type="button" onClick={() => setMotivoLeitura(null)}>
                Fechar
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
