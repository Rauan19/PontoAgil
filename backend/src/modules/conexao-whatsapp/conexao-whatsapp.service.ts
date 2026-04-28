import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { WhatsAppConnection } from './whatsapp-connection.entity';
import { ConexaoWhatsappSession } from './conexao-whatsapp.session';

@Injectable()
export class ConexaoWhatsappService {
  constructor(
    @InjectRepository(WhatsAppConnection)
    private readonly repo: Repository<WhatsAppConnection>,
    private readonly session: ConexaoWhatsappSession,
  ) {}

  async getMyStatus(tenantId: string, user: JwtUsuarioPayload) {
    const usuarioId = user.usuarioId;
    const it = await this.repo.findOne({
      where: { tenant: { id: tenantId } as any, usuario: { id: usuarioId } as any } as any,
      relations: { tenant: true, usuario: true } as any,
    });

    if (!it) {
      return { status: 'DISCONNECTED' as const, phoneNumber: null, waId: null, qrCode: null, lastError: null };
    }

    const qrPng = it.qrCode ? await this.session.qrPngDataUrl(it.qrCode) : null;
    return {
      status: it.status,
      phoneNumber: it.phoneNumber,
      waId: it.waId,
      qrCode: it.qrCode,
      qrPng,
      lastError: it.lastError,
    };
  }

  async startMyConnection(tenantId: string, user: JwtUsuarioPayload) {
    const usuarioId = user.usuarioId;
    await this.session.ensureStarted(tenantId, usuarioId);
    return this.getMyStatus(tenantId, user);
  }

  async disconnectMyConnection(tenantId: string, user: JwtUsuarioPayload) {
    const usuarioId = user.usuarioId;
    const it = await this.repo.findOne({
      where: { tenant: { id: tenantId } as any, usuario: { id: usuarioId } as any } as any,
      relations: { tenant: true, usuario: true } as any,
    });
    if (!it) throw new NotFoundException('Conexão não encontrada');

    await this.session.disconnect(tenantId, usuarioId, true);
    it.status = 'DISCONNECTED';
    it.qrCode = null;
    it.lastError = null;
    await this.repo.save(it);
    return this.getMyStatus(tenantId, user);
  }

  async pairingCodeMe(tenantId: string, user: JwtUsuarioPayload, phoneNumber: string) {
    const usuarioId = user.usuarioId;
    try {
      const code = await this.session.requestPairingCode(tenantId, usuarioId, phoneNumber);
      return { pairingCode: code };
    } catch (e) {
      throw new BadRequestException(
        e instanceof Error ? e.message : 'Não foi possível gerar o código agora. Tente novamente.',
      );
    }
  }
}

