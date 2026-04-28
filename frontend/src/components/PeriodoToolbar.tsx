import { Button } from '@/components/Button';
import {
  deslocarCursorPeriodo,
  tituloPeriodoAgenda,
  type PeriodoVista,
} from '@/lib/periodo-agenda';
import { localDateInputValue } from '@/lib/format';
import styles from './PeriodoToolbar.module.css';

type Props = {
  vista: PeriodoVista;
  setVista: (v: PeriodoVista) => void;
  cursor: Date;
  setCursor: (d: Date) => void;
};

export function PeriodoToolbar({ vista, setVista, cursor, setCursor }: Props) {
  return (
    <>
      <div className={styles.viewTabs} role="tablist" aria-label="Período">
        {(['dia', 'semana', 'mes', 'ano'] as const).map((v) => (
          <button
            key={v}
            type="button"
            role="tab"
            aria-selected={vista === v}
            className={`${styles.viewTab} ${vista === v ? styles.viewTab_on : ''}`}
            onClick={() => setVista(v)}
          >
            {v === 'dia' ? 'Dia' : v === 'semana' ? 'Semana' : v === 'mes' ? 'Mês' : 'Ano'}
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <p className={styles.periodTitle}>{tituloPeriodoAgenda(vista, cursor)}</p>

        <div className={styles.navRow}>
          <div className={styles.navPager}>
            <Button
              type="button"
              variant="secondary"
              className={styles.navBtn}
              aria-label="Período anterior"
              onClick={() => setCursor(deslocarCursorPeriodo(vista, cursor, -1))}
            >
              <span className={styles.navBtnIcon} aria-hidden>
                ←
              </span>
              <span className={styles.navBtnText}>Anterior</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              className={styles.navBtn}
              aria-label="Próximo período"
              onClick={() => setCursor(deslocarCursorPeriodo(vista, cursor, 1))}
            >
              <span className={styles.navBtnText}>Próximo</span>
              <span className={styles.navBtnIcon} aria-hidden>
                →
              </span>
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            className={styles.navToday}
            onClick={() => setCursor(new Date())}
          >
            Hoje
          </Button>
        </div>

        {vista === 'dia' ? (
          <input
            className={styles.date}
            type="date"
            value={localDateInputValue(cursor)}
            onChange={(e) => {
              const [y, m, d] = e.target.value.split('-').map(Number);
              setCursor(new Date(y, m - 1, d));
            }}
            aria-label="Data"
          />
        ) : null}
      </div>
    </>
  );
}
