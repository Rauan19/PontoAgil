import type { HTMLAttributes, ReactNode } from 'react';
import styles from './Card.module.css';

type Props = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  elevated?: boolean;
  /** Padding e raio menores (ex.: agendamento público). */
  compact?: boolean;
};

export function Card({ children, elevated, compact, className = '', ...rest }: Props) {
  const cls = [
    styles.card,
    elevated ? styles.card_elevated : '',
    compact ? styles.card_compact : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <div className={cls} {...rest}>
      {children}
    </div>
  );
}
