import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  CurrentUser,
  JwtUsuarioPayload,
} from '../../common/decorators/current-user.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { CreateBloqueioDto } from './dto/create-bloqueio.dto';
import { SaveDisponibilidadeDto } from './dto/save-disponibilidade.dto';
import { DisponibilidadeService } from './disponibilidade.service';

@Controller('disponibilidade')
@UseGuards(JwtAuthGuard, TenantGuard)
export class DisponibilidadeController {
  constructor(private readonly disponibilidadeService: DisponibilidadeService) {}

  @Get(':usuarioId')
  get(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string,
  ) {
    return this.disponibilidadeService.get(tenantId, user, usuarioId);
  }

  @Put(':usuarioId')
  save(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string,
    @Body() dto: SaveDisponibilidadeDto,
  ) {
    return this.disponibilidadeService.saveDisponibilidade(tenantId, user, usuarioId, dto);
  }

  @Post(':usuarioId/bloqueios')
  createBloqueio(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string,
    @Body() dto: CreateBloqueioDto,
  ) {
    return this.disponibilidadeService.createBloqueio(tenantId, user, usuarioId, dto);
  }

  @Delete(':usuarioId/bloqueios/:id')
  deleteBloqueio(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.disponibilidadeService.deleteBloqueio(tenantId, user, usuarioId, id);
  }

  @Get(':usuarioId/horarios-livres')
  horariosLivres(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Param('usuarioId', ParseUUIDPipe) usuarioId: string,
    @Query('data') data: string,
    @Query('duracaoMin') duracaoMin?: string,
  ) {
    const dur = duracaoMin ? Number(duracaoMin) : 30;
    return this.disponibilidadeService.horariosLivresNoDia(tenantId, user, usuarioId, data, dur);
  }
}

