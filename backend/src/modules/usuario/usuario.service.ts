import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { In, Repository } from 'typeorm';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from './usuario.entity';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsuarioService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
  ) {}

  async listAtivos(tenantId: string) {
    return this.usuarioRepo.find({
      where: {
        tenant: { id: tenantId },
        ativo: true,
        role: In([Role.OWNER, Role.BARBEIRO]),
      },
      order: { nome: 'ASC' },
    });
  }

  async create(tenantId: string, dto: CreateUsuarioDto) {
    if (dto.role === Role.CLIENTE) {
      throw new BadRequestException(
        'Contas de cliente são criadas automaticamente no agendamento público.',
      );
    }
    if (dto.role === Role.OWNER) {
      throw new BadRequestException(
        'Não é permitido criar outro usuário com papel OWNER por aqui.',
      );
    }
    const email = dto.email.toLowerCase().trim();
    const existe = await this.usuarioRepo.exist({
      where: { email, tenant: { id: tenantId } },
    });
    if (existe) {
      throw new ConflictException('Este e-mail já está em uso nesta barbearia.');
    }
    const tenant = await this.tenantRepo.findOne({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException('Barbearia não encontrada.');
    }
    const senhaHash = await bcrypt.hash(dto.senha, BCRYPT_ROUNDS);
    const usuario = this.usuarioRepo.create({
      nome: dto.nome.trim(),
      email,
      telefone: dto.telefone.trim(),
      senha: senhaHash,
      role: dto.role,
      tenant,
    });
    return this.usuarioRepo.save(usuario);
  }

  async update(tenantId: string, id: string, dto: UpdateUsuarioDto, actor: JwtUsuarioPayload) {
    const usuario = await this.usuarioRepo.findOne({
      where: { id, tenant: { id: tenantId } },
      relations: { tenant: true },
    });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    if (actor.role === Role.BARBEIRO && usuario.role === Role.OWNER) {
      throw new ForbiddenException('Você não pode alterar a conta do dono da barbearia.');
    }
    if (dto.email) {
      const email = dto.email.toLowerCase().trim();
      const outro = await this.usuarioRepo.findOne({
        where: { email, tenant: { id: tenantId } },
      });
      if (outro && outro.id !== id) {
        throw new ConflictException('Este e-mail já está em uso nesta barbearia.');
      }
      usuario.email = email;
    }
    if (dto.nome !== undefined) usuario.nome = dto.nome.trim();
    if (dto.telefone !== undefined) usuario.telefone = dto.telefone.trim();
    if (dto.role !== undefined) {
      if (dto.role === Role.CLIENTE) {
        throw new BadRequestException('Não é permitido alterar o papel para CLIENTE.');
      }
      if (usuario.id === actor.usuarioId && usuario.role === Role.OWNER) {
        throw new ForbiddenException(
          'Você não pode alterar o seu próprio papel de OWNER.',
        );
      }
      if (dto.role === Role.OWNER) {
        throw new BadRequestException(
          'Não é permitido promover usuário a OWNER por esta rota.',
        );
      }
      usuario.role = dto.role;
    }
    if (dto.senha) {
      usuario.senha = await bcrypt.hash(dto.senha, BCRYPT_ROUNDS);
    }
    return this.usuarioRepo.save(usuario);
  }

  async softDelete(tenantId: string, id: string, actor: JwtUsuarioPayload) {
    const usuario = await this.usuarioRepo.findOne({
      where: { id, tenant: { id: tenantId } },
    });
    if (!usuario) {
      throw new NotFoundException('Usuário não encontrado.');
    }
    if (usuario.role === Role.OWNER) {
      throw new ForbiddenException(
        'A conta do dono não pode ser desativada por aqui. Contate o suporte se precisar de ajuda.',
      );
    }
    if (usuario.id === actor.usuarioId) {
      throw new ForbiddenException('Você não pode desativar a si mesmo.');
    }
    usuario.ativo = false;
    await this.usuarioRepo.save(usuario);
    return { message: 'Usuário desativado com sucesso.' };
  }
}
