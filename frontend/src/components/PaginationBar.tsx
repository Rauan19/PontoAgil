import { Button } from '@/components/Button';
import { totalPaginas } from '@/lib/pagination';
import styles from './PaginationBar.module.css';

type Props = {
  pagina: number;
  total: number;
  limite: number;
  onPagina: (p: number) => void;
  disabled?: boolean;
};

export function PaginationBar({ pagina, total, limite, onPagina, disabled }: Props) {
  const pages = totalPaginas(total, limite);
  const ini = total === 0 ? 0 : (pagina - 1) * limite + 1;
  const fim = Math.min(pagina * limite, total);

  return (
    <div className={styles.bar} role="navigation" aria-label="Paginação">
      <span className={styles.meta}>
        {total === 0 ?
          'Nenhum registro'
        : `Mostrando ${ini}–${fim} de ${total} · página ${pagina} de ${pages}`}
      </span>
      <div className={styles.actions}>
        <Button
          type="button"
          variant="secondary"
          className={styles.pageBtn}
          disabled={disabled || pagina <= 1}
          onClick={() => onPagina(pagina - 1)}
        >
          Anterior
        </Button>
        <Button
          type="button"
          variant="secondary"
          className={styles.pageBtn}
          disabled={disabled || pagina >= pages}
          onClick={() => onPagina(pagina + 1)}
        >
          Próxima
        </Button>
      </div>
    </div>
  );
}
