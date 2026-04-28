import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agendamento } from '../agendamento/agendamento.entity';
import { TenantModule } from '../tenant/tenant.module';
import { Usuario } from '../usuario/usuario.entity';
import { Cliente } from './cliente.entity';
import { ClienteController } from './cliente.controller';
import { ClientePortalController } from './cliente-portal.controller';
import { ClienteService } from './cliente.service';

@Module({
  imports: [TypeOrmModule.forFeature([Cliente, Agendamento, Usuario]), TenantModule],
  controllers: [ClienteController, ClientePortalController],
  providers: [ClienteService],
  exports: [ClienteService],
})
export class ClienteModule {}
