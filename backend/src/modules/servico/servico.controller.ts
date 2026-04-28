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
import { Roles } from '../../common/decorators/roles.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CreateServicoDto } from './dto/create-servico.dto';
import { UpdateServicoDto } from './dto/update-servico.dto';
import { ServicoService } from './servico.service';

@Controller('servicos')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ServicoController {
  constructor(private readonly servicoService: ServicoService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.servicoService.listAtivos(tenantId);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.OWNER)
  create(@TenantId() tenantId: string, @Body() dto: CreateServicoDto) {
    return this.servicoService.create(tenantId, dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.OWNER)
  update(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateServicoDto,
  ) {
    return this.servicoService.update(tenantId, id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.OWNER)
  remove(@TenantId() tenantId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.servicoService.softDelete(tenantId, id);
  }
}
