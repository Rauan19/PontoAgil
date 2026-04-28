import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  publicBarbeiros,
  publicCriarAgendamento,
  publicHorarios,
  publicResumo,
  publicServicos,
} from '@/api/public';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { Field } from '@/components/Field';
import type { Servico, UsuarioBarbeiro } from '@/types';
import { formatBRL, formatTimePt, localDateInputValue } from '@/lib/format';
import { isPhoneComplete, normalizePersonName, phoneDigits } from '@/lib/input-format';
import styles from './PublicBookingPage.module.css';

type Step = 1 | 2 | 3 | 4 | 5;
type AuthModeStep4 = 'novo' | 'login';

export function PublicBookingPage() {
  const { token, role, logout, login, tenantId, userEmail } = useAuth();
  const navigate = useNavigate();
  const raw = useParams().slug ?? '';
  const slug = useMemo(() => decodeURIComponent(raw), [raw]);

  const [step, setStep] = useState<Step>(1);
  const [baseLoading, setBaseLoading] = useState(true);
  const [nomeLoja, setNomeLoja] = useState('');
  const [resumoTenantId, setResumoTenantId] = useState('');
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [loadError, setLoadError] = useState('');
  const [authMode, setAuthMode] = useState<AuthModeStep4>('novo');

  const [servicoId, setServicoId] = useState<string | null>(null);
  const [usuarioId, setUsuarioId] = useState<string | null>(null);
  const [data, setData] = useState(localDateInputValue());
  const [horarios, setHorarios] = useState<string[]>([]);
  const [horariosLoading, setHorariosLoading] = useState(false);
  const [horariosError, setHorariosError] = useState('');
  const [slotIso, setSlotIso] = useState<string | null>(null);

  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaConfirmacao, setSenhaConfirmacao] = useState('');
  const [observacao, setObservacao] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const bloqueadoPainelLogado = Boolean(token && (role === 'OWNER' || role === 'BARBEIRO'));

  const clienteLogadoNestaLoja = useMemo(
    () =>
      Boolean(
        token &&
          role === 'CLIENTE' &&
          tenantId &&
          resumoTenantId &&
          tenantId === resumoTenantId,
      ),
    [token, role, tenantId, resumoTenantId],
  );

  const loadBase = useCallback(async () => {
    setBaseLoading(true);
    setLoadError('');
    try {
      const [r, s, b] = await Promise.all([
        publicResumo(slug),
        publicServicos(slug),
        publicBarbeiros(slug),
      ]);
      setNomeLoja(r.nome);
      setResumoTenantId(r.tenantId);
      setServicos(s);
      setBarbeiros(b);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'Barbearia não encontrada.');
    } finally {
      setBaseLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  const fetchHorarios = useCallback(async () => {
    if (!servicoId || !usuarioId) return;
    setHorariosError('');
    setHorariosLoading(true);
    setSlotIso(null);
    try {
      const { horarios: h } = await publicHorarios(slug, {
        data,
        usuarioId,
        servicoId,
      });
      setHorarios(h);
    } catch (e) {
      setHorarios([]);
      setHorariosError(e instanceof Error ? e.message : 'Erro ao carregar horários');
    } finally {
      setHorariosLoading(false);
    }
  }, [slug, data, usuarioId, servicoId]);

  useEffect(() => {
    if (step === 3 && servicoId && usuarioId) void fetchHorarios();
  }, [step, servicoId, usuarioId, data, fetchHorarios]);

  const servicoSel = servicos.find((x) => x.id === servicoId) ?? null;
  const barbeiroSel = barbeiros.find((x) => x.id === usuarioId) ?? null;

  async function onLoginCliente(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError('');
    if (!resumoTenantId) {
      setSubmitError('Aguarde o carregamento da página.');
      return;
    }
    setSubmitting(true);
    try {
      await login(
        { email: email.trim().toLowerCase(), senha, tenantSlug: slug },
        { expectedTenantId: resumoTenantId, expectedRole: 'CLIENTE' },
      );
      setSenha('');
      setSenhaConfirmacao('');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Não foi possível entrar');
    } finally {
      setSubmitting(false);
    }
  }

  async function onConfirmar(e: React.FormEvent) {
    e.preventDefault();
    if (!servicoId || !usuarioId || !slotIso) return;
    setSubmitError('');

    if (clienteLogadoNestaLoja) {
      if (!token) return;
      setSubmitting(true);
      try {
        await publicCriarAgendamento(
          slug,
          {
            servicoId,
            usuarioId,
            dataHora: slotIso,
            observacao: observacao.trim() || undefined,
          },
          { token },
        );
        setStep(5);
      } catch (err) {
        setSubmitError(err instanceof Error ? err.message : 'Não foi possível agendar');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isPhoneComplete(telefone)) {
      setSubmitError('Informe um telefone válido com DDD (10 ou 11 dígitos).');
      return;
    }
    if (senha.trim().length < 6) {
      setSubmitError('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    if (senha !== senhaConfirmacao) {
      setSubmitError('As senhas não conferem.');
      return;
    }
    setSubmitting(true);
    try {
      await publicCriarAgendamento(slug, {
        nome: normalizePersonName(nome),
        telefone: phoneDigits(telefone),
        email: email.trim().toLowerCase(),
        senha,
        senhaConfirmacao,
        servicoId,
        usuarioId,
        dataHora: slotIso,
        observacao: observacao.trim() || undefined,
      });
      setStep(5);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Não foi possível agendar');
    } finally {
      setSubmitting(false);
    }
  }

  const emailParaPosAgendamento = (userEmail ?? email).trim().toLowerCase();

  if (loadError) {
    return (
      <div className={styles.page}>
        <div className="container">
          <Card compact>
            <h2>Não encontramos esta página</h2>
            <p className="body-md">{loadError}</p>
            <Button onClick={() => window.location.assign('/')}>Voltar ao início</Button>
          </Card>
        </div>
      </div>
    );
  }

  if (baseLoading) {
    return (
      <div className={styles.page}>
        <div className="container" style={{ padding: 'var(--space-md) 0' }}>
          <LoadingState block label="Carregando barbearia…" />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className="container">
          <Link to="/" className={styles.back}>
            ← Início
          </Link>
          <h1 className={styles.h1}>{nomeLoja || '…'}</h1>
          <p className="caption">Agendamento online</p>
          <ol className={styles.steps} aria-label="Progresso">
            {[1, 2, 3, 4].map((n) => (
              <li
                key={n}
                className={`${styles.step} ${step >= n ? styles.step_on : ''} ${step === n ? styles.step_current : ''}`}
              >
                {n}
              </li>
            ))}
          </ol>
        </div>
      </header>

      <div className={`container page ${styles.bookingMain}`}>
        {step === 1 && (
          <Card compact>
            <h2>Escolha o serviço</h2>
            <p className="body-md">Selecione um serviço para calcularmos a duração e os horários livres.</p>
            <div className={styles.list}>
              {servicos.length === 0 ? (
                <p className="body-md">Nenhum serviço disponível no momento.</p>
              ) : null}
              {servicos.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`${styles.pick} ${servicoId === s.id ? styles.pick_on : ''}`}
                  onClick={() => setServicoId(s.id)}
                >
                  <span className={styles.pickTitle}>{s.nome}</span>
                  <span className={styles.pickMeta}>
                    <span className={styles.pickMetaPrice}>{formatBRL(s.preco)}</span>
                    <span className={styles.pickMetaDur}>{s.duracaoMin} min</span>
                  </span>
                </button>
              ))}
            </div>
            <div className={styles.row}>
              <Button fullWidth disabled={!servicoId} onClick={() => setStep(2)}>
                Continuar
              </Button>
            </div>
          </Card>
        )}

        {step === 2 && (
          <Card compact>
            <h2>Profissional</h2>
            <p className="body-md">Quem vai atender você?</p>
            <div className={styles.list}>
              {barbeiros.length === 0 ? (
                <p className="body-md">Nenhum profissional disponível.</p>
              ) : null}
              {barbeiros.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`${styles.pick} ${usuarioId === b.id ? styles.pick_on : ''}`}
                  onClick={() => setUsuarioId(b.id)}
                >
                  <span className={styles.pickTitle}>{b.nome}</span>
                </button>
              ))}
            </div>
            <div className={styles.row2}>
              <Button variant="secondary" onClick={() => setStep(1)}>
                Voltar
              </Button>
              <Button fullWidth disabled={!usuarioId} onClick={() => setStep(3)}>
                Continuar
              </Button>
            </div>
          </Card>
        )}

        {step === 3 && (
          <Card compact>
            <h2>Data e horário</h2>
            <p className="body-md">
              {servicoSel?.nome} · {barbeiroSel?.nome}
            </p>
            <div className={styles.fieldBlock}>
              <label className="label-md" htmlFor="data-ag">
                Data
              </label>
              <input
                id="data-ag"
                className={styles.dateInput}
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
              />
            </div>
            {horariosLoading ? (
              <div role="status" aria-live="polite">
                <LoadingState compact label="Carregando horários…" />
                <div className={styles.slotSkeletonGrid} aria-hidden>
                  {Array.from({ length: 12 }, (_, i) => (
                    <div key={i} className={`${styles.slotSkel} skeleton`} />
                  ))}
                </div>
              </div>
            ) : horariosError ? (
              <p className={styles.err}>{horariosError}</p>
            ) : horarios.length === 0 ? (
              <p className="body-md">Nenhum horário disponível nesta data.</p>
            ) : (
              <div className={styles.slots} role="list">
                {horarios.map((iso) => {
                  const on = slotIso === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      role="listitem"
                      className={`${styles.slot} ${on ? styles.slot_on : ''}`}
                      onClick={() => setSlotIso(iso)}
                    >
                      {on ? <span className={styles.check}>✓</span> : null}
                      {formatTimePt(iso)}
                    </button>
                  );
                })}
              </div>
            )}
            <div className={styles.row2}>
              <Button variant="secondary" onClick={() => setStep(2)}>
                Voltar
              </Button>
              <Button fullWidth disabled={!slotIso} onClick={() => setStep(4)}>
                Continuar
              </Button>
            </div>
          </Card>
        )}

        {step === 4 && (
          <Card compact>
            <h2>Seus dados</h2>
            <p className="body-md">
              {servicoSel?.nome} · {formatTimePt(slotIso!)} · {barbeiroSel?.nome}
            </p>

            {bloqueadoPainelLogado ? (
              <>
                <div className={styles.notice} role="status">
                  Você está logado no <strong>painel da barbearia</strong>. Para agendar como cliente,
                  saia da conta do profissional (ou abra esta página em uma aba anônima).
                </div>
                <div className={styles.row2}>
                  <Button variant="secondary" onClick={() => setStep(3)}>
                    Voltar
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => {
                      logout();
                      navigate(0);
                    }}
                  >
                    Sair e continuar
                  </Button>
                </div>
              </>
            ) : clienteLogadoNestaLoja ? (
              <form onSubmit={onConfirmar}>
                {submitError ? <p className={styles.err}>{submitError}</p> : null}
                {submitting ? <LoadingState compact label="Confirmando agendamento…" /> : null}
                <p className="body-md">
                  Você está logado como <strong>cliente</strong> desta barbearia. Confirme o horário ou
                  adicione uma observação.
                </p>
                <div className={styles.fieldBlock}>
                  <label className="label-md" htmlFor="obs-logado">
                    Observação (opcional)
                  </label>
                  <textarea
                    id="obs-logado"
                    className={styles.textarea}
                    rows={3}
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    maxLength={2000}
                    disabled={submitting}
                  />
                </div>
                <div className={styles.row2}>
                  <Button type="button" variant="secondary" onClick={() => setStep(3)}>
                    Voltar
                  </Button>
                  <Button type="submit" fullWidth disabled={submitting}>
                    {submitting ? 'Confirmando…' : 'Confirmar agendamento'}
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <div className={styles.authToggle} role="tablist" aria-label="Tipo de cadastro">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'novo'}
                    className={`${styles.authTab} ${authMode === 'novo' ? styles.authTab_on : ''}`}
                    onClick={() => {
                      setAuthMode('novo');
                      setSubmitError('');
                    }}
                  >
                    Primeira vez
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'login'}
                    className={`${styles.authTab} ${authMode === 'login' ? styles.authTab_on : ''}`}
                    onClick={() => {
                      setAuthMode('login');
                      setSubmitError('');
                    }}
                  >
                    Já tenho conta
                  </button>
                </div>

                {authMode === 'login' ? (
                  <form onSubmit={onLoginCliente}>
                    {submitError ? <p className={styles.err}>{submitError}</p> : null}
                    {submitting ? <LoadingState compact label="Entrando…" /> : null}
                    <p className="body-md">
                      Entre com o <strong>e-mail</strong> e a <strong>senha</strong> que você usa nesta
                      barbearia. Depois é só confirmar o agendamento.
                    </p>
                    <Field
                      label="E-mail"
                      name="email-login"
                      type="email"
                      inputFormat="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={submitting}
                    />
                    <Field
                      label="Senha"
                      name="senha-login"
                      type="password"
                      autoComplete="current-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      required
                      disabled={submitting}
                    />
                    <div className={styles.row2}>
                      <Button type="button" variant="secondary" onClick={() => setStep(3)}>
                        Voltar
                      </Button>
                      <Button type="submit" fullWidth disabled={submitting}>
                        {submitting ? 'Entrando…' : 'Entrar e continuar'}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={onConfirmar}>
                    {submitError ? <p className={styles.err}>{submitError}</p> : null}
                    {submitting ? <LoadingState compact label="Confirmando agendamento…" /> : null}
                    <Field
                      label="Nome completo"
                      name="nome"
                      inputFormat="personName"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                      disabled={submitting}
                    />
                    <Field
                      label="Telefone"
                      name="telefone"
                      inputFormat="phone"
                      autoComplete="tel"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      hint="DDD + número."
                      required
                      disabled={submitting}
                    />
                    <Field
                      label="E-mail"
                      name="email"
                      type="email"
                      inputFormat="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={submitting}
                    />
                    <Field
                      label="Senha"
                      name="senha"
                      type="password"
                      autoComplete="new-password"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      hint="Mínimo de 6 caracteres. Você vai usar e-mail + senha para acompanhar o agendamento."
                      required
                      disabled={submitting}
                    />
                    <Field
                      label="Confirmar senha"
                      name="senhaConfirmacao"
                      type="password"
                      autoComplete="new-password"
                      value={senhaConfirmacao}
                      onChange={(e) => setSenhaConfirmacao(e.target.value)}
                      required
                      disabled={submitting}
                    />
                    <div className={styles.fieldBlock}>
                      <label className="label-md" htmlFor="obs">
                        Observação (opcional)
                      </label>
                      <textarea
                        id="obs"
                        className={styles.textarea}
                        rows={3}
                        value={observacao}
                        onChange={(e) => setObservacao(e.target.value)}
                        maxLength={2000}
                        disabled={submitting}
                      />
                    </div>
                    <div className={styles.row2}>
                      <Button type="button" variant="secondary" onClick={() => setStep(3)}>
                        Voltar
                      </Button>
                      <Button type="submit" fullWidth disabled={submitting}>
                        {submitting ? 'Confirmando…' : 'Confirmar agendamento'}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </Card>
        )}

        {step === 5 && (
          <Card elevated compact className={styles.success}>
            <div className={styles.successIcon} aria-hidden>
              ✓
            </div>
            <h2>Agendamento recebido</h2>
            <p className="body-md">
              Seu horário foi registrado como pendente. A barbearia pode confirmar em breve.
            </p>
            <div className={styles.successActions}>
              {token && role === 'CLIENTE' ? (
                <Button onClick={() => navigate('/cliente/agendamentos')}>
                  Ver meus agendamentos
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    const qs = new URLSearchParams();
                    qs.set('modo', 'cliente');
                    if (emailParaPosAgendamento) qs.set('email', emailParaPosAgendamento);
                    qs.set('redirect', '/cliente/agendamentos');
                    window.location.assign(`/login?${qs.toString()}`);
                  }}
                >
                  Entrar para acompanhar
                </Button>
              )}
              <Button variant="secondary" onClick={() => window.location.assign('/')}>
                Voltar ao início
              </Button>
            </div>
            {token && role === 'CLIENTE' ? (
              <p className={styles.successHint}>
                Você já está logado — os detalhes aparecem em <strong>Meus agendamentos</strong>.
              </p>
            ) : (
              <p className={styles.successHint}>
                Use o mesmo <strong>e-mail</strong> e a <strong>senha</strong> do cadastro nesta
                barbearia para acompanhar.
              </p>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
