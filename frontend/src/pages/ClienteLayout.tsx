import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getClientePortalMe } from '@/api/cliente-portal';
import { BarbeariaSlugField } from '@/components/BarbeariaSlugField';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/Button';
import { LoadingState } from '@/components/LoadingState';
import { slugFromBookingLink } from '@/lib/input-format';
import { SupportWhatsAppLink } from '@/components/SupportWhatsAppLink';
import styles from './ClienteLayout.module.css';

const LAST_SLUG_KEY = 'barberagil_cliente_last_tenant_slug';

export function ClienteLayout() {
  const { logout, role, token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [tenantSlug, setTenantSlug] = useState<string | null>(null);
  const [slugLoading, setSlugLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [agendarOpen, setAgendarOpen] = useState(false);
  const [agendarSlugRaw, setAgendarSlugRaw] = useState('');

  useEffect(() => {
    if (!token || role !== 'CLIENTE') {
      setTenantSlug(null);
      return;
    }
    let cancelled = false;
    setSlugLoading(true);
    void (async () => {
      try {
        const me = await getClientePortalMe(token);
        if (!cancelled) setTenantSlug(me.tenantSlug?.trim() || '');
      } catch {
        if (!cancelled) setTenantSlug('');
      } finally {
        if (!cancelled) setSlugLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, role]);

  useEffect(() => {
    // Preenche com último escolhido (preferência do cliente)
    if (typeof window === 'undefined') return;
    const last = localStorage.getItem(LAST_SLUG_KEY);
    if (last && !agendarSlugRaw) setAgendarSlugRaw(last);
  }, [agendarSlugRaw]);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  useEffect(() => {
    if (!agendarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAgendarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [agendarOpen]);

  function doLogout() {
    setMenuOpen(false);
    logout();
    navigate('/login', { replace: true });
  }

  const suggestedSlug = useMemo(() => {
    const t = (tenantSlug ?? '').trim();
    if (t) return t;
    return '';
  }, [tenantSlug]);

  function closeMenu() {
    setMenuOpen(false);
  }

  function openAgendar() {
    closeMenu();
    setAgendarSlugRaw((cur) => cur || suggestedSlug);
    setAgendarOpen(true);
  }

  function confirmAgendar() {
    const picked = slugFromBookingLink(agendarSlugRaw) || agendarSlugRaw.trim();
    if (!picked) return;
    if (typeof window !== 'undefined') localStorage.setItem(LAST_SLUG_KEY, picked);
    setAgendarOpen(false);
    navigate(`/c/${encodeURIComponent(picked)}`);
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <button
            type="button"
            className={styles.menuBtn}
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menu"
            aria-expanded={menuOpen}
          >
            <span className={styles.menuIcon} aria-hidden>
              <span className={styles.menuBar} />
              <span className={styles.menuBar} />
              <span className={styles.menuBar} />
            </span>
          </button>
          <div className={styles.lead}>
            <div className={styles.title}>Minha conta</div>
            <div className={styles.subtitle}>
              {role === 'CLIENTE' ? 'Agendamentos e dados' : 'Área do cliente'}
            </div>
          </div>
          <BrandMark size={48} className={styles.logo} />
          <div className={styles.headerActions}>
            <SupportWhatsAppLink compact />
            <Button variant="ghost" className={styles.action} onClick={doLogout}>
              Sair
            </Button>
          </div>
        </div>
      </header>

      {menuOpen ? (
        <button
          type="button"
          className={styles.drawerBackdrop}
          onClick={closeMenu}
          aria-label="Fechar menu"
        />
      ) : null}

      {agendarOpen ? (
        <button
          type="button"
          className={styles.drawerBackdrop}
          onClick={() => setAgendarOpen(false)}
          aria-label="Fechar seleção de barbearia"
        />
      ) : null}

      <div className={styles.body}>
        <aside className={`${styles.aside} ${menuOpen ? styles.aside_open : ''}`} id="cliente-menu-drawer">
          <nav className={styles.nav} aria-label="Menu da área do cliente">
            <NavLink
              to="/cliente/agendamentos"
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLink_active : ''}`}
              onClick={closeMenu}
            >
              Agendamentos
            </NavLink>
            <NavLink
              to="/cliente/conta"
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.navLink_active : ''}`}
              onClick={closeMenu}
            >
              Conta
            </NavLink>
            {slugLoading ? (
              <LoadingState compact label="Carregando link da barbearia…" />
            ) : null}
            <Button
              type="button"
              className={styles.navCta}
              disabled={role !== 'CLIENTE'}
              onClick={openAgendar}
            >
              Agendar
            </Button>
          </nav>
        </aside>
        <main className={styles.outlet}>
          <Outlet />
        </main>
      </div>

      {agendarOpen ? (
        <div className={styles.pickModal} role="dialog" aria-modal="true" aria-labelledby="pick-tenant-h">
          <div className={styles.pickCard}>
            <div className={styles.pickHead}>
              <div>
                <div id="pick-tenant-h" className={styles.pickTitle}>
                  Escolha a barbearia
                </div>
                <div className={styles.pickSubtitle}>Cole o link ou pesquise pelo slug/nome.</div>
              </div>
              <Button variant="ghost" onClick={() => setAgendarOpen(false)}>
                Fechar
              </Button>
            </div>

            <BarbeariaSlugField
              id="cliente-pick-barbearia"
              label="Barbearia"
              value={agendarSlugRaw}
              onChange={setAgendarSlugRaw}
              disabled={false}
            />

            <div className={styles.pickActions}>
              <Button variant="secondary" onClick={() => setAgendarOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={confirmAgendar} disabled={!agendarSlugRaw.trim()}>
                Continuar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
