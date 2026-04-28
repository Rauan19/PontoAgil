import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { cancelarAgendamento, listAgendamentos } from '@/api/agendamentos';
import type { Agendamento, StatusAgendamento } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CancelarAgendamentoDialog } from '@/components/CancelarAgendamentoDialog';
import { LoadingState } from '@/components/LoadingState';
import { formatBRL, formatDateShort, formatDateTimePt, formatTimePt } from '@/lib/format';
import { PAGE_SIZE } from '@/lib/pagination';
import { PaginationBar } from '@/components/PaginationBar';
import styles from './ClienteAgendamentosPage.module.css';

const MOTIVO_RESUMO_MAX = 110;

const statusLabel: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

export function ClienteAgendamentosPage() {
  const navigate = useNavigate();
  const { token, role } = useAuth();
  const [items, setItems] = useState<Agendamento[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [motivoLeitura, setMotivoLeitura] = useState<string | null>(null);
  const [cancelAlvo, setCancelAlvo] = useState<{
    id: string;
    servicoNome: string;
    dataHoraLabel: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const r = await listAgendamentos(token, {
        ordem: 'desc',
        pagina,
        limite: PAGE_SIZE,
      });
      setItems(r.items);
      setTotal(r.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token, pagina]);

  useEffect(() => {
    void load();
  }, [load]);

  const podeCancelar = useCallback((a: Agendamento) => {
    return a.status === 'PENDENTE' || a.status === 'CONFIRMADO';
  }, []);

  const confirmarCancelar = useCallback(
    async (motivo: string) => {
      if (!token || !cancelAlvo) return;
      setBusyId(cancelAlvo.id);
      setError('');
      try {
        await cancelarAgendamento(token, cancelAlvo.id, {
          motivoCancelamento: motivo.trim() || undefined,
        });
        setCancelAlvo(null);
        await load();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não foi possível cancelar');
      } finally {
        setBusyId(null);
      }
    },
    [token, cancelAlvo, load],
  );

  if (!token) return <Navigate to="/login" replace />;
  if (role && role !== 'CLIENTE') return <Navigate to="/app/agenda" replace />;

  return (
    <div className={`container ${styles.page}`}>
      <header className={styles.hero}>
        <div className={styles.heroTop}>
          <div className={styles.heroTitleRow}>
            <h1 className={styles.title}>Agendamentos</h1>
            {!loading && total > 0 ? (
              <span
                className={styles.countBadge}
                aria-label={total === 1 ? '1 agendamento' : `${total} agendamentos`}
              >
                {total}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      {loading ? (
        <div className={styles.loadWrap}>
          <LoadingState block label="Carregando…" />
        </div>
      ) : error ? (
        <Card elevated compact>
          <div className={styles.notice} role="alert">
            <p className={styles.err}>{error}</p>
          </div>
          <Button onClick={() => void load()}>Tentar novamente</Button>
        </Card>
      ) : total === 0 ? (
        <Card elevated compact>
          <div className={styles.emptyShell}>
            <div className={styles.emptyIcon} aria-hidden>
              📅
            </div>
            <h2 className={styles.emptyTitle}>Nada por aqui ainda</h2>
            <p className={styles.emptyText}>
              Depois de agendar pelo link da barbearia, seus horários aparecem aqui.
            </p>
            <div className={styles.emptyActions}>
              <Button type="button" onClick={() => navigate('/login')}>
                Voltar ao início
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className={styles.grid}>
          {items.map((a) => {
            const busy = busyId === a.id;
            return (
              <Card
                compact
                key={a.id}
                className={`${styles.appt} ${styles[`appt_${a.status}`]} ${
                  a.status === 'CANCELADO' && (a.motivoCancelamento?.trim() ?? '').length > 0
                    ? styles.apptComMotivo
                    : ''
                }`}
              >
                <div className={styles.apptInner}>
                  <div className={styles.whenBlock}>
                    <span className={styles.dateLine}>{formatDateShort(a.dataHora)}</span>
                    <span className={styles.timeLine}>{formatTimePt(a.dataHora)}</span>
                  </div>
                  <div className={styles.body}>
                    <div className={styles.headRow}>
                      <div className={styles.svc}>{a.servico.nome}</div>
                      <div className={`${styles.pill} ${styles[`pill_${a.status}`]}`}>
                        {statusLabel[a.status]}
                      </div>
                    </div>
                    <div className={styles.priceRow}>
                      <span className={styles.priceLabel}>Valor</span>
                      <span className={styles.price}>{formatBRL(a.servico.preco)}</span>
                    </div>
                    <div className={styles.proRow}>
                      <span className={styles.proIcon} aria-hidden>
                        ✂️
                      </span>
                      <span className={styles.muted}>Profissional</span>
                      <span className={styles.strong}>{a.usuario.nome}</span>
                    </div>
                    {a.observacao ? (
                      <p className={styles.obs}>
                        <span className={styles.obsLabel}>Obs.</span>
                        {a.observacao}
                      </p>
                    ) : null}
                    {a.status === 'CANCELADO' &&
                    (a.motivoCancelamento?.trim() ?? '').length > 0 ? (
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
                    {podeCancelar(a) ? (
                      <div className={styles.actions}>
                        <Button
                          variant="danger"
                          disabled={busy || cancelAlvo !== null}
                          onClick={() =>
                            setCancelAlvo({
                              id: a.id,
                              servicoNome: a.servico.nome,
                              dataHoraLabel: formatDateTimePt(a.dataHora),
                            })
                          }
                        >
                          Cancelar agendamento
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </Card>
            );
          })}
          <div className={styles.footer}>
            <PaginationBar
              pagina={pagina}
              total={total}
              limite={PAGE_SIZE}
              onPagina={setPagina}
              disabled={loading}
            />
          </div>
        </div>
      )}

      <CancelarAgendamentoDialog
        open={cancelAlvo !== null}
        clienteNome={cancelAlvo?.servicoNome ?? ''}
        dataHoraLabel={cancelAlvo?.dataHoraLabel}
        modoCliente
        busy={cancelAlvo != null && busyId === cancelAlvo.id}
        onClose={() => {
          if (busyId === cancelAlvo?.id) return;
          setCancelAlvo(null);
        }}
        onConfirm={(motivo) => confirmarCancelar(motivo)}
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
