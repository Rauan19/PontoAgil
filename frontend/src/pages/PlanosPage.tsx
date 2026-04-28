import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { tenantMe } from '@/api/tenant';
import type { TenantMe } from '@/types';
import { LoadingState } from '@/components/LoadingState';
import { SupportWhatsAppLink } from '@/components/SupportWhatsAppLink';
import { PLANOS, normalizarPlano } from '@/lib/planos';
import { TRIAL_DIAS, tenantTrialDiasRestantes, tenantTrialExpirado } from '@/lib/trial';
import styles from './PlanosPage.module.css';

const carregaTenantNoPainel = (r: string | null): r is 'OWNER' | 'BARBEIRO' =>
  r === 'OWNER' || r === 'BARBEIRO';

export function PlanosPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { token, role } = useAuth();
  const owner = role === 'OWNER';
  const [tenant, setTenant] = useState<TenantMe | null>(null);
  const [loading, setLoading] = useState(carregaTenantNoPainel(role));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !carregaTenantNoPainel(role)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    void (async () => {
      try {
        const t = await tenantMe(token);
        if (!cancelled) setTenant(t);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Erro ao carregar');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, role]);

  useEffect(() => {
    if (location.hash !== '#plano-pro') return;
    const el = document.getElementById('plano-pro');
    if (!el) return;
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    return () => window.clearTimeout(t);
  }, [location.hash, location.pathname, loading, tenant]);

  const atual = tenant ? normalizarPlano(tenant.plano) : 'FREE';

  return (
    <div>
      <div className={styles.top}>
        <h1 className={styles.title}>Planos</h1>
      </div>

      {error ? (
        <p className={styles.err} role="alert">
          {error}
        </p>
      ) : null}

      {!carregaTenantNoPainel(role) ? (
        <p className="body-md">Disponível para contas da equipe (dono ou barbeiro).</p>
      ) : loading ? (
        <LoadingState label="Carregando plano…" />
      ) : (
        <>
          <section className={styles.meuPlano} aria-labelledby="meu-plano-titulo">
            <div className={styles.meuPlanoHeader}>
              <h2 id="meu-plano-titulo" className={styles.meuPlanoTitulo}>
                Meu plano
              </h2>
              <span className={`${styles.badge} ${atual === 'PRO' ? styles.badge_pro : styles.badge_free}`}>
                {atual === 'PRO' ? 'Profissional (PRO)' : 'Essencial (FREE)'}
              </span>
            </div>
            <p className={styles.lojaNome}>{tenant?.nome ?? '—'}</p>
            <p className={styles.lojaMeta}>
              Slug público: <strong>{tenant?.slug ?? '—'}</strong>
              {!owner ? (
                <>
                  {' '}
                  · Apenas o dono pode alterar o plano da barbearia.
                </>
              ) : null}
            </p>
            {tenant?.trialEndsAt && atual === 'FREE' ? (
              <p className={styles.lojaMeta}>
                {tenantTrialExpirado(atual, tenant.trialEndsAt) ? (
                  <>
                    <strong>Teste de {TRIAL_DIAS} dias encerrado</strong> em{' '}
                    {new Date(tenant.trialEndsAt).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    . Assine o plano Pro pelo painel para voltar a usar o painel.
                  </>
                ) : (
                  <>
                    <strong>Teste ativo:</strong> restam{' '}
                    <strong>
                      {tenantTrialDiasRestantes(tenant.trialEndsAt) ?? 0}{' '}
                      {(tenantTrialDiasRestantes(tenant.trialEndsAt) ?? 0) === 1 ? 'dia' : 'dias'}
                    </strong>{' '}
                    (até{' '}
                    {new Date(tenant.trialEndsAt).toLocaleString('pt-BR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    ). Durante o teste o painel funciona como PRO: recursos e limites idênticos.
                  </>
                )}
              </p>
            ) : null}
            {owner && atual === 'PRO' ? (
              <p className="body-md" style={{ marginTop: 'var(--space-md)', fontSize: 13, color: 'var(--color-text-2)' }}>
                Você já está no plano Profissional. Dúvidas sobre faturamento ou renovação?{' '}
                <SupportWhatsAppLink variant="onSurface" />
              </p>
            ) : null}
          </section>

          <h2 className={styles.secTitle}>Planos disponíveis</h2>
          <div className={styles.grid}>
            {(['FREE', 'PRO'] as const).map((id) => {
              const p = PLANOS[id];
              const isAtual = atual === id;
              const variant = id === 'PRO' ? styles.planoArticle_pro : styles.planoArticle_trial;
              return (
                <article
                  key={id}
                  id={id === 'PRO' ? 'plano-pro' : undefined}
                  className={`${styles.planoArticle} ${variant} ${isAtual ? styles.planoArticle_atual : ''}`}
                >
                  {isAtual ? <span className={styles.ribbon}>Seu plano</span> : null}
                  {p.selo ? <span className={styles.selo}>{p.selo}</span> : null}
                  <p className={styles.planoCodigo}>{id}</p>
                  <h3 className={styles.planoNome}>{p.nome}</h3>
                  <p className={styles.planoPreco}>{p.precoLabel}</p>
                  {p.precoDetalhe ? <p className={styles.planoPrecoDetalhe}>{p.precoDetalhe}</p> : null}
                  {p.tagline ? <p className={styles.planoTagline}>{p.tagline}</p> : null}
                  <ul className={styles.list}>
                    {p.destaques.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                  {id === 'PRO' && !isAtual ? (
                    <div className={styles.planoProFooter}>
                      {!owner ? (
                        <p className={styles.planoProHint}>
                          Só o dono da barbearia conclui o pagamento; o botão fica disponível para ele na conta de
                          proprietário.
                        </p>
                      ) : null}
                      <button
                        type="button"
                        className={styles.ctaPagamentoPro}
                        disabled={!owner}
                        title={!owner ? 'Apenas o dono pode assinar o plano Pro.' : undefined}
                        onClick={() => owner && navigate('/app/planos/pagamento-pro')}
                      >
                        Assinar plano Pro
                      </button>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          <p className={styles.nota}>
            No cadastro, o plano Essencial abre <strong>{TRIAL_DIAS} dias de trial premium</strong>: mesma experiência do
            PRO (telas, relatórios, equipe ilimitada, WhatsApp, etc.). Após esse período, a continuidade exige assinatura do
            plano Profissional pelo fluxo de pagamento no painel. Barbearias antigas sem data de fim de trial no cadastro
            seguem sem bloqueio automático até migrarem.
          </p>
        </>
      )}
    </div>
  );
}
