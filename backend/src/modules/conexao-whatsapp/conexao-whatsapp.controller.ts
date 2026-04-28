import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { TenantId } from '../../common/decorators/tenant.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { TenantGuard } from '../../common/guards/tenant.guard';
import { StartConnectionDto } from './dto/start-connection.dto';
import { PairingCodeDto } from './dto/pairing-code.dto';
import { ConexaoWhatsappService } from './conexao-whatsapp.service';

@Controller('conexao-whatsapp')
@UseGuards(JwtAuthGuard, TenantGuard)
export class ConexaoWhatsappController {
  constructor(private readonly service: ConexaoWhatsappService) {}

  @Get('me')
  getMe(@TenantId() tenantId: string, @CurrentUser() user: JwtUsuarioPayload) {
    return this.service.getMyStatus(tenantId, user);
  }

  @Post('me/start')
  startMe(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Body() _dto: StartConnectionDto,
  ) {
    return this.service.startMyConnection(tenantId, user);
  }

  @Delete('me')
  disconnectMe(@TenantId() tenantId: string, @CurrentUser() user: JwtUsuarioPayload) {
    return this.service.disconnectMyConnection(tenantId, user);
  }

  @Post('me/pairing-code')
  pairingCode(
    @TenantId() tenantId: string,
    @CurrentUser() user: JwtUsuarioPayload,
    @Body() dto: PairingCodeDto,
  ) {
    return this.service.pairingCodeMe(tenantId, user, dto.phoneNumber);
  }
}

