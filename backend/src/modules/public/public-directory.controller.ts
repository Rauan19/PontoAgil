import { Controller, Get, Query } from '@nestjs/common';
import { TenantService } from '../tenant/tenant.service';
import { PublicDirectoryQueryDto } from './dto/public-directory-query.dto';

/** Rotas públicas que não dependem de `:slug` na URL (evita conflito com `public/:slug`). */
@Controller('public/directory')
export class PublicDirectoryController {
  constructor(private readonly tenantService: TenantService) {}

  @Get('barbearias')
  buscarBarbearias(@Query() query: PublicDirectoryQueryDto) {
    return this.tenantService.buscarBarbeariasPublico(query.q);
  }
}
