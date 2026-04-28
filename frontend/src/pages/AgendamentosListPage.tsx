import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { listAgendamentos, patchStatusAgendamento, type ListAgParams } from '@/api/agendamentos';
import { listUsuarios } from '@/api/usuarios';
import type { Agendamento, StatusAgendamento, UsuarioBarbeiro } from '@/types';
import { CancelarAgendamentoDialog } from '@/components/CancelarAgendamentoDialog';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { addCalendarDays, formatBRL, formatDateTimePt, toISODateString } from '@/lib/format';
import { PAGE_SIZE } from '@/lib/pagination';
import { PaginationBar } from '@/components/PaginationBar';
import styles from './AgendamentosListPage.module.css';

const statusLabel: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

function whatsappHref(telefone: string) {
  const digits = (telefone || '').replace(/\D/g, '');
  if (!digits) return '';
  const withCountry = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return `https://wa.me/${withCountry}`;
}

function WhatsAppIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 11.5a7.5 7.5 0 01-11.6 6.3L4 19l1.3-4.1A7.5 7.5 0 1120 11.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.2 9.2c.2-.5.4-.6.8-.6h.5c.2 0 .5 0 .7.5.2.5.6 1.5.6 1.6 0 .1.1.3 0 .5-.1.2-.2.3-.3.5-.1.1-.3.3-.1.6.2.3.8 1.2 1.7 1.9 1.2.9 2.2 1.2 2.5 1.3.3.1.5 0 .6-.2.2-.2.8-.9 1-1.2.2-.3.4-.2.7-.1.3.1 1.8.9 2.1 1 .3.2.5.3.5.5 0 .2 0 1.2-.6 1.9-.6.7-1.4.8-1.9.8-.5 0-1.3-.1-2.6-.7-1.6-.7-2.9-1.8-4-3.2-1-1.3-1.7-2.9-1.8-3.4-.1-.5 0-1 .2-1.4z"
        fill="currentColor"
        opacity="0.85"
      />
    </svg>
  );
}

export function AgendamentosListPage() {
  const { token, role } = useAuth();
  const owner = role === 'OWNER';
  /** Vazio em ambos = sem filtro de data (todos os agendamentos). */
  const [{ ini, fim }, setRange] = useState({ ini: '', fim: '' });
  const [filtroStatus, setFiltroStatus] = useState<StatusAgendamento | ''>('');
  const [filtroBarbeiro, setFiltroBarbeiro] = useState('');
  const [busca, setBusca] = useState('');
  const [buscaDebounced, setBuscaDebounced] = useState('');
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [barbeirosLoading, setBarbeirosLoading] = useState(() => owner && Boolean(token));

  const [items, setItems] = useState<Agendamento[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [cancelAlvo, setCancelAlvo] = useState<{
    id: string;
    nome: string;
    dataLabel: string;
  } | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setBuscaDebounced(busca), 300);
    return () => clearTimeout(t);
  }, [busca]);

  useEffect(() => {
    setPagina(1);
  }, [ini, fim, filtroStatus, filtroBarbeiro, buscaDebounced]);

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

  const queryApi = useMemo((): ListAgParams => {
    const p: ListAgParams = {
      ordem: 'desc',
      pagina,
      limite: PAGE_SIZE,
    };
    if (ini.trim() && fim.trim()) {
      p.dataInicio = ini.trim();
      p.dataFim = fim.trim();
    }
    if (filtroStatus) p.status = filtroStatus;
    if (owner && filtroBarbeiro) p.usuarioId = filtroBarbeiro;
    if (buscaDebounced.trim()) p.busca = buscaDebounced.trim();
    return p;
  }, [ini, fim, filtroStatus, filtroBarbeiro, owner, pagina, buscaDebounced]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const r = await listAgendamentos(token, queryApi);
      setItems(r.items);
      setTotal(r.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token, queryApi]);

  useEffect(() => {
    void load();
  }, [load]);

  async function act(id: string, fn: () => Promise<unknown>) {
    setBusyId(id);
    try {
      await fn();
      await load();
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
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível cancelar');
    } finally {
      setCancelBusy(false);
    }
  }

  function setPreset(dias: number) {
    const f = new Date();
    const i = addCalendarDays(f, -dias);
    setRange({ ini: toISODateString(i), fim: toISODateString(f) });
  }

  function setMesAtual() {
    const f = new Date();
    const i = new Date(f.getFullYear(), f.getMonth(), 1);
    setRange({ ini: toISODateString(i), fim: toISODateString(f) });
  }

  return (
    <div>
      <div className={styles.top}>
        <div>
          <h2 style={{ margin: 0 }}>Agendamentos</h2>
          <p className="caption">
            Por padrão mostra todos os agendamentos (mais recente primeiro). Use as datas para
            limitar o período.
          </p>
        </div>
        <Link to="/app/agenda" className={styles.linkAgenda}>
          Ir para agenda
        </Link>
      </div>

      <Card className={styles.filters}>
        <div className={styles.row}>
          <div className={styles.field}>
            <label className="label-md" htmlFor="al-ini">
              De
            </label>
            <input
              id="al-ini"
              type="date"
              className={styles.input}
              value={ini}
              onChange={(e) => setRange((r) => ({ ...r, ini: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label className="label-md" htmlFor="al-fim">
              Até
            </label>
            <input
              id="al-fim"
              type="date"
              className={styles.input}
              value={fim}
              onChange={(e) => setRange((r) => ({ ...r, fim: e.target.value }))}
            />
          </div>
          <div className={styles.field}>
            <label className="label-md" htmlFor="al-st">
              Status
            </label>
            <select
              id="al-st"
              className={styles.input}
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
            <div className={styles.field}>
              <label className="label-md" htmlFor="al-barb">
                Profissional
              </label>
              <select
                id="al-barb"
                className={styles.input}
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
        <div className={styles.row}>
          <div className={styles.fieldGrow}>
            <label className="label-md" htmlFor="al-busca">
              Buscar cliente ou serviço
            </label>
            <input
              id="al-busca"
              type="search"
              className={styles.input}
              placeholder="Nome, telefone ou serviço"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
        </div>
        <div className={styles.presets}>
          <span className="caption">Atalhos:</span>
          <Button type="button" variant="secondary" onClick={() => setPreset(0)}>
            Hoje
          </Button>
          <Button type="button" variant="secondary" onClick={() => setPreset(7)}>
            7 dias
          </Button>
          <Button type="button" variant="secondary" onClick={() => setPreset(30)}>
            30 dias
          </Button>
          <Button type="button" variant="secondary" onClick={setMesAtual}>
            Mês atual
          </Button>
          <Button type="button" variant="secondary" onClick={() => setRange({ ini: '', fim: '' })}>
            Todas as datas
          </Button>
          <Button type="button" variant="ghost" onClick={() => void load()}>
            Recarregar
          </Button>
        </div>
      </Card>

      <p className={styles.summary}>
        <span className={styles.summaryStrong}>{items.length}</span>
        <span>nesta página</span>
        <span className={styles.summaryMuted}> · {total} no filtro</span>
        {!ini.trim() || !fim.trim() ? (
          <span className={styles.summaryDot}>·</span>
        ) : (
          <span className={styles.summaryDot}>·</span>
        )}
        {!ini.trim() || !fim.trim() ? (
          <span className={styles.summaryMuted}>Período: todas as datas</span>
        ) : (
          <span className={styles.summaryMuted}>
            Período: {ini} a {fim}
          </span>
        )}
      </p>

      {error ? <p className={styles.err}>{error}</p> : null}

      {loading ? (
        <LoadingState block label="Carregando agendamentos…" />
      ) : total === 0 ? (
        <Card>
          <p className="body-md">Nenhum agendamento encontrado.</p>
        </Card>
      ) : (
        <>
          <div className={`data-table-wrap ${styles.tableDesktop}`}>
          <table className="data-table">
            <thead>
              <tr>
                <th className={styles.colDate}>Data e hora</th>
                <th>Cliente</th>
                <th>Serviço</th>
                <th className={`${styles.colMoney} data-table-num`}>Valor</th>
                <th>Status</th>
                {owner ? <th>Profissional</th> : null}
                <th className={styles.colActions}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className={styles.colDate}>{formatDateTimePt(a.dataHora)}</td>
                  <td>
                    <div className={styles.clientCell}>
                      <div className={styles.clientMain}>
                        <span className={styles.clientName}>{a.cliente.nome}</span>
                        {whatsappHref(a.cliente.telefone) ? (
                          <a
                            className={styles.waBtn}
                            href={whatsappHref(a.cliente.telefone)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Chamar ${a.cliente.nome} no WhatsApp`}
                            title="WhatsApp"
                          >
                            <WhatsAppIcon />
                          </a>
                        ) : null}
                      </div>
                      <span className={styles.muted}>{a.cliente.telefone}</span>
                    </div>
                  </td>
                  <td>
                    <div className={styles.svcCell}>
                      <span className={styles.svcName}>{a.servico.nome}</span>
                      <span className={styles.muted}>{a.servico.duracaoMin} min</span>
                    </div>
                  </td>
                  <td className={`${styles.colMoney} data-table-num`}>{formatBRL(a.servico.preco)}</td>
                  <td>
                    <span className={`${styles.st} ${styles[`st_${a.status}`]}`}>
                      {statusLabel[a.status]}
                    </span>
                  </td>
                  {owner ? <td>{a.usuario.nome}</td> : null}
                  <td className={styles.colActions}>
                    <div className={styles.actions}>
                      {a.status === 'PENDENTE' && (
                        <>
                          <Button
                            type="button"
                            disabled={busyId === a.id || cancelBusy}
                            onClick={() =>
                              act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONFIRMADO'))
                            }
                          >
                            Confirmar
                          </Button>
                          <Button
                            type="button"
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
                            type="button"
                            variant="secondary"
                            disabled={busyId === a.id || cancelBusy}
                            onClick={() =>
                              act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONCLUIDO'))
                            }
                          >
                            Concluir
                          </Button>
                          <Button
                            type="button"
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <PaginationBar
            pagina={pagina}
            total={total}
            limite={PAGE_SIZE}
            onPagina={setPagina}
            disabled={loading}
          />

      <div className={styles.cardsScroll}>
        <ul className={styles.cardsMobile}>
          {loading || total === 0
            ? null
            : items.map((a) => (
                <li key={a.id}>
                  <Card className={styles.mobileCard}>
                    <div className={styles.cardHead}>
                      <strong className={styles.cardDate}>{formatDateTimePt(a.dataHora)}</strong>
                      <span className={`${styles.st} ${styles[`st_${a.status}`]}`}>
                        {statusLabel[a.status]}
                      </span>
                    </div>
                    <div className={styles.cardLine}>
                      <span className={styles.cardPrimary}>{a.cliente.nome}</span>
                      {whatsappHref(a.cliente.telefone) ? (
                        <a
                          className={styles.waBtnInline}
                          href={whatsappHref(a.cliente.telefone)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Chamar ${a.cliente.nome} no WhatsApp`}
                          title="WhatsApp"
                        >
                          <WhatsAppIcon />
                        </a>
                      ) : null}
                      <span className={styles.cardSep}>·</span>
                      <span className={styles.cardMuted}>{a.cliente.telefone}</span>
                    </div>
                    <div className={styles.cardLine}>
                      <span className={styles.cardPrimary}>{a.servico.nome}</span>
                      <span className={styles.cardSep}>·</span>
                      <span className={styles.cardMoney}>{formatBRL(a.servico.preco)}</span>
                    </div>
                    {owner ? (
                      <div className={styles.cardLineSmall}>
                        <span className={styles.cardMuted}>Prof.:</span>{' '}
                        <span className={styles.cardPrimary}>{a.usuario.nome}</span>
                      </div>
                    ) : null}
                    <div className={styles.actions}>
                      {a.status === 'PENDENTE' && (
                        <>
                          <Button
                            type="button"
                            disabled={busyId === a.id || cancelBusy}
                            onClick={() =>
                              act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONFIRMADO'))
                            }
                          >
                            Confirmar
                          </Button>
                          <Button
                            type="button"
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
                            type="button"
                            variant="secondary"
                            disabled={busyId === a.id || cancelBusy}
                            onClick={() =>
                              act(a.id, () => patchStatusAgendamento(token!, a.id, 'CONCLUIDO'))
                            }
                          >
                            Concluir
                          </Button>
                          <Button
                            type="button"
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
                </li>
              ))}
        </ul>
      </div>
        </>
      )}

      <CancelarAgendamentoDialog
        open={Boolean(cancelAlvo)}
        clienteNome={cancelAlvo?.nome ?? ''}
        dataHoraLabel={cancelAlvo?.dataLabel}
        busy={cancelBusy}
        onClose={() => !cancelBusy && setCancelAlvo(null)}
        onConfirm={(motivo) => void confirmarCancelar(motivo)}
      />
    </div>
  );
}
