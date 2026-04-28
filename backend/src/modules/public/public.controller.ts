import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard';
import { HorariosDisponiveisQueryDto } from './dto/horarios-disponiveis-query.dto';
import { PublicAgendamentoDto } from './dto/public-agendamento.dto';
import { PublicService } from './public.service';

@Controller('public/:slug')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get()
  resumo(@Param('slug') slug: string) {
    return this.publicService.resumoBarbearia(slug);
  }

  @Get('servicos')
  servicos(@Param('slug') slug: string) {
    return this.publicService.listarServicos(slug);
  }

  @Get('barbeiros')
  barbeiros(@Param('slug') slug: string) {
    return this.publicService.listarBarbeiros(slug);
  }

  @Get('horarios-disponiveis')
  horarios(
    @Param('slug') slug: string,
    @Query() q: HorariosDisponiveisQueryDto,
  ) {
    return this.publicService.horariosDisponiveis(slug, q);
  }

  @Post('agendamentos')
  @UseGuards(OptionalJwtAuthGuard)
  agendar(
    @Param('slug') slug: string,
    @Body() dto: PublicAgendamentoDto,
    @Req() req: Request & { user?: JwtUsuarioPayload },
  ) {
    return this.publicService.criarAgendamento(slug, dto, req.user);
  }
}
