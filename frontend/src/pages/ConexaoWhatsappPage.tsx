import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { LoadingState } from '@/components/LoadingState';
import {
  disconnectConexaoWhatsappMe,
  getConexaoWhatsappMe,
  pairingCodeConexaoWhatsappMe,
  startConexaoWhatsappMe,
  type ConexaoWhatsappStatus,
} from '@/api/conexao-whatsapp';
import styles from './ConexaoWhatsappPage.module.css';

function badgeTone(st: ConexaoWhatsappStatus['status']): 'ok' | 'warn' | 'err' {
  if (st === 'CONNECTED') return 'ok';
  if (st === 'ERROR') return 'err';
  return 'warn';
}

function statusLabel(st: ConexaoWhatsappStatus['status']): string {
  if (st === 'CONNECTED') return 'Conectado';
  if (st === 'PENDING_QR') return 'Aguardando QR';
  if (st === 'ERROR') return 'Erro';
  return 'Desconectado';
}

export function ConexaoWhatsappPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState<ConexaoWhatsappStatus | null>(null);
  const [pairPhone, setPairPhone] = useState('');
  const [pairCode, setPairCode] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [startBusy, setStartBusy] = useState(false);
  const [disconnectBusy, setDisconnectBusy] = useState(false);
  const [pairBusy, setPairBusy] = useState(false);
  const aliveRef = useRef(true);

  const tone = useMemo(() => badgeTone(data?.status ?? 'DISCONNECTED'), [data?.status]);

  function sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function refresh(opts?: { silent?: boolean }) {
    if (!token) return;
    const silent = Boolean(opts?.silent);
    if (!silent) setRefreshing(true);
    try {
      setError('');
      const r = await getConexaoWhatsappMe(token);
      setData(r);
      if (r.status === 'CONNECTED') setError('');
    } catch (e) {
      if (!silent) {
        setError(e instanceof Error ? e.message : 'Erro ao atualizar');
      }
    } finally {
      if (!silent) setRefreshing(false);
    }
  }

  useEffect(() => {
    if (!token) return;
    let ok = true;
    aliveRef.current = true;
    setLoading(true);
    void (async () => {
      try {
        const r = await getConexaoWhatsappMe(token);
        if (ok) setData(r);
      } catch (e) {
        if (ok) setError(e instanceof Error ? e.message : 'Erro ao carregar conexão');
      } finally {
        if (ok) setLoading(false);
      }
    })();
    return () => {
      ok = false;
      aliveRef.current = false;
    };
  }, [token]);

  // Enquanto estiver aguardando QR, auto-atualiza (evita F5).
  useEffect(() => {
    if (!token) return;
    if (data?.status !== 'PENDING_QR') return;
    const t = setInterval(() => {
      void refresh({ silent: true });
    }, 1200);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, data?.status]);

  async function start() {
    if (!token) return;
    setError('');
    setStartBusy(true);
    try {
      const r = await startConexaoWhatsappMe(token);
      setData(r);

      // O Baileys pode levar um instante até gravar o QR no backend.
      // Faz polling curto para aparecer sem precisar refresh manual.
      for (let i = 0; i < 10; i += 1) {
        if (!aliveRef.current) return;
        await sleep(700);
        let cur: ConexaoWhatsappStatus | null = null;
        try {
          cur = await getConexaoWhatsappMe(token);
        } catch {
          cur = null;
        }
        if (!aliveRef.current) return;
        if (cur) {
          setData(cur);
          if (cur.status === 'CONNECTED') setError('');
          if (cur.qrPng || cur.status === 'CONNECTED' || cur.status === 'ERROR') break;
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao iniciar conexão');
    } finally {
      setStartBusy(false);
    }
  }

  async function disconnect() {
    if (!token) return;
    setError('');
    setDisconnectBusy(true);
    try {
      const r = await disconnectConexaoWhatsappMe(token);
      setData(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao desconectar');
    } finally {
      setDisconnectBusy(false);
    }
  }

  async function genPairingCode() {
    if (!token) return;
    setError('');
    setPairCode(null);
    setPairBusy(true);
    try {
      const r = await pairingCodeConexaoWhatsappMe(token, pairPhone.trim());
      setPairCode(r.pairingCode);
      // status pode mudar depois disso, então dá um refresh
      void refresh({ silent: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao gerar código');
    } finally {
      setPairBusy(false);
    }
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.lead}>
        <div>
          <h2 style={{ margin: 0 }}>Conexão WhatsApp</h2>
          <p className="caption">
            Conecte seu WhatsApp para receber e gerenciar mensagens/avisos por aqui.
          </p>
        </div>
        <div className={styles.actions}>
          <Button variant="ghost" onClick={() => void refresh()} disabled={!token || loading || refreshing}>
            {refreshing ? 'Atualizando…' : 'Atualizar'}
          </Button>
        </div>
      </div>

      {loading ? (
        <LoadingState block label="Carregando conexão…" />
      ) : (
        <Card>
          <div className={styles.statusRow}>
            <span
              className={`${styles.badge} ${
                tone === 'ok' ? styles.badge_ok : tone === 'err' ? styles.badge_err : styles.badge_warn
              }`}
            >
              <span className={styles.badgeDot} aria-hidden /> {statusLabel(data?.status ?? 'DISCONNECTED')}
            </span>

            <div className={styles.actions}>
              <Button
                onClick={() => void start()}
                disabled={!token || startBusy || data?.status === 'CONNECTED'}
              >
                {startBusy ? 'Conectando…' : 'Conectar'}
              </Button>
              <Button
                variant="secondary"
                onClick={() => void disconnect()}
                disabled={
                  !token ||
                  disconnectBusy ||
                  (data?.status ?? 'DISCONNECTED') === 'DISCONNECTED'
                }
              >
                {disconnectBusy ? 'Desconectando…' : 'Desconectar'}
              </Button>
            </div>
          </div>

          {startBusy ? <LoadingState compact label="Preparando conexão e QR…" /> : null}

          {data?.status !== 'CONNECTED' && error ? <p className={styles.err}>{error}</p> : null}
          {data?.status === 'ERROR' && data.lastError ? <p className={styles.err}>{data.lastError}</p> : null}

          {data?.status === 'PENDING_QR' ? (
            <div className={styles.qrBox}>
              <strong>QR Code</strong>
              <p className="caption" style={{ margin: 0 }}>
                Abra o WhatsApp no celular → Aparelhos conectados → Conectar um aparelho e aponte a câmera.
              </p>
              {data.qrPng ? (
                <img src={data.qrPng} alt="QR Code do WhatsApp" style={{ width: 260, height: 260 }} />
              ) : (
                <div className={styles.qrCode}>{data.qrCode || '—'}</div>
              )}
            </div>
          ) : null}

          <div className={styles.qrBox} style={{ marginTop: 12 }}>
            <strong>Código de pareamento (recomendado)</strong>
            <p className="caption" style={{ margin: 0 }}>
              WhatsApp → Aparelhos conectados → Conectar com número de telefone. Informe seu número e gere o código.
            </p>
            <div className={styles.actions}>
              <input
                value={pairPhone}
                onChange={(e) => setPairPhone(e.target.value)}
                placeholder="55DDDNUMERO (ex.: 5575999999999)"
                style={{
                  minHeight: 40,
                  padding: '0 12px',
                  borderRadius: 12,
                  border: '1px solid var(--color-border)',
                  background: '#fff',
                  width: 260,
                }}
              />
              <Button
                variant="secondary"
                onClick={() => void genPairingCode()}
                disabled={!token || pairBusy || pairPhone.trim().length < 10}
              >
                {pairBusy ? 'Gerando…' : 'Gerar código'}
              </Button>
            </div>
            {pairBusy ? <LoadingState compact label="Gerando código de pareamento…" /> : null}
            {pairCode ? <div className={styles.qrCode}>{pairCode}</div> : null}
          </div>

          {data?.status === 'CONNECTED' ? (
            <p className="body-md" style={{ margin: '10px 0 0' }}>
              Conectado{data.phoneNumber ? `: ${data.phoneNumber}` : ''}.
            </p>
          ) : null}
        </Card>
      )}
    </div>
  );
}

