import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { isTenantSlugAllowed, slugify } from '../../common/utils/slug.util';
import { Tenant } from './tenant.entity';
import { UpdateTenantDto } from './dto/update-tenant.dto';

const MAX_SLUG_CHANGES_PER_MONTH = 2;

@Injectable()
export class TenantService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
  ) {}

  private monthKey(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  async findBySlugPublic(slug: string): Promise<Tenant> {
    const tenant = await this.tenantRepo.findOne({ where: { slug } });
    if (!tenant?.ativo) {
      throw new NotFoundException('Barbearia não encontrada.');
    }
    return tenant;
  }

  /**
   * Busca pública por nome ou slug (login / descoberta de loja). Limite curto para evitar abuso.
   */
  async buscarBarbeariasPublico(qRaw: string): Promise<{ slug: string; nome: string }[]> {
    const term = qRaw.trim().slice(0, 64);
    if (term.length < 2) {
      return [];
    }
    const safe = term.replace(/[%_\\]/g, '').trim();
    if (safe.length < 2) {
      return [];
    }
    const like = `%${safe}%`;
    const rows = await this.tenantRepo
      .createQueryBuilder('t')
      .where('t.ativo = true')
      .andWhere('(t.slug ILIKE :like OR t.nome ILIKE :like)', { like })
      .orderBy('t.nome', 'ASC')
      .take(12)
      .select(['t.slug', 't.nome'])
      .getMany();
    return rows.map((r) => ({ slug: r.slug, nome: r.nome }));
  }

  async getByIdForTenant(tenantId: string): Promise<Tenant> {
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('Barbearia não encontrada.');
    }
    return tenant;
  }

  async updateTenant(tenantId: string, dto: UpdateTenantDto): Promise<Tenant> {
    const tenant = await this.getByIdForTenant(tenantId);

    if (dto.nome !== undefined) {
      const nome = dto.nome.trim();
      if (!nome) {
        throw new BadRequestException('O nome da barbearia não pode ser vazio.');
      }
      tenant.nome = nome;
    }

    if (dto.slug !== undefined) {
      const raw = dto.slug.trim();
      if (!raw) {
        throw new BadRequestException('O slug não pode ser vazio.');
      }
      const normalized = slugify(raw);
      if (normalized.length < 2) {
        throw new BadRequestException(
          'O slug deve ter ao menos 2 caracteres válidos (letras ou números).',
        );
      }
      if (!isTenantSlugAllowed(normalized)) {
        throw new BadRequestException(
          'Este slug não é permitido (use só letras, números e hífen; evite palavras reservadas como app, login ou agendar).',
        );
      }
      if (normalized !== tenant.slug) {
        const other = await this.tenantRepo.findOne({ where: { slug: normalized } });
        if (other && other.id !== tenantId) {
          throw new BadRequestException('Este slug já está em uso por outra barbearia.');
        }
        this.consumeSlugChangeQuota(tenant);
        tenant.slug = normalized;
      }
    }

    return this.tenantRepo.save(tenant);
  }

  private consumeSlugChangeQuota(tenant: Tenant): void {
    const key = this.monthKey(new Date());
    if (tenant.slugChangesMonth !== key) {
      tenant.slugChangesMonth = key;
      tenant.slugChangesCount = 0;
    }
    if (tenant.slugChangesCount >= MAX_SLUG_CHANGES_PER_MONTH) {
      throw new BadRequestException(
        `Você já alterou o slug ${MAX_SLUG_CHANGES_PER_MONTH} vezes neste mês. Tente novamente no próximo mês.`,
      );
    }
    tenant.slugChangesCount += 1;
  }
}
