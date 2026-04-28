import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { patchTenant, tenantMe } from '@/api/tenant';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { LoadingState } from '@/components/LoadingState';
import { SupportWhatsAppLink } from '@/components/SupportWhatsAppLink';
import { isPublicTenantSlug, normalizeSlug } from '@/lib/input-format';
import type { TenantMe } from '@/types';
import styles from './ContaPage.module.css';

const SLUG_CHANGES_LIMIT = 2;

function slugAlteracoesRestantesNoMes(t: TenantMe): number {
  const now = new Date();
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const month = t.slugChangesMonth ?? null;
  const count = t.slugChangesCount ?? 0;
  if (month !== key) return SLUG_CHANGES_LIMIT;
  return Math.max(0, SLUG_CHANGES_LIMIT - count);
}

const carregaTenantNoPainel = (r: string | null): r is 'OWNER' | 'BARBEIRO' =>
  r === 'OWNER' || r === 'BARBEIRO';

export function ContaPage() {
  const { token, role } = useAuth();
  const [tenant, setTenant] = useState<TenantMe | null>(null);
  const [slugInput, setSlugInput] = useState('');
  const [error, setError] = useState('');
  const [slugFieldError, setSlugFieldError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(carregaTenantNoPainel(role));
  const [savingSlug, setSavingSlug] = useState(false);

  useEffect(() => {
    if (!token || !carregaTenantNoPainel(role)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const t = await tenantMe(token);
        if (!cancelled) {
          setTenant(t);
          if (role === 'OWNER') setSlugInput(t.slug);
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
  }, [token, role]);

  const nome = tenant?.nome ?? '';
  const slug = tenant?.slug ?? '';

  const slugRestantes = tenant ? slugAlteracoesRestantesNoMes(tenant) : 0;

  const slugNormalizado = useMemo(() => normalizeSlug(slugInput), [slugInput]);
  const slugValidoParaSalvar =
    slugNormalizado.length >= 2 && isPublicTenantSlug(slugNormalizado);
  const slugIgualAoAtual = slugNormalizado === slug;
  const podeSalvarSlug =
    Boolean(token) &&
    slugRestantes > 0 &&
    slugValidoParaSalvar &&
    !slugIgualAoAtual &&
    !savingSlug;

  const publicUrl =
    typeof window !== 'undefined' && slug
      ? `${window.location.origin}/agendar/${encodeURIComponent(slug)}`
      : '';

  async function salvarSlug() {
    if (!token || !tenant) return;
    setSlugFieldError('');
    setError('');
    const next = normalizeSlug(slugInput);
    if (next.length < 2) {
      setSlugFieldError('Use ao menos 2 caracteres.');
      return;
    }
    if (!isPublicTenantSlug(next)) {
      setSlugFieldError('Slug inválido ou reservado (app, login, agendar…).');
      return;
    }
    if (next === tenant.slug) return;
    if (slugRestantes <= 0) {
      setSlugFieldError(`Limite de ${SLUG_CHANGES_LIMIT} alterações por mês atingido.`);
      return;
    }
    setSavingSlug(true);
    try {
      const updated = await patchTenant(token, { slug: next });
      setTenant(updated);
      setSlugInput(updated.slug);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar o slug');
    } finally {
      setSavingSlug(false);
    }
  }

  async function copyLink() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (role === 'BARBEIRO') {
    return (
      <div>
        <div className={styles.pageHead}>
          <h2 className={styles.pageTitle}>Conta</h2>
          <SupportWhatsAppLink variant="onSurface" compact />
        </div>
        {error ? <p className={styles.err}>{error}</p> : null}
        <Card>
          <h3>Link da barbearia</h3>
          <p className="body-md">
            Compartilhe com clientes para agendarem online. É o mesmo endereço público da loja —
            quem altera o nome curto da URL (slug) é o dono em Conta.
          </p>
          {loading ? (
            <LoadingState block compact label="Carregando…" />
          ) : (
            <>
              <p className="body-md">
                <strong>{nome || '—'}</strong>
              </p>
              <p className="caption">Slug: {slug || '—'}</p>
              <div className={styles.box}>
                <span className={styles.url}>{publicUrl || '—'}</span>
              </div>
              <Button onClick={() => void copyLink()} disabled={!publicUrl}>
                {copied ? 'Copiado!' : 'Copiar link de agendamento'}
              </Button>
              <p className="caption" style={{ marginTop: 12 }}>
                O cliente abre o link no navegador e agenda sem precisar do painel da equipe.
              </p>
            </>
          )}
        </Card>
        <Card style={{ marginTop: 16 }}>
          <h3>Equipe</h3>
          <p className="body-md">
            Você pode cadastrar outros barbeiros com login próprio — cada um vê só a própria agenda
            e configura a disponibilidade. O dono da barbearia continua com acesso total.
          </p>
          <p className="body-md">
            <Link to="/app/equipe">Abrir gestão da equipe</Link>
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <div className={styles.pageHead}>
        <h2 className={styles.pageTitle}>Conta</h2>
        <SupportWhatsAppLink variant="onSurface" compact />
      </div>
      {error ? <p className={styles.err}>{error}</p> : null}
      <Card>
        {loading ? (
          <LoadingState block compact label="Carregando dados da barbearia…" />
        ) : (
          <>
            <h3>Barbearia</h3>
            <p className="body-md">
              <strong>{nome || '—'}</strong>
            </p>
            <p className="caption">Slug público atual: {slug || '—'}</p>
            <div className={styles.box}>
              <span className={styles.url}>{publicUrl || '—'}</span>
            </div>
            <Button onClick={() => void copyLink()} disabled={!publicUrl}>
              {copied ? 'Copiado!' : 'Copiar link de agendamento'}
            </Button>
            <p className="caption" style={{ marginTop: 12 }}>
              O cliente cola o link na barra do navegador e já entra no agendamento (sem login). Também
              funcionam o link curto (só o slug na raiz) e o formato antigo com /c/ no caminho.
            </p>
            <hr className={styles.divider} />
            <h4 className={styles.sub}>Alterar slug da URL</h4>
            <p className="caption">
              Você pode alterar o slug no máximo {SLUG_CHANGES_LIMIT} vezes por mês civil. Restantes
              neste mês: <strong>{slugRestantes}</strong>.
            </p>
            <Field
              label="Novo slug"
              name="slug"
              inputFormat="slug"
              value={slugInput}
              onChange={(e) => setSlugInput(e.target.value)}
              placeholder="ex.: minha-barbearia"
              disabled={savingSlug || slugRestantes <= 0}
              hint="Só letras minúsculas, números e hífen. O link público muda na hora; avise os clientes."
              error={slugFieldError}
            />
            <Button
              onClick={() => void salvarSlug()}
              disabled={!podeSalvarSlug}
              style={{ marginTop: 8 }}
            >
              {savingSlug ? 'Salvando…' : 'Salvar novo slug'}
            </Button>
          </>
        )}
      </Card>

      <Card style={{ marginTop: 16 }}>
        <h3>Visão da equipe</h3>
        <p className="body-md">
          Acompanhe agendamentos de todos os profissionais e o faturamento da loja por dia, semana,
          mês ou ano. No painel, cada barbeiro vê só a própria agenda e o próprio faturamento.
        </p>
        <p className="body-md">
          <Link to="/app/agendamentos">Agendamentos</Link>
          {' · '}
          <Link to="/app/faturamento">Faturamento</Link>
          {' · '}
          <Link to="/app/equipe">Equipe</Link>
        </p>
      </Card>
    </div>
  );
}
