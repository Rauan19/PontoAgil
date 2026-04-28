import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { SkipTrialCheck } from '../../common/decorators/skip-trial-check.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { Role } from '../../common/enums/role.enum';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { TenantService } from './tenant.service';

@Controller('tenant')
@SkipTrialCheck()
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get()
  @Roles(Role.OWNER, Role.BARBEIRO)
  getMe(@TenantId() tenantId: string) {
    return this.tenantService.getByIdForTenant(tenantId);
  }

  @Patch()
  @Roles(Role.OWNER)
  update(@TenantId() tenantId: string, @Body() dto: UpdateTenantDto) {
    return this.tenantService.updateTenant(tenantId, dto);
  }
}
