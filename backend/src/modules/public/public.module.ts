import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agendamento } from '../agendamento/agendamento.entity';
import { AgendamentoModule } from '../agendamento/agendamento.module';
import { AuthModule } from '../auth/auth.module';
import { ClienteModule } from '../cliente/cliente.module';
import { BloqueioAgenda } from '../disponibilidade/bloqueio.entity';
import { DisponibilidadeBarbeiro } from '../disponibilidade/disponibilidade.entity';
import { Servico } from '../servico/servico.entity';
import { TenantModule } from '../tenant/tenant.module';
import { Usuario } from '../usuario/usuario.entity';
import { ConexaoWhatsappModule } from '../conexao-whatsapp/conexao-whatsapp.module';
import { PublicDirectoryController } from './public-directory.controller';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

@Module({
  imports: [
    AuthModule,
    TenantModule,
    ClienteModule,
    AgendamentoModule,
    ConexaoWhatsappModule,
    TypeOrmModule.forFeature([
      Usuario,
      Servico,
      Agendamento,
      DisponibilidadeBarbeiro,
      BloqueioAgenda,
    ]),
  ],
  controllers: [PublicDirectoryController, PublicController],
  providers: [PublicService],
})
export class PublicModule {}
