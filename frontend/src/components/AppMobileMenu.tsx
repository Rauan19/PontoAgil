import { NavLink } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/Button';
import styles from './AppMobileMenu.module.css';

const links = [
  { to: '/app', label: 'Início', icon: HomeIcon },
  { to: '/app/agenda', label: 'Agenda', icon: CalendarIcon },
  { to: '/app/agendamentos', label: 'Agendamentos', icon: ListIcon },
  { to: '/app/faturamento', label: 'Faturamento', icon: WalletIcon },
  { to: '/app/relatorios', label: 'Relatórios', icon: ReportIcon },
  { to: '/app/servicos', label: 'Serviços', icon: ScissorsIcon },
  { to: '/app/clientes', label: 'Clientes', icon: UsersIcon },
  { to: '/app/equipe', label: 'Equipe', icon: TeamIcon },
  { to: '/app/disponibilidade', label: 'Disponibilidade', icon: ClockIcon },
  { to: '/app/conexao-whatsapp', label: 'WhatsApp', icon: WhatsAppIcon },
  { to: '/app/planos', label: 'Planos', icon: PlanIcon },
  { to: '/app/conta', label: 'Conta', icon: UserIcon },
];

type Props = {
  open: boolean;
  onClose: () => void;
  onLogout: () => void;
};

export function AppMobileMenu({ open, onClose, onLogout }: Props) {
  if (!open) return null;

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className={styles.backdrop} onClick={onClose} aria-label="Fechar menu" />

      <aside className={styles.sheet}>
        <div className={styles.head}>
          <div className={styles.headLeft}>
            <BrandMark size={28} className={styles.logo} />
            <strong className={styles.title}>Menu</strong>
          </div>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar">
            ✕
          </button>
        </div>

        <nav className={styles.nav} aria-label="Navegação">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/app'}
              className={({ isActive }) => `${styles.link} ${isActive ? styles.linkActive : ''}`}
              onClick={onClose}
            >
              <span className={styles.linkIcon} aria-hidden>
                <Icon />
              </span>
              <span className={styles.linkLabel}>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.footer}>
          <Button type="button" variant="danger" fullWidth className={styles.logoutBtn} onClick={onLogout}>
            Sair
          </Button>
        </div>
      </aside>
    </div>
  );
}

const ICON = 20;

function HomeIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M3 10.5L12 4l9 6.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M7 3v3M17 3v3M4 9h16M6 5h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 19V5M8 19V10M12 19V8M16 19v-7M20 19V4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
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

function ListIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlanIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 4h10a2 2 0 012 2v14l-7-3-7 3V6a2 2 0 012-2z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M9 9h6M9 13h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M20 21a8 8 0 10-16 0M12 11a4 4 0 100-8 4 4 0 000 8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TeamIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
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
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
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

function ClockIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 22a10 10 0 100-20 10 10 0 000 20z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M12 6v6l4 2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg width={ICON} height={ICON} viewBox="0 0 24 24" fill="none">
      <path
        d="M20.5 11.5a8.5 8.5 0 01-12.9 7.3L4 20l1.3-3.6A8.5 8.5 0 1120.5 11.5z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9.4 9.2c.2-.5.4-.6.7-.6h.6c.2 0 .4.1.5.3l.8 1.7c.1.2.1.4 0 .6l-.3.5c-.1.2-.1.4 0 .6.6 1 1.5 1.8 2.5 2.4.2.1.4.1.6 0l.5-.3c.2-.1.4-.1.6 0l1.6.8c.2.1.3.3.3.5v.6c0 .3-.1.5-.4.7-.6.4-1.5.5-2.8 0-1.5-.6-3-1.8-4.3-3.1-1.3-1.3-2.5-2.8-3.1-4.3-.5-1.3-.4-2.2 0-2.8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

