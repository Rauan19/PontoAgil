import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TRIAL_DIAS } from '../constants/trial.constants';
import { Plano } from '../enums/plano.enum';
import { JwtUsuarioPayload } from '../decorators/current-user.decorator';
import { SKIP_TRIAL_CHECK_KEY } from '../decorators/skip-trial-check.decorator';
import { Tenant } from '../../modules/tenant/tenant.entity';

const TRIAL_EXPIRED_MSG = `Seu período de teste de ${TRIAL_DIAS} dias terminou. Acesse Planos ou Conta para falar com o suporte e continuar usando o sistema.`;

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const user = req.user as JwtUsuarioPayload;
    if (!user?.tenantId) {
      throw new ForbiddenException('Tenant não identificado no token.');
    }

    const skipTrial = this.reflector.getAllAndOverride<boolean>(SKIP_TRIAL_CHECK_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipTrial) {
      return true;
    }

    const tenant = await this.tenantRepo.findOne({
      where: { id: user.tenantId },
      select: ['id', 'plano', 'trialEndsAt', 'ativo'],
    });
    if (!tenant) {
      throw new ForbiddenException('Barbearia não encontrada.');
    }
    if (!tenant.ativo) {
      throw new ForbiddenException('Esta barbearia está desativada.');
    }

    if (tenant.plano === Plano.PRO) {
      return true;
    }
    if (!tenant.trialEndsAt) {
      return true;
    }
    if (new Date() > new Date(tenant.trialEndsAt)) {
      throw new ForbiddenException(TRIAL_EXPIRED_MSG);
    }

    return true;
  }
}
