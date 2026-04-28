import styles from './LoadingState.module.css';

type Props = {
  /** Texto exibido abaixo do indicador */
  label?: string;
  /** Menos padding (cards / modais) */
  compact?: boolean;
  /** Altura mínima para áreas de troca de conteúdo */
  block?: boolean;
  className?: string;
};

export function LoadingState({
  label = 'Carregando…',
  compact,
  block,
  className = '',
}: Props) {
  return (
    <div
      className={[styles.root, compact ? styles.compact : '', block ? styles.block : '', className]
        .filter(Boolean)
        .join(' ')}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className={styles.spinner} aria-hidden />
      <span className={styles.label}>{label}</span>
    </div>
  );
}
