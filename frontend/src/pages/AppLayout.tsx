import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { tenantMe } from '@/api/tenant';
import { AppSidebar } from '@/components/AppSidebar';
import { BottomNav } from '@/components/BottomNav';
import { AppMobileMenu } from '@/components/AppMobileMenu';
import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/Button';
import { LoadingState } from '@/components/LoadingState';
import { normalizarPlano } from '@/lib/planos';
import {
  TRIAL_DIAS,
  rotasLiberadasComTrialExpirado,
  tenantTrialDiasRestantes,
  tenantTrialExpirado,
} from '@/lib/trial';
import type { TenantMe } from '@/types';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [tenant, setTenant] = useState<TenantMe | null>(null);
  const [tenantLoading, setTenantLoading] = useState(() => Boolean(token));

  function doLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  useEffect(() => {
    if (!token) {
      setTenant(null);
      setTenantLoading(false);
      return;
    }
    let cancelled = false;
    setTenantLoading(true);
    void (async () => {
      try {
        const t = await tenantMe(token);
        if (!cancelled) setTenant(t);
      } catch {
        if (!cancelled) setTenant(null);
      } finally {
        if (!cancelled) setTenantLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const plano = tenant ? normalizarPlano(String(tenant.plano)) : 'FREE';
  const expirado = tenant ? tenantTrialExpirado(plano, tenant.trialEndsAt) : false;
  const diasTrial = tenant ? tenantTrialDiasRestantes(tenant.trialEndsAt) : null;
  const mostrarBannerTrial =
    Boolean(tenant?.trialEndsAt) && plano === 'FREE' && !expirado && diasTrial != null && diasTrial > 0;
  const bloqueioTrial = expirado && !rotasLiberadasComTrialExpirado(location.pathname);

  return (
    <div className={styles.shell}>
      <AppSidebar />
      <AppMobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} onLogout={doLogout} />
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.headerLead}>
            <button
              type="button"
              className={styles.menuBtn}
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
            >
              <span aria-hidden>☰</span>
            </button>
            <span className={styles.headerTitle}>PAINEL</span>
          </div>
          <BrandMark size={52} className={styles.headerLogo} />
          <Button
            variant="ghost"
            className={styles.headerAction}
            onClick={doLogout}
          >
            Sair
          </Button>
        </div>
      </header>
      <main className={`page page--app ${styles.main}`}>
        {mostrarBannerTrial && tenant?.trialEndsAt ? (
          <div className={styles.trialBanner} role="status">
            <strong>Teste premium {TRIAL_DIAS} dias:</strong> restam{' '}
            <strong>
              {diasTrial} {diasTrial === 1 ? 'dia' : 'dias'}
            </strong>{' '}
            (até{' '}
            {new Date(tenant.trialEndsAt).toLocaleString('pt-BR', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
            ) com <strong>acesso total igual ao PRO</strong>. Depois, ative o Profissional (PRO) com o suporte para continuar.
          </div>
        ) : null}
        <div className={styles.mainInner}>
          {bloqueioTrial ? (
            <div className={styles.trialShield} role="alertdialog" aria-modal="true" aria-labelledby="trial-shield-h">
              <div className={styles.trialShieldCard}>
                <h2 id="trial-shield-h" className={styles.trialShieldTitle}>
                  Teste encerrado
                </h2>
                <p className={styles.trialShieldText}>
                  Os {TRIAL_DIAS} dias de teste premium (acesso completo como PRO) desta barbearia terminaram. Acesse Planos
                  ou Conta e fale com o suporte para ativar o plano Profissional (PRO).
                </p>
                <div className={styles.trialShieldActions}>
                  <Button type="button" onClick={() => navigate('/app/planos')}>
                    Ver planos
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => navigate('/app/conta')}>
                    Conta
                  </Button>
                  <Button type="button" variant="ghost" onClick={doLogout}>
                    Sair
                  </Button>
                </div>
              </div>
            </div>
          ) : null}
          {token && tenantLoading ? (
            <LoadingState compact block label="Sincronizando dados da barbearia…" />
          ) : null}
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
