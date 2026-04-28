import makeWASocket, {
  Browsers,
  type ConnectionState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from '@whiskeysockets/baileys';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as path from 'path';
import * as fs from 'fs';
import * as QRCode from 'qrcode';
import { WhatsAppConnection } from './whatsapp-connection.entity';

type Key = `${string}:${string}`; // tenantId:usuarioId

@Injectable()
export class ConexaoWhatsappSession {
  private readonly log = new Logger(ConexaoWhatsappSession.name);
  private readonly sockets = new Map<Key, WASocket>();
  private readonly starting = new Map<Key, Promise<void>>();
  private readonly restartAttempts = new Map<Key, number>();
  private readonly restartTimer = new Map<Key, NodeJS.Timeout>();
  /** Evita auto-restart quando encerramos o socket manualmente (ex.: retry de pairing). */
  private readonly manualDisconnect = new Set<Key>();
  private readonly outbox = new Map<Key, { jid: string; text: string }[]>();

  constructor(
    @InjectRepository(WhatsAppConnection)
    private readonly repo: Repository<WhatsAppConnection>,
  ) {}

  private key(tenantId: string, usuarioId: string): Key {
    return `${tenantId}:${usuarioId}`;
  }

  private sessionDir(tenantId: string, usuarioId: string): string {
    return path.resolve(process.cwd(), '.wa-sessions', tenantId, usuarioId);
  }

  private clearRestartTimer(k: Key) {
    const t = this.restartTimer.get(k);
    if (t) clearTimeout(t);
    this.restartTimer.delete(k);
  }

  async ensureStarted(tenantId: string, usuarioId: string): Promise<void> {
    const k = this.key(tenantId, usuarioId);
    if (this.sockets.has(k)) return;

    const existing = this.starting.get(k);
    if (existing) {
      await existing;
      return;
    }

    const startPromise = (async () => {
      const dir = this.sessionDir(tenantId, usuarioId);
      fs.mkdirSync(dir, { recursive: true });

      const { state, saveCreds } = await useMultiFileAuthState(dir);
      const { version } = await fetchLatestBaileysVersion();

      // Evita múltiplos timers/restarts concorrendo com um start manual.
      this.clearRestartTimer(k);

      const sock = makeWASocket({
        version,
        auth: state,
        browser: Browsers.ubuntu('BarberAgil'),
        generateHighQualityLinkPreview: false,
      });

      this.sockets.set(k, sock);
      this.restartAttempts.set(k, 0);

      sock.ev.on('creds.update', saveCreds);

      sock.ev.on('connection.update', async (u: Partial<ConnectionState>) => {
        try {
          const it = await this.getOrCreateRow(tenantId, usuarioId);
          it.lastSeenAt = new Date();

          if (u.qr) {
            it.status = 'PENDING_QR';
            it.qrCode = u.qr;
            it.lastError = null;
            await this.repo.save(it);
          }

          if (u.connection === 'open') {
            it.status = 'CONNECTED';
            it.qrCode = null;
            it.lastError = null;
            const id = sock.user?.id ?? null;
            it.waId = id;
            it.phoneNumber = id ? id.split(':')[0] : null;
            await this.repo.save(it);
            this.restartAttempts.set(k, 0);
            this.clearRestartTimer(k);

            // Flush da fila pendente (mensagens criadas enquanto desconectado).
            const pending = this.outbox.get(k) ?? [];
            if (pending.length) {
              this.outbox.set(k, []);
              for (const m of pending) {
                try {
                  await sock.sendMessage(m.jid, { text: m.text });
                } catch (e) {
                  this.log.warn(`Falha ao flush WhatsApp (${k}): ${String(e)}`);
                }
              }
            }
          }

          if (u.connection === 'close') {
            const boom = u.lastDisconnect?.error as any;
            const code = boom?.output?.statusCode;
            const reason = code ? Number(code) : undefined;
            const boomMsg = typeof boom?.message === 'string' ? boom.message : undefined;

            const shouldLogout = reason === DisconnectReason.loggedOut;
            const manual = this.manualDisconnect.has(k);

            if (manual) {
              // Encerramento iniciado por `disconnect()` (ex.: retry de pairing / ação do usuário).
              // Não força `ERROR` aqui — o service pode persistir o estado final.
              if (shouldLogout) {
                it.status = 'DISCONNECTED';
                it.lastError = null;
              }
              it.qrCode = null;
              await this.repo.save(it);
              this.manualDisconnect.delete(k);
            } else {
              it.status = shouldLogout ? 'DISCONNECTED' : 'ERROR';
              it.lastError = shouldLogout
                ? null
                : `Conexão caiu (${reason ?? 'desconhecido'}${boomMsg ? ` — ${boomMsg}` : ''}). Reiniciando…`;
              it.qrCode = null;
              await this.repo.save(it);
            }

            // `disconnect()` pode remover o socket do map antes do evento `close` chegar.
            if (this.sockets.get(k) === sock) this.sockets.delete(k);

            // Auto-restart para erros transitórios (ex.: stream error 515).
            if (!shouldLogout && !manual) {
              const tries = (this.restartAttempts.get(k) ?? 0) + 1;
              this.restartAttempts.set(k, tries);
              const waitMs = Math.min(30_000, 1500 * tries);
              this.clearRestartTimer(k);
              const timer = setTimeout(() => {
                this.restartTimer.delete(k);
                void this.ensureStarted(tenantId, usuarioId);
              }, waitMs);
              this.restartTimer.set(k, timer);
            }
          }
        } catch (e) {
          this.log.warn(`Falha ao atualizar status: ${String(e)}`);
        }
      });
    })()
      .finally(() => {
        this.starting.delete(k);
      });

    this.starting.set(k, startPromise);
    await startPromise;
  }

  async disconnect(tenantId: string, usuarioId: string, wipeAuth = false): Promise<void> {
    const k = this.key(tenantId, usuarioId);
    this.clearRestartTimer(k);
    const sock = this.sockets.get(k);
    if (sock) {
      try {
        this.manualDisconnect.add(k);
        sock.end(undefined);
      } catch {
        /* ignore */
      }
      this.sockets.delete(k);
    }

    if (wipeAuth) {
      const dir = this.sessionDir(tenantId, usuarioId);
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {
        /* ignore */
      }
    }

    // Fallback: se por algum motivo o evento `close` não chegar, não deixa a flag presa.
    setTimeout(() => this.manualDisconnect.delete(k), 5000);
  }

  async qrPngDataUrl(qr: string): Promise<string> {
    return QRCode.toDataURL(qr, { margin: 1, width: 320 });
  }

  private normalizePhone(raw: string): string {
    let digits = String(raw || '').replace(/\D/g, '');
    // Normalização BR: se vier sem DDI, prefixa 55.
    // 10 = DDD + número (antigo), 11 = DDD + 9 dígitos (celular).
    if (digits.length === 10 || digits.length === 11) digits = `55${digits}`;
    return digits;
  }

  private toJid(rawPhone: string): string | null {
    const digits = this.normalizePhone(rawPhone);
    if (digits.length < 12) return null;
    return `${digits}@s.whatsapp.net`;
  }

  normalizeForPairing(rawPhone: string): string {
    // Baileys espera número com DDI e só dígitos (ex.: 55DDDNUMERO)
    return this.normalizePhone(rawPhone);
  }

  private myJid(sockUserId: string): string | null {
    // Ex.: "557598797678:4@s.whatsapp.net" -> "557598797678@s.whatsapp.net"
    const base = String(sockUserId || '').split('@')[0] || '';
    const phone = base.split(':')[0] || '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 12) return null;
    return `${digits}@s.whatsapp.net`;
  }

  /**
   * Envia mensagem usando a sessão do usuário (barbeiro) conectado.
   * Se não estiver conectado ainda, tenta iniciar e retorna false.
   */
  async sendText(tenantId: string, usuarioId: string, toPhone: string, text: string): Promise<boolean> {
    await this.ensureStarted(tenantId, usuarioId);
    const sock = this.sockets.get(this.key(tenantId, usuarioId));
    const k = this.key(tenantId, usuarioId);
    if (!sock) return false;

    try {
      const toDigits = this.normalizePhone(toPhone);
      const myJid = sock.user?.id ? this.myJid(sock.user.id) : null;
      const myDigits = myJid ? myJid.split('@')[0] : null;
      const jid = myDigits && myDigits === toDigits ? sock.user!.id : this.toJid(toPhone);
      if (!jid) return false;

      // Se ainda não conectou, enfileira para enviar quando abrir.
      if (!sock.user?.id) {
        const list = this.outbox.get(k) ?? [];
        list.push({ jid, text });
        this.outbox.set(k, list);
        return false;
      }

      await sock.sendMessage(jid, { text });
      return true;
    } catch (e) {
      this.log.warn(`Falha ao enviar WhatsApp (${tenantId}:${usuarioId}): ${String(e)}`);
      return false;
    }
  }

  async requestPairingCode(tenantId: string, usuarioId: string, phoneNumber: string): Promise<string> {
    const phone = this.normalizeForPairing(phoneNumber);
    const k = this.key(tenantId, usuarioId);

    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    // Em algumas máquinas/redes, o socket ainda está fechando/abrindo quando pede o código.
    // Faz algumas tentativas com reinício leve.
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await this.ensureStarted(tenantId, usuarioId);
      const sock = this.sockets.get(k);
      if (!sock) throw new Error('Socket não iniciado');

      // Doc Baileys: pairing code só faz sentido antes do registro completo.
      if (sock.authState.creds.registered) {
        throw new Error('Esta sessão já está registrada. Use QR ou desconecte e apague a sessão para parear de novo.');
      }

      try {
        // `requestPairingCode` envia IQ via websocket; precisa do socket aberto.
        await sock.waitForSocketOpen();
        return await sock.requestPairingCode(phone);
      } catch (e) {
        const msg = String(e);
        this.log.warn(`Pairing code falhou (tentativa ${attempt}/5): ${msg}`);

        // Se a conexão está fechada/instável, reinicia e tenta de novo.
        if (msg.includes('Connection Closed') || msg.includes('Connection Failure')) {
          await this.disconnect(tenantId, usuarioId, false);
          await sleep(800 * attempt);
          continue;
        }

        throw e;
      }
    }

    throw new Error('Não foi possível gerar o código agora. Tente novamente em alguns segundos.');
  }

  private async getOrCreateRow(tenantId: string, usuarioId: string): Promise<WhatsAppConnection> {
    let it = await this.repo.findOne({
      where: { tenant: { id: tenantId } as any, usuario: { id: usuarioId } as any } as any,
      relations: { tenant: true, usuario: true } as any,
    });
    if (!it) {
      it = this.repo.create({
        tenant: { id: tenantId } as any,
        usuario: { id: usuarioId } as any,
        status: 'DISCONNECTED',
        qrCode: null,
        lastError: null,
      });
      it = await this.repo.save(it);
    }
    return it;
  }
}

