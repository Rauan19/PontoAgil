import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { listAgendamentos } from '@/api/agendamentos';
import type { Agendamento, StatusAgendamento } from '@/types';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { PeriodoToolbar } from '@/components/PeriodoToolbar';
import { agendamentoParamsPorPeriodo, tituloPeriodoAgenda, type PeriodoVista } from '@/lib/periodo-agenda';
import { formatBRL, formatTimePt } from '@/lib/format';
import styles from './DashboardPage.module.css';

const statusPt: Record<StatusAgendamento, string> = {
  PENDENTE: 'Pendente',
  CONFIRMADO: 'Confirmado',
  CANCELADO: 'Cancelado',
  CONCLUIDO: 'Concluído',
};

function somaPreco(list: Agendamento[], ok: (a: Agendamento) => boolean): number {
  return list.filter(ok).reduce((acc, a) => acc + Number(a.servico.preco || 0), 0);
}

export function DashboardPage() {
  const { token, usuarioId, role } = useAuth();
  const owner = role === 'OWNER';
  const [vista, setVista] = useState<PeriodoVista>('mes');
  const [cursor, setCursor] = useState(() => new Date());
  const [items, setItems] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token || !usuarioId) return;
    setLoading(true);
    setError('');
    try {
      const { items } = await listAgendamentos(token, {
        ...agendamentoParamsPorPeriodo(vista, cursor),
        usuarioId,
      });
      setItems(items);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [token, usuarioId, vista, cursor]);

  useEffect(() => {
    void load();
  }, [load]);

  const porStatus = useMemo(() => {
    const o: Record<StatusAgendamento, number> = {
      PENDENTE: 0,
      CONFIRMADO: 0,
      CANCELADO: 0,
      CONCLUIDO: 0,
    };
    for (const a of items) o[a.status] += 1;
    return o;
  }, [items]);

  const faturado = useMemo(
    () => somaPreco(items, (a) => a.status === 'CONCLUIDO'),
    [items],
  );

  const previsto = useMemo(
    () =>
      somaPreco(
        items,
        (a) => a.status === 'PENDENTE' || a.status === 'CONFIRMADO',
      ),
    [items],
  );

  const proximos = useMemo(() => {
    const now = Date.now();
    return [...items]
      .filter((a) => a.status !== 'CANCELADO' && new Date(a.dataHora).getTime() >= now)
      .sort((a, b) => new Date(a.dataHora).getTime() - new Date(b.dataHora).getTime())
      .slice(0, 6);
  }, [items]);

  const links = [
    { to: '/app/faturamento', label: 'Faturamento', desc: 'Relatório e detalhe por período', icon: WalletIcon, tone: 'gold' },
    { to: '/app/agenda', label: 'Agenda', desc: 'Dia, semana, mês e ano', icon: CalendarIcon, tone: 'blue' },
    { to: '/app/agendamentos', label: 'Agendamentos', desc: 'Lista com filtros', icon: ListIcon, tone: 'navy' },
    { to: '/app/servicos', label: 'Serviços', desc: 'Preços e duração', icon: ScissorsIcon, tone: 'red' },
    { to: '/app/clientes', label: 'Clientes', desc: 'Cadastro e histórico', icon: UsersIcon, tone: 'teal' },
  ] as const;

  return (
    <div className={styles.root}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroTop}>
            <div>
              <h2 className={styles.title}>Início</h2>
              <p className={styles.introText}>
                {owner
                  ? 'Atendimentos da loja no período (todos os profissionais). Ajuste o recorte para ver faturamento, status e próximos horários.'
                  : 'Seus atendimentos no período. Ajuste o recorte para ver faturamento, status e próximos horários.'}
              </p>
            </div>
          </div>
          <div className={styles.heroToolbar}>
            <PeriodoToolbar vista={vista} setVista={setVista} cursor={cursor} setCursor={setCursor} />
          </div>
        </div>
      </header>

      {error ? <p className={styles.err}>{error}</p> : null}

      {!usuarioId ? (
        <p className="body-md">Sessão inválida. Entre novamente.</p>
      ) : loading ? (
        <LoadingState block label="Carregando painel…" />
      ) : (
        <>
          <div className={styles.gridKpis}>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>
                {owner ? 'Agendamentos da loja no período' : 'Seus agendamentos no período'}
              </span>
              <strong className={styles.kpiVal}>{items.length}</strong>
            </Card>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>
                {owner ? 'Faturado da loja (concluídos)' : 'Seu faturado (concluídos)'}
              </span>
              <strong className={styles.kpiVal}>{formatBRL(faturado)}</strong>
            </Card>
            <Card className={styles.kpi}>
              <span className={styles.kpiLabel}>
                {owner ? 'Em aberto na loja (pend. + conf.)' : 'Seu em aberto (pend. + conf.)'}
              </span>
              <strong className={styles.kpiVal}>{formatBRL(previsto)}</strong>
            </Card>
          </div>

          <section className={styles.statusSection} aria-labelledby="dash-status-title">
            <h3 id="dash-status-title" className={styles.statusHeading}>
              Status no período
            </h3>
            <ul className={styles.statusList}>
              {(Object.keys(porStatus) as StatusAgendamento[]).map((s) => (
                <li key={s} className={styles.statusItem} data-status={s}>
                  <span className={styles.statusItemLabel}>{statusPt[s]}</span>
                  <strong className={styles.statusItemVal}>{porStatus[s]}</strong>
                </li>
              ))}
            </ul>
          </section>

          <div className={styles.quick}>
            {links.map(({ to, label, desc, icon: Icon, tone }) => (
              <Link key={to} to={to} className={`${styles.quickCard} ${styles[`quickCard_${tone}`]}`}>
                <span className={styles.quickIcon} aria-hidden>
                  <Icon />
                </span>
                <div className={styles.quickText}>
                  <strong>{label}</strong>
                  <span>{desc}</span>
                </div>
              </Link>
            ))}
          </div>

          <Card>
            <h3 className={styles.h3}>Próximos horários (no período selecionado)</h3>
            {proximos.length === 0 ? (
              <p className="body-md">Nenhum agendamento futuro neste recorte.</p>
            ) : (
              <ul className={styles.nextList}>
                {proximos.map((a) => (
                  <li key={a.id} className={styles.nextItem}>
                    <div className={styles.nextRail}>
                      <span className={styles.nextTime}>{formatTimePt(a.dataHora)}</span>
                      <span className={styles.nextDateShort}>
                        {new Date(a.dataHora).toLocaleDateString('pt-BR', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                    </div>
                    <div className={styles.nextBody}>
                      <span className={styles.nextClient}>{a.cliente.nome}</span>
                      <span className={styles.nextMeta}>
                        {owner ? `${a.usuario?.nome ?? '—'} · ` : ''}
                        {a.servico.nome} ·{' '}
                        <span className={styles.nextPrice}>{formatBRL(a.servico.preco)}</span>
                      </span>
                    </div>
                    <span className={styles.pill}>{statusPt[a.status]}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="caption" style={{ marginTop: 'var(--space-md)' }}>
              Período: {tituloPeriodoAgenda(vista, cursor)} ·{' '}
              <button type="button" className={styles.linkBtn} onClick={() => void load()}>
                Atualizar
              </button>
            </p>
          </Card>
        </>
      )}
    </div>
  );
}

const ICON = 20;

function WalletIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M19 7V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2v-2M19 7h-4a2 2 0 100 4h4V7z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 3v3M17 3v3M4 9h16M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M17 21a6 6 0 00-12 0M23 21a5 5 0 00-8-4M1 21a5 5 0 018-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M11 11a4 4 0 100-8 4 4 0 000 8zM19 8a3 3 0 10-6 0 3 3 0 006 0z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ScissorsIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 8a3 3 0 106 0 3 3 0 00-6 0zM4 16a3 3 0 106 0 3 3 0 00-6 0z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M20 4l-9.5 7.5M20 20l-9.5-7.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
