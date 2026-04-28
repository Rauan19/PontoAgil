import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { listUsuarios } from '@/api/usuarios';
import {
  createBloqueio,
  deleteBloqueio,
  getDisponibilidade,
  horariosLivres,
  saveDisponibilidade,
} from '@/api/disponibilidade';
import type { BloqueioAgenda, UsuarioBarbeiro } from '@/types';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { LoadingState } from '@/components/LoadingState';
import styles from './DisponibilidadePage.module.css';

type Dia = { active: boolean; ini: string; fim: string };
const DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function minToTime(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function DisponibilidadePage() {
  const { token, role, usuarioId } = useAuth();
  const owner = role === 'OWNER';

  const [barbeiros, setBarbeiros] = useState<UsuarioBarbeiro[]>([]);
  const [barbeirosLoading, setBarbeirosLoading] = useState(() => owner && Boolean(token));
  const [selectedUser, setSelectedUser] = useState<string>('');

  const targetUserId = owner ? (selectedUser || '') : (usuarioId || '');

  const [dias, setDias] = useState<Dia[]>(
    () =>
      Array.from({ length: 7 }, () => ({
        active: false,
        ini: '09:00',
        fim: '18:00',
      })) as Dia[],
  );

  const [bloqueios, setBloqueios] = useState<BloqueioAgenda[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [bData, setBData] = useState(() => new Date().toISOString().slice(0, 10));
  const [bIni, setBIni] = useState('12:00');
  const [bFim, setBFim] = useState('13:00');
  const [bMotivo, setBMotivo] = useState('');
  const [livres, setLivres] = useState<string[]>([]);
  const [livresLoading, setLivresLoading] = useState(false);

  const bloqueiosDoDia = useMemo(() => {
    const dia = bData;
    const list = bloqueios.filter((b) => b.inicio.slice(0, 10) === dia);
    return [...list].sort((a, b) => new Date(a.inicio).getTime() - new Date(b.inicio).getTime());
  }, [bloqueios, bData]);

  useEffect(() => {
    if (!token || !owner) {
      setBarbeirosLoading(false);
      return;
    }
    let ok = true;
    setBarbeirosLoading(true);
    void (async () => {
      try {
        const u = await listUsuarios(token);
        if (!ok) return;
        const list = u.filter((x) => x.ativo);
        setBarbeiros(list);
        if (!selectedUser && list.length) setSelectedUser(list[0].id);
      } catch {
        if (!ok) return;
        setBarbeiros([]);
      } finally {
        if (ok) setBarbeirosLoading(false);
      }
    })();
    return () => {
      ok = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, owner]);

  const canLoad = Boolean(token) && Boolean(targetUserId);

  useEffect(() => {
    if (!canLoad) {
      setLoading(false);
      return;
    }
    let ok = true;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const data = await getDisponibilidade(token!, targetUserId);
        if (!ok) return;

        const nextDias = Array.from({ length: 7 }, () => ({
          active: false,
          ini: '09:00',
          fim: '18:00',
        })) as Dia[];

        for (const it of data.disponibilidade) {
          if (!it.ativo) continue;
          if (it.diaSemana < 0 || it.diaSemana > 6) continue;
          nextDias[it.diaSemana] = {
            active: true,
            ini: minToTime(it.inicioMin),
            fim: minToTime(it.fimMin),
          };
        }

        setDias(nextDias);
        setBloqueios(data.bloqueios);
      } catch (e) {
        if (!ok) return;
        setError(e instanceof Error ? e.message : 'Erro ao carregar');
      } finally {
        if (!ok) return;
        setLoading(false);
      }
    })();
    return () => {
      ok = false;
    };
  }, [canLoad, token, targetUserId]);

  const payload = useMemo(() => {
    const items = dias.map((d, idx) => ({
      diaSemana: idx,
      inicioMin: timeToMin(d.ini),
      fimMin: timeToMin(d.fim),
      ativo: d.active,
    }));
    return { items };
  }, [dias]);

  async function salvar() {
    if (!token || !targetUserId) return;
    setSaving(true);
    setError('');
    try {
      await saveDisponibilidade(token, targetUserId, payload);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  }

  async function addBloqueio() {
    if (!token || !targetUserId) return;
    setError('');
    const inicio = new Date(`${bData}T${bIni}:00`);
    const fim = new Date(`${bData}T${bFim}:00`);
    try {
      await createBloqueio(token, targetUserId, {
        inicio: inicio.toISOString(),
        fim: fim.toISOString(),
        motivo: bMotivo.trim() || undefined,
      });
      const data = await getDisponibilidade(token, targetUserId);
      setBloqueios(data.bloqueios);
      setBMotivo('');
      void loadLivres();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao bloquear');
    }
  }

  async function removeBloq(id: string) {
    if (!token || !targetUserId) return;
    setError('');
    try {
      await deleteBloqueio(token, targetUserId, id);
      setBloqueios((cur) => cur.filter((b) => b.id !== id));
      void loadLivres();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao remover bloqueio');
    }
  }

  async function loadLivres() {
    if (!token || !targetUserId) return;
    setLivresLoading(true);
    try {
      const r = await horariosLivres(token, targetUserId, bData, 30);
      setLivres(r.horarios);
    } catch {
      setLivres([]);
    } finally {
      setLivresLoading(false);
    }
  }

  useEffect(() => {
    if (!token || !targetUserId) return;
    void loadLivres();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, targetUserId, bData]);

  async function bloquearSlot(iso: string) {
    if (!token || !targetUserId) return;
    setError('');
    const ini = new Date(iso);
    const fim = new Date(ini.getTime() + 30 * 60_000);
    try {
      await createBloqueio(token, targetUserId, { inicio: ini.toISOString(), fim: fim.toISOString(), motivo: 'Bloqueado' });
      const data = await getDisponibilidade(token, targetUserId);
      setBloqueios(data.bloqueios);
      void loadLivres();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao bloquear horário');
    }
  }

  return (
    <div>
      <div className={styles.top}>
        <div>
          <h2 style={{ margin: 0 }}>Disponibilidade</h2>
          <p className="caption">Defina quando você atende e bloqueie pausas/folgas. O link público respeita isso.</p>
        </div>
        {owner ? (
          <select
            className={styles.select}
            value={selectedUser}
            onChange={(e) => setSelectedUser(e.target.value)}
            disabled={barbeirosLoading}
            aria-busy={barbeirosLoading}
          >
            {barbeiros.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nome}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {error ? <p className={styles.err}>{error}</p> : null}

      {loading || (owner && barbeirosLoading) ? (
        <LoadingState
          block
          label={owner && barbeirosLoading && !loading ? 'Carregando equipe…' : 'Carregando disponibilidade…'}
        />
      ) : (
        <>
          <Card>
            <h3 className={styles.h3}>Semana</h3>
            <div className={styles.week}>
              {dias.map((d, idx) => (
                <div key={idx} className={styles.dayRow}>
                  <label className={styles.dayName}>
                    <input
                      type="checkbox"
                      checked={d.active}
                      onChange={(e) =>
                        setDias((cur) => cur.map((x, i) => (i === idx ? { ...x, active: e.target.checked } : x)))
                      }
                    />
                    <span>{DIAS[idx]}</span>
                  </label>
                  <input
                    type="time"
                    className={styles.time}
                    value={d.ini}
                    disabled={!d.active}
                    onChange={(e) =>
                      setDias((cur) => cur.map((x, i) => (i === idx ? { ...x, ini: e.target.value } : x)))
                    }
                  />
                  <span className={styles.sep}>–</span>
                  <input
                    type="time"
                    className={styles.time}
                    value={d.fim}
                    disabled={!d.active}
                    onChange={(e) =>
                      setDias((cur) => cur.map((x, i) => (i === idx ? { ...x, fim: e.target.value } : x)))
                    }
                  />
                </div>
              ))}
            </div>
            <Button onClick={() => void salvar()} disabled={saving || !targetUserId}>
              {saving ? 'Salvando…' : 'Salvar disponibilidade'}
            </Button>
          </Card>

          <Card className={styles.blockCard}>
            <h3 className={styles.h3}>Bloqueios (pausa/folga)</h3>
            <div className={styles.blockForm}>
              <input className={styles.input} type="date" value={bData} onChange={(e) => setBData(e.target.value)} />
              <input className={styles.time} type="time" value={bIni} onChange={(e) => setBIni(e.target.value)} />
              <input className={styles.time} type="time" value={bFim} onChange={(e) => setBFim(e.target.value)} />
              <input
                className={styles.input}
                type="text"
                placeholder="Motivo (opcional)"
                value={bMotivo}
                onChange={(e) => setBMotivo(e.target.value)}
              />
              <Button variant="secondary" onClick={() => void addBloqueio()} disabled={!targetUserId}>
                Bloquear
              </Button>
            </div>

            <div className={styles.freeBox}>
              <div className={styles.freeHead}>
                <strong>Horários livres em {bData}</strong>
                <Button variant="ghost" onClick={() => void loadLivres()} disabled={!targetUserId || livresLoading}>
                  {livresLoading ? 'Atualizando…' : 'Atualizar'}
                </Button>
              </div>
              {livresLoading ? (
                <p className="body-md">Carregando horários…</p>
              ) : livres.length === 0 ? (
                <p className="body-md">Nenhum horário livre (ou dia sem disponibilidade).</p>
              ) : (
                <div className={styles.freeGrid}>
                  {livres.slice(0, 48).map((iso) => (
                    <button key={iso} type="button" className={styles.slotBtn} onClick={() => void bloquearSlot(iso)}>
                      {new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </button>
                  ))}
                </div>
              )}
              <p className="caption" style={{ margin: '8px 0 0' }}>
                Toque em um horário para bloquear 30 min.
              </p>

              {bloqueiosDoDia.length ? (
                <div className={styles.blockedBox}>
                  <div className={styles.blockedHead}>
                    <strong>Horários bloqueados em {bData}</strong>
                    <span className="caption">Toque para desbloquear</span>
                  </div>
                  <div className={styles.freeGrid}>
                    {bloqueiosDoDia.slice(0, 48).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className={`${styles.slotBtn} ${styles.slotBtnBlocked}`}
                        onClick={() => void removeBloq(b.id)}
                        title={b.motivo || 'Bloqueado'}
                      >
                        {new Date(b.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {bloqueios.length === 0 ? (
              <p className="body-md">Nenhum bloqueio cadastrado.</p>
            ) : (
              <ul className={styles.blockList}>
                {bloqueios.slice(0, 20).map((b) => (
                  <li key={b.id}>
                    <div className={styles.blockText}>
                      <strong>
                        {new Date(b.inicio).toLocaleString('pt-BR')} → {new Date(b.fim).toLocaleString('pt-BR')}
                      </strong>
                      <span className="caption">{b.motivo || '—'}</span>
                    </div>
                    <Button variant="danger" onClick={() => void removeBloq(b.id)}>
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

