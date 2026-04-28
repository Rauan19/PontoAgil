import { NavLink } from 'react-router-dom';
import { BrandMark } from '@/components/BrandMark';
import { APP_DISPLAY_NAME } from '@/lib/support';
import styles from './AppSidebar.module.css';

const links = [
  { to: '/app', label: 'Início' },
  { to: '/app/agenda', label: 'Agenda' },
  { to: '/app/agendamentos', label: 'Agendamentos' },
  { to: '/app/faturamento', label: 'Faturamento' },
  { to: '/app/relatorios', label: 'Relatórios' },
  { to: '/app/servicos', label: 'Serviços' },
  { to: '/app/clientes', label: 'Clientes' },
  { to: '/app/equipe', label: 'Equipe' },
  { to: '/app/disponibilidade', label: 'Disponibilidade' },
  { to: '/app/conexao-whatsapp', label: 'WhatsApp' },
  { to: '/app/planos', label: 'Planos' },
  { to: '/app/conta', label: 'Conta' },
];

export function AppSidebar() {
  return (
    <aside className={styles.aside} aria-label="Navegação">
      <div className={styles.brand}>
        <BrandMark size={30} />
        <span>{APP_DISPLAY_NAME}</span>
      </div>
      <nav className={styles.nav}>
        {links.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/app'}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.link_active : ''}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
