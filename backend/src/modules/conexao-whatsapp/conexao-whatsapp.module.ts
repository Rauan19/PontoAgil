import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantModule } from '../tenant/tenant.module';
import { ConexaoWhatsappController } from './conexao-whatsapp.controller';
import { ConexaoWhatsappService } from './conexao-whatsapp.service';
import { ConexaoWhatsappSession } from './conexao-whatsapp.session';
import { WhatsAppConnection } from './whatsapp-connection.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WhatsAppConnection]), TenantModule],
  controllers: [ConexaoWhatsappController],
  providers: [ConexaoWhatsappService, ConexaoWhatsappSession],
  exports: [ConexaoWhatsappSession],
})
export class ConexaoWhatsappModule {}

