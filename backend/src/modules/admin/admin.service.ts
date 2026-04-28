import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Agendamento } from '../agendamento/agendamento.entity';
import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from '../usuario/usuario.entity';
import { Admin } from './admin.entity';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ListTenantsQueryDto } from './dto/list-tenants-query.dto';
import { UpdateTenantStatusDto } from './dto/update-tenant-status.dto';

@Injectable()
export class AdminService {
  constructor(
    @InjectRepository(Admin)
    private readonly adminRepo: Repository<Admin>,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Agendamento)
    private readonly agendamentoRepo: Repository<Agendamento>,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: AdminLoginDto) {
    const admin = await this.adminRepo.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (!admin?.ativo) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }
    const ok = await bcrypt.compare(dto.senha, admin.senha);
    if (!ok) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }
    const token = this.jwtService.sign({
      sub: admin.id,
      isAdmin: true,
    });
    return { access_token: token };
  }

  async listTenants(q: ListTenantsQueryDto) {
    const page = Math.max(1, Number(q.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(q.limit) || 20));
    const [data, total] = await this.tenantRepo.findAndCount({
      order: { criadoEm: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { data, total, page, limit };
  }

  async getTenantAdmin(id: string) {
    const tenant = await this.tenantRepo.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException('Barbearia não encontrada.');
    }
    const [qtdUsuarios, qtdAgendamentos] = await Promise.all([
      this.usuarioRepo.count({ where: { tenant: { id } } }),
      this.agendamentoRepo.count({ where: { tenant: { id } } }),
    ]);
    return { ...tenant, qtdUsuarios, qtdAgendamentos };
  }

  async updateTenantStatus(id: string, dto: UpdateTenantStatusDto) {
    const tenant = await this.tenantRepo.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException('Barbearia não encontrada.');
    }
    tenant.ativo = dto.ativo;
    return this.tenantRepo.save(tenant);
  }
}
