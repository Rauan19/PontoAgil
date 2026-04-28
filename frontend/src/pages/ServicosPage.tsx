import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  createServico,
  deleteServico,
  listServicos,
  updateServico,
} from '@/api/servicos';
import type { Servico } from '@/types';
import { Button } from '@/components/Button';
import { Field } from '@/components/Field';
import { Card } from '@/components/Card';
import { LoadingState } from '@/components/LoadingState';
import { formatBRL } from '@/lib/format';
import styles from './ServicosPage.module.css';

const NOVO_STEPS = 3;

export function ServicosPage() {
  const { token, role } = useAuth();
  const owner = role === 'OWNER';
  const [items, setItems] = useState<Servico[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const [novoOpen, setNovoOpen] = useState(false);
  const [novoStep, setNovoStep] = useState(0);
  const [nome, setNome] = useState('');
  const [preco, setPreco] = useState('');
  const [duracaoMin, setDuracaoMin] = useState('30');
  const [novoErr, setNovoErr] = useState('');

  const [editServico, setEditServico] = useState<Servico | null>(null);
  const [eNome, setENome] = useState('');
  const [ePreco, setEPreco] = useState('');
  const [eDur, setEDur] = useState('');
  const [editErr, setEditErr] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      setItems(await listServicos(token));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  function openNovoModal() {
    setNovoErr('');
    setNovoStep(0);
    setNome('');
    setPreco('');
    setDuracaoMin('30');
    setNovoOpen(true);
  }

  function closeNovoModal() {
    setNovoOpen(false);
    setNovoStep(0);
    setNovoErr('');
  }

  function openEditModal(s: Servico) {
    setEditErr('');
    setEditServico(s);
    setENome(s.nome);
    setEPreco(String(s.preco).replace('.', ','));
    setEDur(String(s.duracaoMin));
  }

  function closeEditModal() {
    setEditServico(null);
    setEditErr('');
  }

  async function submitNovo() {
    if (!token || !owner) return;
    setNovoErr('');
    const p = Number(preco.replace(',', '.'));
    const d = parseInt(duracaoMin, 10);
    if (!nome.trim() || Number.isNaN(p) || p < 0 || Number.isNaN(d) || d < 1) {
      setNovoErr('Confira nome, preço e duração.');
      return;
    }
    setBusy('new');
    try {
      await createServico(token, { nome: nome.trim(), preco: p, duracaoMin: d });
      closeNovoModal();
      await load();
    } catch (err) {
      setNovoErr(err instanceof Error ? err.message : 'Não foi possível criar');
    } finally {
      setBusy(null);
    }
  }

  function novoProximo() {
    setNovoErr('');
    if (novoStep === 0 && !nome.trim()) {
      setNovoErr('Informe o nome do serviço.');
      return;
    }
    if (novoStep === 1) {
      const p = Number(preco.replace(',', '.'));
      if (preco.trim() === '' || Number.isNaN(p) || p < 0) {
        setNovoErr('Informe um preço válido (ex.: 35 ou 35,50).');
        return;
      }
    }
    setNovoStep((x) => Math.min(x + 1, NOVO_STEPS - 1));
  }

  function novoAnterior() {
    setNovoErr('');
    setNovoStep((x) => Math.max(0, x - 1));
  }

  async function submitEdit() {
    if (!token || !owner || !editServico) return;
    setEditErr('');
    const p = Number(ePreco.replace(',', '.'));
    const d = parseInt(eDur, 10);
    if (!eNome.trim() || Number.isNaN(p) || Number.isNaN(d) || d < 1) {
      setEditErr('Preencha todos os campos corretamente.');
      return;
    }
    setBusy(editServico.id);
    try {
      await updateServico(token, editServico.id, {
        nome: eNome.trim(),
        preco: p,
        duracaoMin: d,
      });
      closeEditModal();
      await load();
    } catch (err) {
      setEditErr(err instanceof Error ? err.message : 'Erro ao salvar');
    } finally {
      setBusy(null);
    }
  }

  async function onDesativar(s: Servico) {
    if (!token || !owner) return;
    if (!confirm(`Desativar o serviço “${s.nome}”?`)) return;
    setBusy(s.id);
    try {
      await deleteServico(token, s.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao desativar');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <div className={styles.toolbar}>
        <div>
          <h2 style={{ margin: 0 }}>Serviços</h2>
          
        </div>
        {owner ? (
          <Button type="button" onClick={openNovoModal}>
            Novo serviço
          </Button>
        ) : null}
      </div>

      {error ? <p className={styles.err}>{error}</p> : null}

      <div className={styles.grid}>
        <div className={styles.listScroll}>
          {loading ? (
            <>
              <LoadingState compact label="Carregando serviços…" />
              <ul className={styles.skeletonGrid} aria-busy="true" aria-label="Carregando serviços">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <li key={i} className={`${styles.skelCard} skeleton`} />
                ))}
              </ul>
            </>
          ) : (
            <ul className={styles.list}>
              {items.map((s) => (
                <li key={s.id} className={styles.item}>
                  <ServicoRow
                    s={s}
                    owner={owner}
                    busy={busy === s.id}
                    onEdit={() => openEditModal(s)}
                    onDesativar={() => void onDesativar(s)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {novoOpen && owner ? (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="novo-serv-titulo">
          <div className={styles.backdrop} onClick={closeNovoModal} aria-hidden />
          <Card className={styles.modalCard} elevated>
            <h3 id="novo-serv-titulo" className={styles.modalTitle}>
              Novo serviço
            </h3>
            <p className={styles.stepMeta}>
              Etapa {novoStep + 1} de {NOVO_STEPS}
            </p>

            {novoErr ? <p className={styles.modalErr}>{novoErr}</p> : null}
            {busy === 'new' ? <LoadingState compact label="Salvando serviço…" /> : null}

            {novoStep === 0 ? (
              <Field
                label="Nome"
                name="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Corte masculino"
                autoFocus
                disabled={busy === 'new'}
              />
            ) : null}

            {novoStep === 1 ? (
              <Field
                label="Preço (R$)"
                name="preco"
                inputMode="decimal"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
                placeholder="35 ou 35,50"
                autoFocus
                disabled={busy === 'new'}
              />
            ) : null}

            {novoStep === 2 ? (
              <Field
                label="Duração (min)"
                name="dur"
                inputMode="numeric"
                value={duracaoMin}
                onChange={(e) => setDuracaoMin(e.target.value)}
                placeholder="30"
                autoFocus
                disabled={busy === 'new'}
              />
            ) : null}

            <div className={styles.modalFooter}>
              {novoStep > 0 ? (
                <Button type="button" variant="secondary" onClick={novoAnterior} disabled={busy === 'new'}>
                  Anterior
                </Button>
              ) : (
                <span />
              )}
              {novoStep < NOVO_STEPS - 1 ? (
                <Button type="button" onClick={novoProximo} disabled={busy === 'new'}>
                  Próximo
                </Button>
              ) : (
                <Button type="button" onClick={() => void submitNovo()} disabled={busy === 'new'}>
                  {busy === 'new' ? 'Salvando…' : 'Adicionar serviço'}
                </Button>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              fullWidth
              className={styles.modalCancel}
              onClick={closeNovoModal}
              disabled={busy === 'new'}
            >
              Cancelar
            </Button>
          </Card>
        </div>
      ) : null}

      {editServico && owner ? (
        <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="edit-serv-titulo">
          <div className={styles.backdrop} onClick={closeEditModal} aria-hidden />
          <Card className={styles.modalCard} elevated>
            <h3 id="edit-serv-titulo" className={styles.modalTitle}>
              Editar serviço
            </h3>
            <p className={styles.modalSubtitle}>Altere os dados e salve.</p>
            {editErr ? <p className={styles.modalErr}>{editErr}</p> : null}
            {busy === editServico.id ? <LoadingState compact label="Salvando alterações…" /> : null}
            <div className={styles.editFields}>
              <Field
                label="Nome"
                name="enome"
                value={eNome}
                onChange={(e) => setENome(e.target.value)}
                disabled={busy === editServico.id}
              />
              <div className={styles.row2}>
                <Field
                  label="Preço (R$)"
                  name="epreco"
                  inputMode="decimal"
                  value={ePreco}
                  onChange={(e) => setEPreco(e.target.value)}
                  disabled={busy === editServico.id}
                />
                <Field
                  label="Duração (min)"
                  name="edur"
                  inputMode="numeric"
                  value={eDur}
                  onChange={(e) => setEDur(e.target.value)}
                  disabled={busy === editServico.id}
                />
              </div>
            </div>
            <div className={styles.modalFooter}>
              <Button type="button" variant="secondary" onClick={closeEditModal} disabled={busy === editServico.id}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => void submitEdit()} disabled={busy === editServico.id}>
                {busy === editServico.id ? 'Salvando…' : 'Salvar'}
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function ServicoRow({
  s,
  owner,
  busy,
  onEdit,
  onDesativar,
}: {
  s: Servico;
  owner: boolean;
  busy: boolean;
  onEdit: () => void;
  onDesativar: () => void;
}) {
  return (
    <div>
      <div className={styles.itemHead}>
        <h4 className={styles.itemTitle}>{s.nome}</h4>
        {!s.ativo ? <span className="caption">Inativo</span> : null}
      </div>
      <div className={styles.meta}>
        <span className={styles.priceDisplay}>{formatBRL(s.preco)}</span>
        <span className={styles.metaDur}>{s.duracaoMin} min</span>
      </div>
      {owner ? (
        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={onEdit}>
            Editar
          </Button>
          {s.ativo ? (
            <Button type="button" variant="danger" disabled={busy} onClick={onDesativar}>
              Desativar
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
