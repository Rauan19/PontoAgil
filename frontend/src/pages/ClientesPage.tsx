import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { createCliente, getCliente, listClientes } from '@/api/clientes';
import type { Agendamento, Cliente } from '@/types';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { isPhoneComplete, normalizePersonName, phoneDigits } from '@/lib/input-format';
import { formatBRL, formatDateTimePt } from '@/lib/format';
import { PAGE_SIZE } from '@/lib/pagination';
import { PaginationBar } from '@/components/PaginationBar';
import styles from './ClientesPage.module.css';

export function ClientesPage() {
  const { token, role } = useAuth();
  const owner = role === 'OWNER';
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [items, setItems] = useState<Cliente[]>([]);
  const [total, setTotal] = useState(0);
  const [pagina, setPagina] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [debouncedNome, setDebouncedNome] = useState('');
  const [debouncedTelefone, setDebouncedTelefone] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [detalhe, setDetalhe] = useState<(Cliente & { agendamentos: Agendamento[] }) | null>(
    null,
  );

  const [ncNome, setNcNome] = useState('');
  const [ncTel, setNcTel] = useState('');
  const [ncEmail, setNcEmail] = useState('');
  const [ncErr, setNcErr] = useState('');
  const [ncBusy, setNcBusy] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedNome(nome);
      setDebouncedTelefone(telefone);
    }, 300);
    return () => clearTimeout(t);
  }, [nome, telefone]);

  useEffect(() => {
    setPagina(1);
  }, [nome, telefone]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const r = await listClientes(token, {
        nome: debouncedNome.trim() || undefined,
        telefone: debouncedTelefone.trim() || undefined,
        pagina,
        limite: PAGE_SIZE,
      });
      setItems(r.items);
      setTotal(r.total);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [token, debouncedNome, debouncedTelefone, pagina]);

  useEffect(() => {
    void load();
  }, [load]);

  async function abrirDetalhe(c: Cliente) {
    if (!token) return;
    setDetalheId(c.id);
    setDetalhe(null);
    try {
      const d = await getCliente(token, c.id);
      setDetalhe(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar cliente');
      setDetalheId(null);
    }
  }

  function fecharDetalhe() {
    setDetalheId(null);
    setDetalhe(null);
  }

  async function onNovoCliente(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setNcErr('');
    if (!isPhoneComplete(ncTel)) {
      setNcErr('Telefone inválido.');
      return;
    }
    setNcBusy(true);
    try {
      await createCliente(token, {
        nome: normalizePersonName(ncNome),
        telefone: phoneDigits(ncTel),
        email: ncEmail.trim().toLowerCase(),
      });
      setModalOpen(false);
      setNcNome('');
      setNcTel('');
      setNcEmail('');
      await load();
    } catch (err) {
      setNcErr(err instanceof Error ? err.message : 'Erro ao cadastrar');
    } finally {
      setNcBusy(false);
    }
  }

  return (
    <div>
      <div className={styles.toolbar}>
        <div>
          <h2 style={{ margin: 0 }}>Clientes</h2>
          <p className="caption">Busque por nome ou telefone. Clique na linha para ver histórico.</p>
        </div>
        {owner ? (
          <Button type="button" onClick={() => setModalOpen(true)}>
            Novo cliente
          </Button>
        ) : null}
      </div>

      <div className={styles.filters}>
        <Field
          label="Nome"
          name="fn"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Filtrar…"
        />
        <Field
          label="Telefone"
          name="ft"
          inputFormat="phone"
          value={telefone}
          onChange={(e) => setTelefone(e.target.value)}
          placeholder="Filtrar…"
        />
      </div>

      {error ? <p className={styles.err}>{error}</p> : null}

      {loading ? (
        <LoadingState block label="Carregando clientes…" />
      ) : (
        <>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>E-mail</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c.id}
                    className={styles.clickRow}
                    onClick={() => void abrirDetalhe(c)}
                  >
                    <td>{c.nome}</td>
                    <td>{c.telefone}</td>
                    <td>{c.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {items.length === 0 ? (
              <p className="body-md" style={{ padding: '10px 12px', margin: 0 }}>
                Nenhum cliente.
              </p>
            ) : null}
          </div>
          <PaginationBar
            pagina={pagina}
            total={total}
            limite={PAGE_SIZE}
            onPagina={setPagina}
            disabled={loading}
          />
        </>
      )}

      {modalOpen && owner ? (
        <div className={styles.modalOverlay}>
          <div className={styles.backdrop} onClick={() => setModalOpen(false)} aria-hidden />
          <Card className={styles.modal} elevated>
            <h3 style={{ marginTop: 0 }}>Novo cliente</h3>
            <form onSubmit={onNovoCliente}>
              {ncErr ? <p className={styles.err}>{ncErr}</p> : null}
              {ncBusy ? <LoadingState compact label="Salvando cliente…" /> : null}
              <Field
                label="Nome"
                name="cn"
                inputFormat="personName"
                value={ncNome}
                onChange={(e) => setNcNome(e.target.value)}
                required
                disabled={ncBusy}
              />
              <Field
                label="Telefone"
                name="ct"
                inputFormat="phone"
                value={ncTel}
                onChange={(e) => setNcTel(e.target.value)}
                required
                disabled={ncBusy}
              />
              <Field
                label="E-mail"
                name="ce"
                type="email"
                inputFormat="email"
                value={ncEmail}
                onChange={(e) => setNcEmail(e.target.value)}
                required
                disabled={ncBusy}
              />
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
                <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={ncBusy}>
                  Fechar
                </Button>
                <Button type="submit" disabled={ncBusy}>
                  {ncBusy ? 'Salvando…' : 'Salvar'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}

      {detalheId ? (
        <div className={styles.modalOverlay}>
          <div className={styles.backdrop} onClick={fecharDetalhe} aria-hidden />
          <Card className={styles.modal} elevated>
            {!detalhe ? (
              <LoadingState compact block label="Carregando cliente…" />
            ) : (
              <>
                <h3 style={{ marginTop: 0 }}>{detalhe.nome}</h3>
                <p className="caption">
                  {detalhe.telefone} · {detalhe.email}
                </p>
                <h4>Agendamentos</h4>
                <ul className={styles.modalScroll}>
                  {detalhe.agendamentos?.map((a) => (
                    <li key={a.id} style={{ marginBottom: 8 }}>
                      <strong>{formatDateTimePt(a.dataHora)}</strong> — {a.servico.nome} (
                      <span className="data-table-valor">{formatBRL(a.servico.preco)}</span>) · {a.status}
                    </li>
                  ))}
                </ul>
                {(!detalhe.agendamentos || detalhe.agendamentos.length === 0) ? (
                  <p className="body-md">Sem agendamentos.</p>
                ) : null}
                <Button type="button" onClick={fecharDetalhe} style={{ marginTop: 12 }}>
                  Fechar
                </Button>
              </>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
