import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtUsuarioPayload,
} from '../../common/decorators/current-user.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { Role } from '../../common/enums/role.enum';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { AgendamentoService } from './agendamento.service';
import { CreateAgendamentoDto } from './dto/create-agendamento.dto';
import { ListAgendamentosQueryDto } from './dto/list-agendamentos-query.dto';
import { CancelClienteDto } from './dto/cancel-cliente.dto';
import { UpdateStatusDto } from './dto/update-status.dto';

@Controller('agendamentos')
@UseGuards(JwtAuthGuard, TenantGuard)
export class AgendamentoController {
  constructor(private readonly agendamentoService: AgendamentoService) {}

  @Get('resumo')
  resumo(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Query() q: ListAgendamentosQueryDto,
  ) {
    return this.agendamentoService.resumo(tenantId, user, q);
  }

  @Get('resumo-equipe')
  @UseGuards(RolesGuard)
  @Roles(Role.OWNER)
  resumoEquipe(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Query() q: ListAgendamentosQueryDto,
  ) {
    return this.agendamentoService.resumoEquipe(tenantId, user, q);
  }

  @Get()
  list(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Query() q: ListAgendamentosQueryDto,
  ) {
    return this.agendamentoService.list(tenantId, user, q);
  }

  @Post()
  create(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Body() dto: CreateAgendamentoDto,
  ) {
    return this.agendamentoService.createInterno(tenantId, user, dto);
  }

  @Patch(':id/status')
  updateStatus(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() user: JwtUsuarioPayload,
  ) {
    return this.agendamentoService.updateStatus(tenantId, id, dto, user);
  }

  /** Cliente cancela o próprio agendamento; motivo opcional (visível para a equipe). */
  @Patch(':id/cancelamento-cliente')
  cancelamentoCliente(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelClienteDto,
    @CurrentUser() user: JwtUsuarioPayload,
  ) {
    return this.agendamentoService.cancelarCliente(tenantId, id, user, dto);
  }

  @Delete(':id')
  remove(
    @TenantId() tenantId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtUsuarioPayload,
  ) {
    return this.agendamentoService.cancelar(tenantId, id, user);
  }
}
