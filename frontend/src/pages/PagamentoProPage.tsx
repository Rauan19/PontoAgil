import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { tenantMe } from '@/api/tenant';
import { Button } from '@/components/Button';
import { LoadingState } from '@/components/LoadingState';
import { SupportWhatsAppLink } from '@/components/SupportWhatsAppLink';
import { PLANOS, normalizarPlano } from '@/lib/planos';
import type { TenantMe } from '@/types';
import styles from './PagamentoProPage.module.css';

const carregaTenantNoPainel = (r: string | null): r is 'OWNER' | 'BARBEIRO' =>
  r === 'OWNER' || r === 'BARBEIRO';

export function PagamentoProPage() {
  const { token, role } = useAuth();
  const navigate = useNavigate();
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
        if (cancelled) return;
        setTenant(t);
        if (normalizarPlano(t.plano) === 'PRO') {
          navigate('/app/planos', { replace: true });
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Erro ao carregar');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token, role, navigate]);

  const preco = PLANOS.PRO.precoLabel;

  if (!carregaTenantNoPainel(role)) {
    return (
      <div className={styles.wrap}>
        <p className={styles.lead}>Disponível para contas da equipe (dono ou barbeiro).</p>
        <Button type="button" variant="secondary" onClick={() => navigate('/app/planos')}>
          Voltar aos planos
        </Button>
      </div>
    );
  }

  if (loading) {
    return <LoadingState label="Carregando…" />;
  }

  if (error) {
    return (
      <div className={styles.wrap}>
        <p className={styles.err} role="alert">
          {error}
        </p>
        <Button type="button" variant="secondary" onClick={() => navigate('/app/planos')}>
          Voltar aos planos
        </Button>
      </div>
    );
  }

  if (!owner) {
    return (
      <div className={styles.wrap}>
        <Link to="/app/planos" className={styles.back}>
          ← Planos
        </Link>
        <h1 className={styles.title}>Assinatura Profissional</h1>
        <p className={styles.lead}>
          Somente o dono da barbearia pode concluir o pagamento e ativar o plano Pro. Peça para o responsável acessar esta
          tela logado como dono.
        </p>
        <Button type="button" variant="secondary" onClick={() => navigate('/app/planos')}>
          Voltar aos planos
        </Button>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <Link to="/app/planos" className={styles.back}>
        ← Planos
      </Link>
      <h1 className={styles.title}>Assinar plano Profissional</h1>
      <p className={styles.lead}>
        Referência: <strong>{preco}</strong>
        {tenant?.nome ? (
          <>
            {' '}
            — <strong>{tenant.nome}</strong>
          </>
        ) : null}
        . Aqui será integrado o gateway de pagamento (cartão, PIX, etc.); por enquanto esta etapa é só a estrutura da
        tela.
      </p>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Pagamento</h2>
        <p className={styles.cardBody}>
          Em breve você conclui a assinatura direto nesta página. O backend vai confirmar o pagamento e atualizar o plano
          da barbearia automaticamente.
        </p>
        <div className={styles.actions}>
          <SupportWhatsAppLink variant="onSurface" />
        </div>
      </div>
    </div>
  );
}
