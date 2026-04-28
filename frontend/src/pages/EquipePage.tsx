import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  createUsuario,
  deactivateUsuario,
  listUsuarios,
  updateUsuario,
  type CreateUsuarioEquipeInput,
  type UpdateUsuarioEquipeInput,
} from '@/api/usuarios';
import type { Role, UsuarioBarbeiro } from '@/types';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Field } from '@/components/Field';
import { LoadingState } from '@/components/LoadingState';
import { isPhoneComplete, normalizePersonName, phoneDigits } from '@/lib/input-format';
import styles from './EquipePage.module.css';

function papelLabel(role: Role): string {
  if (role === 'OWNER') return 'Dono';
  if (role === 'BARBEIRO') return 'Barbeiro';
  return role;
}

function podeEditar(actorRole: Role | null, row: UsuarioBarbeiro): boolean {
  if (!actorRole) return false;
  if (row.role === 'OWNER') return actorRole === 'OWNER';
  return actorRole === 'OWNER' || actorRole === 'BARBEIRO';
}

function podeDesativar(actorRole: Role | null, row: UsuarioBarbeiro, actorId: string | null): boolean {
  if (!actorRole || !actorId) return false;
  if (row.role === 'OWNER') return false;
  if (row.id === actorId) return false;
  return actorRole === 'OWNER' || actorRole === 'BARBEIRO';
}

export function EquipePage() {
  const { token, role, usuarioId } = useAuth();
  const [items, setItems] = useState<UsuarioBarbeiro[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalNovo, setModalNovo] = useState(false);
  const [nnNome, setNnNome] = useState('');
  const [nnEmail, setNnEmail] = useState('');
  const [nnTel, setNnTel] = useState('');
  const [nnSenha, setNnSenha] = useState('');
  const [nnErr, setNnErr] = useState('');
  const [nnBusy, setNnBusy] = useState(false);

  const [editRow, setEditRow] = useState<UsuarioBarbeiro | null>(null);
  const [edNome, setEdNome] = useState('');
  const [edEmail, setEdEmail] = useState('');
  const [edTel, setEdTel] = useState('');
  const [edSenha, setEdSenha] = useState('');
  const [edErr, setEdErr] = useState('');
  const [edBusy, setEdBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const u = await listUsuarios(token);
      setItems(u.filter((x) => x.ativo));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar equipe');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function abrirEditar(u: UsuarioBarbeiro) {
    if (!podeEditar(role, u)) return;
    setEditRow(u);
    setEdNome(u.nome);
    setEdEmail(u.email);
    setEdTel(u.telefone);
    setEdSenha('');
    setEdErr('');
  }

  async function onNovo(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setNnErr('');
    if (!isPhoneComplete(nnTel)) {
      setNnErr('Informe um telefone válido com DDD.');
      return;
    }
    if (nnSenha.trim().length < 6) {
      setNnErr('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    setNnBusy(true);
    try {
      const body: CreateUsuarioEquipeInput = {
        nome: normalizePersonName(nnNome),
        email: nnEmail.trim().toLowerCase(),
        telefone: phoneDigits(nnTel),
        senha: nnSenha,
        role: 'BARBEIRO',
      };
      await createUsuario(token, body);
      setModalNovo(false);
      setNnNome('');
      setNnEmail('');
      setNnTel('');
      setNnSenha('');
      await load();
    } catch (err) {
      setNnErr(err instanceof Error ? err.message : 'Não foi possível criar');
    } finally {
      setNnBusy(false);
    }
  }

  async function onEditar(e: FormEvent) {
    e.preventDefault();
    if (!token || !editRow) return;
    setEdErr('');
    if (!isPhoneComplete(edTel)) {
      setEdErr('Informe um telefone válido com DDD.');
      return;
    }
    if (edSenha.trim() && edSenha.trim().length < 6) {
      setEdErr('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    setEdBusy(true);
    try {
      const body: UpdateUsuarioEquipeInput = {
        nome: normalizePersonName(edNome),
        email: edEmail.trim().toLowerCase(),
        telefone: phoneDigits(edTel),
      };
      const s = edSenha.trim();
      if (s) body.senha = s;
      await updateUsuario(token, editRow.id, body);
      setEditRow(null);
      await load();
    } catch (err) {
      setEdErr(err instanceof Error ? err.message : 'Não foi possível salvar');
    } finally {
      setEdBusy(false);
    }
  }

  async function onDesativar(u: UsuarioBarbeiro) {
    if (!token || !podeDesativar(role, u, usuarioId)) return;
    const ok = window.confirm(
      `Desativar o acesso de ${u.nome}? Ele não poderá mais entrar até ser recadastrado.`,
    );
    if (!ok) return;
    setError('');
    try {
      await deactivateUsuario(token, u.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível desativar');
    }
  }

  return (
    <div className="container">
      <div className={styles.toolbar}>
        <div>
          <h1 className="h1" style={{ marginBottom: 4 }}>
            Equipe
          </h1>
          <p className={styles.hint}>
            Cadastre barbeiros com e-mail e senha próprios. Cada um acessa o painel, vê só a própria
            agenda e configura a própria disponibilidade. O dono continua podendo ver e ajustar a
            equipe toda.
          </p>
        </div>
        <Button type="button" onClick={() => setModalNovo(true)}>
          Novo barbeiro
        </Button>
      </div>

      {error ? <p className={styles.err}>{error}</p> : null}

      {loading ? (
        <LoadingState block label="Carregando equipe…" />
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Telefone</th>
                <th>Papel</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((u) => (
                <tr key={u.id}>
                  <td>{u.nome}</td>
                  <td>{u.email}</td>
                  <td>{u.telefone}</td>
                  <td>
                    <span
                      className={`${styles.badge} ${u.role === 'OWNER' ? styles.badge_owner : ''}`}
                    >
                      {papelLabel(u.role)}
                    </span>
                  </td>
                  <td className={styles.rowActions}>
                    {podeEditar(role, u) ? (
                      <Button type="button" variant="secondary" onClick={() => abrirEditar(u)}>
                        Editar
                      </Button>
                    ) : null}
                    {podeDesativar(role, u, usuarioId) ? (
                      <Button type="button" variant="danger" onClick={() => void onDesativar(u)}>
                        Desativar
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 ? (
            <p className="body-md" style={{ padding: '10px 12px', margin: 0 }}>
              Nenhum membro ativo.
            </p>
          ) : null}
        </div>
      )}

      {modalNovo ? (
        <div className={styles.modalOverlay}>
          <div className={styles.backdrop} onClick={() => !nnBusy && setModalNovo(false)} aria-hidden />
          <Card className={styles.modal} elevated>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Novo barbeiro
            </h2>
            <p className="body-md">
              O profissional usará este e-mail e senha para entrar no painel e gerenciar a própria
              agenda.
            </p>
            <form onSubmit={onNovo}>
              {nnErr ? <p className={styles.err}>{nnErr}</p> : null}
              {nnBusy ? <LoadingState compact label="Criando…" /> : null}
              <Field
                label="Nome completo"
                name="nnNome"
                inputFormat="personName"
                value={nnNome}
                onChange={(e) => setNnNome(e.target.value)}
                required
                disabled={nnBusy}
              />
              <Field
                label="E-mail (login)"
                name="nnEmail"
                type="email"
                inputFormat="email"
                value={nnEmail}
                onChange={(e) => setNnEmail(e.target.value)}
                required
                disabled={nnBusy}
              />
              <Field
                label="Telefone"
                name="nnTel"
                inputFormat="phone"
                value={nnTel}
                onChange={(e) => setNnTel(e.target.value)}
                required
                disabled={nnBusy}
              />
              <Field
                label="Senha inicial"
                name="nnSenha"
                type="password"
                autoComplete="new-password"
                value={nnSenha}
                onChange={(e) => setNnSenha(e.target.value)}
                hint="Mínimo 6 caracteres. O barbeiro pode trocar depois em Conta."
                required
                disabled={nnBusy}
              />
              <div className={styles.actions} style={{ marginTop: 16 }}>
                <Button type="button" variant="secondary" onClick={() => setModalNovo(false)} disabled={nnBusy}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={nnBusy}>
                  {nnBusy ? 'Salvando…' : 'Criar acesso'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}

      {editRow ? (
        <div className={styles.modalOverlay}>
          <div
            className={styles.backdrop}
            onClick={() => !edBusy && setEditRow(null)}
            aria-hidden
          />
          <Card className={styles.modal} elevated>
            <h2 className="h2" style={{ marginTop: 0 }}>
              Editar {editRow.nome}
            </h2>
            <form onSubmit={onEditar}>
              {edErr ? <p className={styles.err}>{edErr}</p> : null}
              {edBusy ? <LoadingState compact label="Salvando…" /> : null}
              <Field
                label="Nome"
                name="edNome"
                inputFormat="personName"
                value={edNome}
                onChange={(e) => setEdNome(e.target.value)}
                required
                disabled={edBusy}
              />
              <Field
                label="E-mail"
                name="edEmail"
                type="email"
                inputFormat="email"
                value={edEmail}
                onChange={(e) => setEdEmail(e.target.value)}
                required
                disabled={edBusy}
              />
              <Field
                label="Telefone"
                name="edTel"
                inputFormat="phone"
                value={edTel}
                onChange={(e) => setEdTel(e.target.value)}
                required
                disabled={edBusy}
              />
              <Field
                label="Nova senha (opcional)"
                name="edSenha"
                type="password"
                autoComplete="new-password"
                value={edSenha}
                onChange={(e) => setEdSenha(e.target.value)}
                disabled={edBusy}
              />
              <div className={styles.actions} style={{ marginTop: 16 }}>
                <Button type="button" variant="secondary" onClick={() => setEditRow(null)} disabled={edBusy}>
                  Fechar
                </Button>
                <Button type="submit" disabled={edBusy}>
                  {edBusy ? 'Salvando…' : 'Salvar'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
