import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { DataSource, Repository } from 'typeorm';
import { dataFimTrialPadrao } from '../../common/constants/trial.constants';
import { Role } from '../../common/enums/role.enum';
import { slugify } from '../../common/utils/slug.util';
import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from '../usuario/usuario.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { UsuarioJwtPayload } from './strategies/jwt.strategy';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  private async gerarSlugUnico(nomeBarbearia: string): Promise<string> {
    const base = slugify(nomeBarbearia) || 'barbearia';
    let slug = base;
    let n = 2;
    while (await this.tenantRepo.exist({ where: { slug } })) {
      slug = `${base}-${n}`;
      n += 1;
    }
    return slug;
  }

  async register(dto: RegisterDto) {
    const slug = await this.gerarSlugUnico(dto.nomeBarbearia);
    const senhaHash = await bcrypt.hash(dto.senha, BCRYPT_ROUNDS);

    const trialEndsAt = dataFimTrialPadrao();

    const { usuario } = await this.dataSource.transaction(async (em) => {
      const tenant = em.create(Tenant, {
        nome: dto.nomeBarbearia.trim(),
        slug,
        trialEndsAt,
      });
      await em.save(tenant);

      const usuario = em.create(Usuario, {
        nome: dto.nomeUsuario.trim(),
        email: dto.email.toLowerCase().trim(),
        senha: senhaHash,
        telefone: dto.telefone.trim(),
        role: Role.OWNER,
        tenant,
      });
      await em.save(usuario);
      return { usuario };
    });

    const token = this.signUsuarioToken(usuario);
    return { access_token: token };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const tenantSlug = dto.tenantSlug?.trim();

    let usuario: Usuario | null;

    if (tenantSlug) {
      const slugKey = slugify(tenantSlug) || tenantSlug.toLowerCase();
      const tenant = await this.tenantRepo.findOne({
        where: { slug: slugKey, ativo: true },
      });
      if (!tenant) {
        throw new UnauthorizedException('E-mail ou senha incorretos.');
      }
      usuario = await this.usuarioRepo.findOne({
        where: { email, tenant: { id: tenant.id } },
        relations: { tenant: true, cliente: true },
      });
    } else {
      const matches = await this.usuarioRepo.find({
        where: { email },
        relations: { tenant: true, cliente: true },
      });
      if (matches.length === 0) {
        usuario = null;
      } else if (matches.length === 1) {
        usuario = matches[0];
      } else {
        throw new BadRequestException(
          'Este e-mail está cadastrado em mais de uma barbearia. Informe o nome curto da loja (slug), como no link de agendamento (ex.: agendar/minha-barbearia).',
        );
      }
    }

    if (!usuario?.ativo) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }
    const ok = await bcrypt.compare(dto.senha, usuario.senha);
    if (!ok) {
      throw new UnauthorizedException('E-mail ou senha incorretos.');
    }
    if (!usuario.tenant?.ativo) {
      throw new UnauthorizedException(
        'Esta barbearia está desativada. Entre em contato com o suporte.',
      );
    }
    const token = this.signUsuarioToken(usuario);
    return { access_token: token };
  }

  signUsuarioToken(usuario: Usuario): string {
    const payload: UsuarioJwtPayload = {
      sub: usuario.id,
      tenantId: usuario.tenant.id,
      role: usuario.role,
      clienteId: usuario.cliente?.id ?? null,
      email: usuario.email,
    };
    return this.jwtService.sign(payload);
  }
}
