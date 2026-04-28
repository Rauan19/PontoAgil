import { useCallback, useEffect, useMemo, useState } from 'react';
import { createAgendamento } from '@/api/agendamentos';
import { createCliente, listClientes } from '@/api/clientes';
import { listServicos } from '@/api/servicos';
import { listUsuarios } from '@/api/usuarios';
import type { Cliente, Role, Servico, UsuarioBarbeiro } from '@/types';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { formatBRL } from '@/lib/format';
import { isPhoneComplete, normalizePersonName, phoneDigits } from '@/lib/input-format';
import styles from './NewAgendamentoModal.module.css';

type Props = {
  open: boolean;
  token: string;
  role: Role;
  usuarioId: string | null;
  onClose: () => void;
  onCreated: () => void;
};

export function NewAgendamentoModal({
  open,
  token,
  role,
  usuarioId,
  onClose,
  onCreated,
}: Props) {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [loadErr, setLoadErr] = useState('');
  const [dataLoading, setDataLoading] = useState(false);
  const [submitErr, setSubmitErr] = useState('');
  const [saving, setSaving] = useState(false);

  const [novoCliente, setNovoCliente] = useState(false);
  const [ncNome, setNcNome] = useState('');
  const [ncTel, setNcTel] = useState('');
  const [ncEmail, setNcEmail] = useState('');

  const [clienteId, setClienteId] = useState('');
  const [servicoId, setServicoId] = useState('');
  const [barbeiroId, setBarbeiroId] = useState('');
  const [dataHoraLocal, setDataHoraLocal] = useState('');
  const [observacao, setObservacao] = useState('');

  const load = useCallback(async () => {
    setDataLoading(true);
    setLoadErr('');
    try {
      const [c, s, u] = await Promise.all([
        listClientes(token),
        listServicos(token),
        role === 'OWNER' ? listUsuarios(token) : Promise.resolve([] as UsuarioBarbeiro[]),
      ]);
      setClientes(c.items);
      setServicos(s);
      setBarbeiros(u);
      if (role === 'BARBEIRO' && usuarioId) setBarbeiroId(usuarioId);
      else if (u.length === 1) setBarbeiroId(u[0].id);
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : 'Erro ao carregar dados');
    } finally {
      setDataLoading(false);
    }
  }, [token, role, usuarioId]);

  useEffect(() => {
    if (!open) return;
    void load();
    setNovoCliente(false);
    setClienteId('');
    setServicoId('');
    setBarbeiroId(role === 'BARBEIRO' && usuarioId ? usuarioId : '');
    setDataHoraLocal('');
    setObservacao('');
    setNcNome('');
    setNcTel('');
    setNcEmail('');
    setSubmitErr('');
  }, [open, load, role, usuarioId]);

  const canSubmit = useMemo(() => {
    if (!servicoId || !dataHoraLocal) return false;
    if (role === 'BARBEIRO' && !usuarioId) return false;
    if (role === 'OWNER' && !barbeiroId) return false;
    if (novoCliente) {
      return (
        !!normalizePersonName(ncNome) &&
        isPhoneComplete(ncTel) &&
        !!ncEmail.trim()
      );
    }
    return !!clienteId;
  }, [
    servicoId,
    dataHoraLocal,
    role,
    barbeiroId,
    usuarioId,
    novoCliente,
    clienteId,
    ncNome,
    ncTel,
    ncEmail,
  ]);

  if (!open) return null;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitErr('');
    setSaving(true);
    try {
      let cid = clienteId;
      if (novoCliente) {
        if (!isPhoneComplete(ncTel)) {
          setSubmitErr('Telefone do cliente inválido.');
          setSaving(false);
          return;
        }
        const c = await createCliente(token, {
          nome: normalizePersonName(ncNome),
          telefone: phoneDigits(ncTel),
          email: ncEmail.trim().toLowerCase(),
        });
        cid = c.id;
      }
      const uid = role === 'OWNER' ? barbeiroId : usuarioId!;
      const iso = new Date(dataHoraLocal).toISOString();
      await createAgendamento(token, {
        clienteId: cid,
        servicoId,
        usuarioId: uid,
        dataHora: iso,
        observacao: observacao.trim() || undefined,
      });
      onCreated();
      onClose();
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : 'Não foi possível criar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal aria-labelledby="novo-ag-titulo">
      <div className={styles.backdrop} onClick={onClose} aria-hidden />
      <Card className={styles.modal} elevated>
        <h2 id="novo-ag-titulo" className={styles.h2}>
          Novo agendamento
        </h2>
        {loadErr && !dataLoading ? <p className={styles.err}>{loadErr}</p> : null}
        {dataLoading ? (
          <LoadingState block compact label="Carregando clientes e serviços…" />
        ) : (
          <form onSubmit={onSubmit} className={styles.form}>
          {role === 'OWNER' ? (
            <div className={styles.fieldBlock}>
              <label className="label-md" htmlFor="ag-barb">
                Profissional
              </label>
              <select
                id="ag-barb"
                className={styles.select}
                value={barbeiroId}
                onChange={(e) => setBarbeiroId(e.target.value)}
                required
              >
                <option value="">Selecione…</option>
                {barbeiros
                  .filter((b) => b.ativo)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.nome} {b.role === 'OWNER' ? '(dono)' : ''}
                    </option>
                  ))}
              </select>
            </div>
          ) : null}

          {role === 'OWNER' ? (
            <div className={styles.rowChk}>
              <label>
                <input
                  type="checkbox"
                  checked={novoCliente}
                  onChange={(e) => setNovoCliente(e.target.checked)}
                />{' '}
                Cadastrar cliente agora
              </label>
            </div>
          ) : null}

          {novoCliente && role === 'OWNER' ? (
            <>
              <Field
                label="Nome do cliente"
                name="ncNome"
                inputFormat="personName"
                value={ncNome}
                onChange={(e) => setNcNome(e.target.value)}
                required
              />
              <Field
                label="Telefone"
                name="ncTel"
                inputFormat="phone"
                value={ncTel}
                onChange={(e) => setNcTel(e.target.value)}
                required
              />
              <Field
                label="E-mail"
                name="ncEmail"
                type="email"
                inputFormat="email"
                value={ncEmail}
                onChange={(e) => setNcEmail(e.target.value)}
                required
              />
            </>
          ) : (
            <div className={styles.fieldBlock}>
              <label className="label-md" htmlFor="ag-cli">
                Cliente
              </label>
              <select
                id="ag-cli"
                className={styles.select}
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
                required
              >
                <option value="">Selecione…</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} · {c.telefone}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.fieldBlock}>
            <label className="label-md" htmlFor="ag-serv">
              Serviço
            </label>
            <select
              id="ag-serv"
              className={styles.select}
              value={servicoId}
              onChange={(e) => setServicoId(e.target.value)}
              required
            >
              <option value="">Selecione…</option>
              {servicos
                .filter((s) => s.ativo)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome} — {formatBRL(s.preco)} · {s.duracaoMin} min
                  </option>
                ))}
            </select>
            {servicoId ? (
              <p className={styles.servicoHint}>
                {(() => {
                  const s = servicos.find((x) => x.id === servicoId);
                  return s ? (
                    <>
                      <span className={styles.servicoHintValor}>{formatBRL(s.preco)}</span>
                      {' · '}
                      {s.duracaoMin} min{s.ativo ? '' : ' (inativo)'}
                    </>
                  ) : null;
                })()}
              </p>
            ) : null}
          </div>

          <div className={styles.fieldBlock}>
            <label className="label-md" htmlFor="ag-dt">
              Data e hora
            </label>
            <input
              id="ag-dt"
              className={styles.select}
              type="datetime-local"
              value={dataHoraLocal}
              onChange={(e) => setDataHoraLocal(e.target.value)}
              required
            />
          </div>

          <div className={styles.fieldBlock}>
            <label className="label-md" htmlFor="ag-obs">
              Observação (opcional)
            </label>
            <textarea
              id="ag-obs"
              className={styles.textarea}
              rows={2}
              value={observacao}
              onChange={(e) => setObservacao(e.target.value)}
              maxLength={2000}
            />
          </div>

          {submitErr ? <p className={styles.err}>{submitErr}</p> : null}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!canSubmit || saving}>
              {saving ? 'Salvando…' : 'Criar'}
            </Button>
          </div>
        </form>
        )}
      </Card>
    </div>
  );
}
