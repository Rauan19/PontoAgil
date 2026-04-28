import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cliente } from '../cliente/cliente.entity';
import { ConexaoWhatsappModule } from '../conexao-whatsapp/conexao-whatsapp.module';
import { Servico } from '../servico/servico.entity';
import { TenantModule } from '../tenant/tenant.module';
import { Usuario } from '../usuario/usuario.entity';
import { Agendamento } from './agendamento.entity';
import { AgendamentoController } from './agendamento.controller';
import { AgendamentoService } from './agendamento.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agendamento, Servico, Usuario, Cliente]),
    TenantModule,
    ConexaoWhatsappModule,
  ],
  controllers: [AgendamentoController],
  providers: [AgendamentoService],
  exports: [AgendamentoService],
})
export class AgendamentoModule {}
