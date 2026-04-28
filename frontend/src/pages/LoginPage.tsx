import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { BarbeariaSlugField } from '@/components/BarbeariaSlugField';
import { Field } from '@/components/Field';
import { LoadingState } from '@/components/LoadingState';
import { BrandMark } from '@/components/BrandMark';
import { slugFromBookingLink } from '@/lib/input-format';
import { APP_DISPLAY_NAME } from '@/lib/support';
import type { Role } from '@/types';
import styles from './LoginPage.module.css';

type Modo = 'profissional' | 'cliente';

type JwtPayload = { role?: Role };

function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

function sanitizeClienteRedirect(raw: string | null): string {
  const fallback = '/cliente/agendamentos';
  if (!raw) return fallback;
  const v = raw.trim();
  if (!v.startsWith('/')) return fallback;
  if (!v.startsWith('/cliente')) return fallback;
  if (v.startsWith('//')) return fallback;
  return v;
}

function UnderlineField({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
  disabled,
  placeholder,
  icon,
  trailing,
}: {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  disabled?: boolean;
  placeholder?: string;
  icon: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.inputRow}>
        <span className={styles.inputIcon}>{icon}</span>
        <input
          id={id}
          name={id}
          className={styles.input}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          disabled={disabled}
          placeholder={placeholder}
        />
        {trailing}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const redirectCliente = useMemo(
    () => sanitizeClienteRedirect(params.get('redirect')),
    [params],
  );

  const initialEmail = useMemo(() => (params.get('email') ?? '').trim(), [params]);

  const initialTenantSlug = useMemo(() => {
    const raw = (params.get('tenant') ?? params.get('slug') ?? params.get('barbearia') ?? '').trim();
    if (!raw) return '';
    return slugFromBookingLink(raw) || raw;
  }, [params]);

  const initialModo = useMemo<Modo>(() => {
    const m = (params.get('modo') ?? '').toLowerCase();
    if (m === 'cliente') return 'cliente';
    if (m === 'profissional') return 'profissional';
    return initialEmail ? 'cliente' : 'profissional';
  }, [params, initialEmail]);

  const [modo, setModo] = useState<Modo>(initialModo);
  const [email, setEmail] = useState(initialEmail);
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [slugCliente, setSlugCliente] = useState('');
  const [tenantSlugLogin, setTenantSlugLogin] = useState(initialTenantSlug);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTenantSlugLogin(initialTenantSlug);
  }, [initialTenantSlug]);

  if (token) {
    const role = decodeJwtPayload(token)?.role;
    if (role === 'CLIENTE') return <Navigate to={redirectCliente} replace />;
    return <Navigate to="/app/agenda" replace />;
  }

  async function onSubmitProfissional(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({
        email: email.trim(),
        senha,
        tenantSlug: tenantSlugLogin.trim() || undefined,
      });
      navigate('/app/agenda', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  async function onSubmitCliente(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({
        email: email.trim(),
        senha,
        tenantSlug: tenantSlugLogin.trim() || undefined,
      });
      const access = localStorage.getItem('barberagil_token');
      const role = access ? decodeJwtPayload(access)?.role : null;
      if (role === 'CLIENTE') navigate(redirectCliente, { replace: true });
      else navigate('/app/agenda', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha no login');
    } finally {
      setLoading(false);
    }
  }

  function onIrAgendar(e: FormEvent) {
    e.preventDefault();
    setError('');
    const s = slugFromBookingLink(slugCliente);
    if (!s) {
      setError('Informe o link ou o slug da barbearia.');
      return;
    }
    navigate(`/agendar/${encodeURIComponent(s)}`, { replace: false });
  }

  const camposLogin = (
    <>
      <UnderlineField
        id="login-email"
        label="E-mail"
        type="email"
        value={email}
        onChange={setEmail}
        autoComplete="email"
        disabled={loading}
        placeholder="nome@email.com"
        icon={<IconMail />}
      />
      <UnderlineField
        id="login-senha"
        label="Senha"
        type={mostrarSenha ? 'text' : 'password'}
        value={senha}
        onChange={setSenha}
        autoComplete="current-password"
        disabled={loading}
        placeholder="••••••••"
        icon={<IconLock />}
        trailing={
          <button
            type="button"
            className={styles.eyeBtn}
            onClick={() => setMostrarSenha((v) => !v)}
            disabled={loading}
            aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
          >
            {mostrarSenha ? <IconEyeOff /> : <IconEye />}
          </button>
        }
      />
    </>
  );

  return (
    <div className={styles.desktopShell}>
      <div className={styles.root}>
        <header className={styles.hero}>
          <div className={styles.heroPattern} aria-hidden />
          <div className={styles.heroContent}>
            <div className={styles.heroStack}>
              <h1 className={styles.heroWelcome}>Bem-vindo</h1>
              <span className={styles.heroRule} aria-hidden />
              <div className={styles.heroBrand}>
                <BrandMark size={40} className={styles.heroBrandLogo} />
                <span className={styles.heroBrandName}>{APP_DISPLAY_NAME}</span>
              </div>
            </div>
          </div>
          <svg
            className={styles.wave}
            viewBox="0 0 1200 48"
            preserveAspectRatio="none"
            aria-hidden
            focusable="false"
          >
            <path
              fill="currentColor"
              d="M0,24 C200,4 400,44 600,24 C800,4 1000,40 1200,22 L1200,48 L0,48 Z"
            />
          </svg>
        </header>

        <main className={styles.main}>
          <div className={styles.mainInner}>
            <div className={styles.tabs} role="tablist" aria-label="Tipo de acesso">
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'profissional'}
                className={`${styles.tab} ${modo === 'profissional' ? styles.tab_on : ''}`}
                onClick={() => {
                  setModo('profissional');
                  setError('');
                }}
              >
                Profissional
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'cliente'}
                className={`${styles.tab} ${modo === 'cliente' ? styles.tab_on : ''}`}
                onClick={() => {
                  setModo('cliente');
                  setError('');
                }}
              >
                Cliente
              </button>
            </div>

            {error ? (
              <p className={styles.banner} role="alert">
                {error}
              </p>
            ) : null}
            {loading ? (
              <div className={styles.loadRow}>
                <LoadingState compact label="Entrando…" />
              </div>
            ) : null}

            {modo === 'profissional' ? (
              <>
                <form onSubmit={onSubmitProfissional} className={styles.form} noValidate>
                  {camposLogin}
                  <div className={styles.slugBlock}>
                    <BarbeariaSlugField
                      id="tenantSlugProf"
                      label="Barbearia"
                      value={tenantSlugLogin}
                      onChange={setTenantSlugLogin}
                      disabled={loading}
                    />
                  </div>
                  <button type="submit" className={styles.submitBtn} disabled={loading}>
                    {loading ? 'Entrando…' : 'Entrar'}
                  </button>
                </form>
              </>
            ) : (
              <>
                <form onSubmit={onSubmitCliente} className={styles.form} noValidate>
                  {camposLogin}
                  <div className={styles.slugBlock}>
                    <BarbeariaSlugField
                      id="tenantSlugCliente"
                      label="Barbearia"
                      value={tenantSlugLogin}
                      onChange={setTenantSlugLogin}
                      disabled={loading}
                    />
                  </div>
                  <button type="submit" className={styles.submitBtn} disabled={loading}>
                    {loading ? 'Entrando…' : 'Entrar'}
                  </button>
                </form>

                <div className={styles.divider} role="separator" aria-label="Ou" />

                <form onSubmit={onIrAgendar} className={styles.form}>
                  <Field
                    label="Agendar"
                    name="slugCliente"
                    value={slugCliente}
                    onChange={(e) => setSlugCliente(e.target.value)}
                    autoComplete="off"
                    placeholder="Link ou slug"
                  />
                  <button
                    type="submit"
                    className={styles.submitOutline}
                    disabled={!slugFromBookingLink(slugCliente)}
                  >
                    Continuar
                  </button>
                </form>
              </>
            )}

            <p className={styles.switch}>
              {modo === 'profissional' ? (
                <>
                  <Link to="/app/registro">Criar barbearia</Link>
                  <span className={styles.switchSep} aria-hidden>
                    {' '}
                    ·{' '}
                  </span>
                </>
              ) : null}
              <Link to="/">Início</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

function IconMail() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7l8 5 8-5M4 7v10h16V7H4z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconLock() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
      <path
        d="M8 11V8a4 4 0 018 0v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconEye() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function IconEyeOff() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 3l18 18M10.6 10.6a3 3 0 004.8 4.8M9.9 5.1A10.4 10.4 0 0112 5c6 0 10 7 10 7a19.3 19.3 0 01-4.1 5.1M6.1 6.1C4.2 7.8 2.5 10 2 12s4 7 10 7a10 10 0 005.3-1.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
