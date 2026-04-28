import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import {
  CurrentUser,
  type JwtUsuarioPayload,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { UpdateClienteDto } from './dto/update-cliente.dto';
import { ClienteService } from './cliente.service';

@Controller('cliente')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(Role.CLIENTE)
export class ClientePortalController {
  constructor(private readonly clienteService: ClienteService) {}

  @Get('me')
  getMe(@CurrentUser() user: JwtUsuarioPayload) {
    return this.clienteService.getMePortal(user);
  }

  @Patch('me')
  updateMe(@CurrentUser() user: JwtUsuarioPayload, @Body() dto: UpdateClienteDto) {
    return this.clienteService.updateMePortal(user, dto);
  }
}
