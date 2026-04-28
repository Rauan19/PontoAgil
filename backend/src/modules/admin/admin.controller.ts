import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AdminJwtAuthGuard } from '../../common/guards/admin-jwt-auth.guard';
import { AdminService } from './admin.service';
import { ListTenantsQueryDto } from './dto/list-tenants-query.dto';
import { UpdateTenantStatusDto } from './dto/update-tenant-status.dto';

@Controller('admin')
@UseGuards(AdminJwtAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('tenants')
  listTenants(@Query() q: ListTenantsQueryDto) {
    return this.adminService.listTenants(q);
  }

  @Get('tenants/:id')
  getTenant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.getTenantAdmin(id);
  }

  @Patch('tenants/:id/status')
  updateTenantStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateTenantStatusDto,
  ) {
    return this.adminService.updateTenantStatus(id, dto);
  }
}
