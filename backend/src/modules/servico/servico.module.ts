import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantModule } from '../tenant/tenant.module';
import { Servico } from './servico.entity';
import { ServicoController } from './servico.controller';
import { ServicoService } from './servico.service';

@Module({
  imports: [TypeOrmModule.forFeature([Servico]), TenantModule],
  controllers: [ServicoController],
  providers: [ServicoService],
  exports: [ServicoService],
})
export class ServicoModule {}
