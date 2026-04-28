import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agendamento } from '../agendamento/agendamento.entity';
import { TenantModule } from '../tenant/tenant.module';
import { BloqueioAgenda } from './bloqueio.entity';
import { DisponibilidadeBarbeiro } from './disponibilidade.entity';
import { DisponibilidadeController } from './disponibilidade.controller';
import { DisponibilidadeService } from './disponibilidade.service';

@Module({
  imports: [TypeOrmModule.forFeature([DisponibilidadeBarbeiro, BloqueioAgenda, Agendamento]), TenantModule],
  controllers: [DisponibilidadeController],
  providers: [DisponibilidadeService],
  exports: [DisponibilidadeService],
})
export class DisponibilidadeModule {}

