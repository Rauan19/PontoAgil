import { supportWhatsAppHref } from '@/lib/support';
import styles from './SupportWhatsAppLink.module.css';

type Props = {
  /** Estilo compacto (header). */
  compact?: boolean;
  /** `onBrand`: fundo azul (cliente). `onSurface`: fundo claro (conta / painel). */
  variant?: 'onBrand' | 'onSurface';
  className?: string;
};

export function SupportWhatsAppLink({
  compact,
  variant = 'onBrand',
  className = '',
}: Props) {
  const href = supportWhatsAppHref();
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`${styles.root} ${variant === 'onSurface' ? styles.root_surface : ''} ${
        compact ? styles.root_compact : ''
      } ${className}`.trim()}
    >
      Suporte
    </a>
  );
}
