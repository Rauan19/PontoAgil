import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { getClientePortalMe, patchClientePortalMe } from '@/api/cliente-portal';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { LoadingState } from '@/components/LoadingState';
import { normalizePersonName } from '@/lib/input-format';
import styles from './ClienteContaPage.module.css';

export function ClienteContaPage() {
  const { token, role } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [desde, setDesde] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    setOkMsg('');
    try {
      const me = await getClientePortalMe(token);
      setNome(me.nome);
      setEmail(me.email);
      setTelefone(me.telefone);
      setDesde(
        new Date(me.criadoEm).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    setOkMsg('');
    try {
      await patchClientePortalMe(token, {
        nome: normalizePersonName(nome),
        email: email.trim(),
        telefone: telefone.trim(),
      });
      setOkMsg('Dados salvos.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível salvar');
    } finally {
      setSaving(false);
    }
  }

  if (!token) return <Navigate to="/login" replace />;
  if (role && role !== 'CLIENTE') return <Navigate to="/app/agenda" replace />;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.title}>Conta</h1>
        <p className={styles.lead}>Atualize seus dados de contato nesta barbearia.</p>
      </header>

      {loading ? (
        <LoadingState block label="Carregando…" />
      ) : error && !nome && !email ? (
        <Card elevated compact>
          <p className={styles.err} role="alert">
            {error}
          </p>
          <Button type="button" onClick={() => void load()}>
            Tentar novamente
          </Button>
        </Card>
      ) : (
        <Card elevated compact className={styles.card}>
          <form onSubmit={(e) => void onSubmit(e)} className={styles.form}>
            {desde ? (
              <p className={styles.meta}>
                <span className={styles.metaLabel}>Cliente desde</span>
                <span className={styles.metaVal}>{desde}</span>
              </p>
            ) : null}

            <Field
              label="Nome completo"
              name="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
              inputFormat="personName"
              required
            />

            <Field
              label="E-mail"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              inputFormat="email"
              required
            />

            <Field
              label="Telefone / WhatsApp"
              name="telefone"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              autoComplete="tel"
              inputFormat="phone"
              hint="Usado para identificar você nesta barbearia. Se mudar, confirme com a recepção se precisar revalidar o login."
              required
            />

            {error ? (
              <p className={styles.err} role="alert">
                {error}
              </p>
            ) : null}
            {okMsg ? (
              <p className={styles.ok} role="status">
                {okMsg}
              </p>
            ) : null}

            <div className={styles.actions}>
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando…' : 'Salvar alterações'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
