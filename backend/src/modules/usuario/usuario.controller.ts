import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtUsuarioPayload,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { UsuarioService } from './usuario.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, TenantGuard, RolesGuard)
@Roles(Role.OWNER, Role.BARBEIRO)
export class UsuarioController {
  constructor(private readonly usuarioService: UsuarioService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.usuarioService.listAtivos(tenantId);
  }

  @Post()
  create(@TenantId() tenantId: string, @Body() dto: CreateUsuarioDto) {
    return this.usuarioService.create(tenantId, dto);
  }

  @Patch(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUsuarioDto,
    @CurrentUser() user: JwtUsuarioPayload,
  ) {
    return this.usuarioService.update(tenantId, id, dto, user);
  }

  @Delete(':id')
  remove(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUsuarioPayload,
  ) {
    return this.usuarioService.softDelete(tenantId, id, user);
  }
}
