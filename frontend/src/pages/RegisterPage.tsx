import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { BrandMark } from '@/components/BrandMark';
import { LoadingState } from '@/components/LoadingState';
import { isPhoneComplete, normalizePersonName, phoneDigits } from '@/lib/input-format';
import { TRIAL_DIAS } from '@/lib/trial-constants';
import { APP_DISPLAY_NAME } from '@/lib/support';
import styles from './LoginPage.module.css';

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
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register, token } = useAuth();
  const navigate = useNavigate();
  const [nomeBarbearia, setNomeBarbearia] = useState('');
  const [nomeUsuario, setNomeUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [senha, setSenha] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (token) return <Navigate to="/app/agenda" replace />;

  const telefoneDigits = useMemo(() => phoneDigits(telefone), [telefone]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!isPhoneComplete(telefone)) {
      setError('Informe um telefone válido com DDD (10 ou 11 dígitos).');
      return;
    }
    setLoading(true);
    try {
      await register({
        nomeBarbearia: normalizePersonName(nomeBarbearia),
        nomeUsuario: normalizePersonName(nomeUsuario),
        email: email.trim().toLowerCase(),
        telefone: telefoneDigits,
        senha,
      });
      navigate('/app/conta', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível registrar');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.desktopShell}>
      <div className={styles.root}>
        <header className={styles.hero}>
          <div className={styles.heroPattern} aria-hidden />
          <div className={styles.heroContent}>
            <div className={styles.heroStack}>
              <h1 className={styles.heroWelcome}>Criar conta</h1>
              <span className={styles.heroRule} aria-hidden />
              <div className={styles.heroBrand}>
                <BrandMark size={40} className={styles.heroBrandLogo} />
                <span className={styles.heroBrandName}>{APP_DISPLAY_NAME}</span>
              </div>
            </div>
          </div>
          <svg className={styles.wave} viewBox="0 0 1200 48" preserveAspectRatio="none" aria-hidden focusable="false">
            <path fill="currentColor" d="M0,24 C200,4 400,44 600,24 C800,4 1000,40 1200,22 L1200,48 L0,48 Z" />
          </svg>
        </header>

        <main className={styles.main}>
          <div className={styles.mainInner}>
            {error ? (
              <p className={styles.banner} role="alert">
                {error}
              </p>
            ) : null}
            {loading ? (
              <div className={styles.loadRow}>
                <LoadingState compact label="Criando sua barbearia…" />
              </div>
            ) : null}

            <form onSubmit={onSubmit} className={styles.form} noValidate>
              <UnderlineField
                id="reg-nome-barbearia"
                label="Nome da barbearia"
                type="text"
                value={nomeBarbearia}
                onChange={setNomeBarbearia}
                autoComplete="organization"
                disabled={loading}
                placeholder="Ex.: Barbearia Central"
                icon={<IconStore />}
              />
              <UnderlineField
                id="reg-nome-usuario"
                label="Seu nome"
                type="text"
                value={nomeUsuario}
                onChange={setNomeUsuario}
                autoComplete="name"
                disabled={loading}
                placeholder="Ex.: João"
                icon={<IconUser />}
              />
              <UnderlineField
                id="reg-email"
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
                id="reg-telefone"
                label="Telefone"
                type="tel"
                value={telefone}
                onChange={setTelefone}
                autoComplete="tel"
                disabled={loading}
                placeholder="DDD + número"
                icon={<IconPhone />}
              />
              <UnderlineField
                id="reg-senha"
                label="Senha (mín. 6 caracteres)"
                type="password"
                value={senha}
                onChange={setSenha}
                autoComplete="new-password"
                disabled={loading}
                placeholder="••••••••"
                icon={<IconLock />}
              />

              <p className="caption" style={{ margin: '10px 0 0' }}>
                Ao criar a barbearia, você ganha <strong>{TRIAL_DIAS} dias de teste premium</strong> (acesso completo do{' '}
                <strong>Profissional (PRO)</strong>). Depois disso, para continuar, é preciso ativar o PRO com o suporte.
              </p>

              <button type="submit" className={styles.submitBtn} disabled={loading}>
                {loading ? 'Criando…' : 'Criar conta'}
              </button>

              <p className={styles.switch}>
                Já tem conta? <Link to="/login">Entrar</Link>
              </p>
              <p className={styles.switch}>
                <Link to="/">← Voltar ao início</Link>
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}

function IconMail() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 6h16v12H4V6z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M4 7l8 7 8-7" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function IconLock() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 11V8a5 5 0 0110 0v3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M6 11h12v10H6V11z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function IconPhone() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 3h10v18H7V3z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M10 18h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function IconUser() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M20 21a8 8 0 10-16 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 12a4 4 0 100-8 4 4 0 000 8z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconStore() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 10h16v11H4V10z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M3 10l2-6h14l2 6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M9 21v-6h6v6" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
