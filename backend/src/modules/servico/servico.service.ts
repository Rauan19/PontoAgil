import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Servico } from './servico.entity';
import { CreateServicoDto } from './dto/create-servico.dto';
import { UpdateServicoDto } from './dto/update-servico.dto';

@Injectable()
export class ServicoService {
  constructor(
    @InjectRepository(Servico)
    private readonly servicoRepo: Repository<Servico>,
  ) {}

  listAtivos(tenantId: string) {
    return this.servicoRepo.find({
      where: { tenant: { id: tenantId }, ativo: true },
      order: { nome: 'ASC' },
    });
  }

  async getAtivoNoTenant(tenantId: string, id: string) {
    const s = await this.servicoRepo.findOne({
      where: { id, tenant: { id: tenantId }, ativo: true },
    });
    if (!s) {
      throw new NotFoundException('Serviço não encontrado ou inativo.');
    }
    return s;
  }

  async create(tenantId: string, dto: CreateServicoDto) {
    const servico = this.servicoRepo.create({
      nome: dto.nome.trim(),
      preco: dto.preco.toFixed(2),
      duracaoMin: dto.duracaoMin,
      tenant: { id: tenantId },
    });
    return this.servicoRepo.save(servico);
  }

  async update(tenantId: string, id: string, dto: UpdateServicoDto) {
    const servico = await this.servicoRepo.findOne({
      where: { id, tenant: { id: tenantId } },
    });
    if (!servico) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    if (dto.nome !== undefined) servico.nome = dto.nome.trim();
    if (dto.preco !== undefined) servico.preco = dto.preco.toFixed(2);
    if (dto.duracaoMin !== undefined) servico.duracaoMin = dto.duracaoMin;
    return this.servicoRepo.save(servico);
  }

  async softDelete(tenantId: string, id: string) {
    const servico = await this.servicoRepo.findOne({
      where: { id, tenant: { id: tenantId } },
    });
    if (!servico) {
      throw new NotFoundException('Serviço não encontrado.');
    }
    servico.ativo = false;
    await this.servicoRepo.save(servico);
    return { message: 'Serviço desativado com sucesso.' };
  }
}
