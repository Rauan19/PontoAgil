import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { JwtUsuarioPayload } from '../../common/decorators/current-user.decorator';
import { Role } from '../../common/enums/role.enum';
import { Agendamento } from '../agendamento/agendamento.entity';
import { Usuario } from '../usuario/usuario.entity';
import { Cliente } from './cliente.entity';
import { CreateClienteDto } from './dto/create-cliente.dto';
import { ListClientesQueryDto } from './dto/list-clientes-query.dto';
import { UpdateClienteDto } from './dto/update-cliente.dto';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class ClienteService {
  constructor(
    @InjectRepository(Cliente)
    private readonly clienteRepo: Repository<Cliente>,
    @InjectRepository(Agendamento)
    private readonly agendamentoRepo: Repository<Agendamento>,
    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,
  ) {}

  async list(
    tenantId: string,
    _user: JwtUsuarioPayload,
    q: ListClientesQueryDto,
  ) {
    const qb = this.clienteRepo
      .createQueryBuilder('c')
      .where('c.tenant_id = :tenantId', { tenantId })
      .andWhere('c.ativo = true');

    if (q.nome?.trim()) {
      qb.andWhere('LOWER(c.nome) LIKE :nome', {
        nome: `%${q.nome.trim().toLowerCase()}%`,
      });
    }
    if (q.telefone?.trim()) {
      qb.andWhere('c.telefone ILIKE :tel', { tel: `%${q.telefone.trim()}%` });
    }

    qb.orderBy('c.nome', 'ASC');

    if (q.limite != null && q.limite > 0) {
      const limite = q.limite;
      const pagina = q.pagina != null && q.pagina > 0 ? q.pagina : 1;
      const total = await qb.clone().getCount();
      qb.skip((pagina - 1) * limite).take(limite);
      const items = await qb.getMany();
      return { items, total, pagina, limite };
    }

    const items = await qb.getMany();
    return { items, total: items.length };
  }

  async createManual(tenantId: string, dto: CreateClienteDto) {
    const telefone = dto.telefone.trim();
    const existente = await this.clienteRepo.findOne({
      where: { tenant: { id: tenantId }, telefone },
    });
    if (existente) {
      throw new ConflictException(
        'Já existe um cliente com este telefone nesta barbearia.',
      );
    }
    const cliente = this.clienteRepo.create({
      nome: dto.nome.trim(),
      telefone,
      email: dto.email.toLowerCase().trim(),
      tenant: { id: tenantId },
    });
    return this.clienteRepo.save(cliente);
  }

  async findAtivoPorId(tenantId: string, clienteId: string): Promise<Cliente | null> {
    return this.clienteRepo.findOne({
      where: { id: clienteId, tenant: { id: tenantId }, ativo: true },
    });
  }

  async findOneWithHistorico(
    tenantId: string,
    id: string,
    user: JwtUsuarioPayload,
  ) {
    const cliente = await this.clienteRepo.findOne({
      where: { id, tenant: { id: tenantId }, ativo: true },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }
    if (user.role === Role.BARBEIRO) {
      const temVinculo = await this.agendamentoRepo.exist({
        where: {
          cliente: { id },
          tenant: { id: tenantId },
          usuario: { id: user.usuarioId },
        },
      });
      if (!temVinculo) {
        throw new ForbiddenException(
          'Você não tem permissão para ver este cliente.',
        );
      }
    }
    const historico = await this.agendamentoRepo
      .createQueryBuilder('a')
      .leftJoinAndSelect('a.servico', 's')
      .leftJoin('a.usuario', 'u')
      .addSelect([
        'u.id',
        'u.nome',
        'u.email',
        'u.telefone',
        'u.role',
        'u.ativo',
        'u.criadoEm',
      ])
      .where('a.tenant_id = :tenantId', { tenantId })
      .andWhere('a.cliente_id = :clienteId', { clienteId: id })
      .orderBy('a.data_hora', 'DESC')
      .getMany();
    return { ...cliente, agendamentos: historico };
  }

  async update(tenantId: string, id: string, dto: UpdateClienteDto) {
    const cliente = await this.clienteRepo.findOne({
      where: { id, tenant: { id: tenantId }, ativo: true },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }
    if (dto.telefone) {
      const tel = dto.telefone.trim();
      const outro = await this.clienteRepo.findOne({
        where: { tenant: { id: tenantId }, telefone: tel },
      });
      if (outro && outro.id !== id) {
        throw new ConflictException(
          'Já existe outro cliente com este telefone nesta barbearia.',
        );
      }
      cliente.telefone = tel;
    }
    if (dto.nome !== undefined) cliente.nome = dto.nome.trim();
    if (dto.email !== undefined) {
      cliente.email = dto.email.toLowerCase().trim();
    }
    return this.clienteRepo.save(cliente);
  }

  /**
   * Rota pública: localiza pelo telefone no tenant ou cria; atualiza nome/e-mail.
   */
  async findOrCreatePorTelefone(
    tenantId: string,
    nome: string,
    telefone: string,
    email: string,
    senha: string,
    senhaConfirmacao: string,
  ): Promise<Cliente> {
    if (senha !== senhaConfirmacao) {
      throw new BadRequestException('As senhas não conferem.');
    }

    const tel = telefone.trim();
    const mail = email.toLowerCase().trim();
    let cliente = await this.clienteRepo.findOne({
      where: { tenant: { id: tenantId }, telefone: tel },
    });
    if (!cliente) {
      cliente = this.clienteRepo.create({
        nome: nome.trim(),
        telefone: tel,
        email: mail,
        tenant: { id: tenantId },
      });
      cliente = await this.clienteRepo.save(cliente);
      await this.criarOuAtualizarUsuarioCliente({
        tenantId,
        cliente,
        nome: nome.trim(),
        telefone: tel,
        email: mail,
        senha,
      });
      return cliente;
    }

    let usuarioCliente = await this.usuarioRepo.findOne({
      where: { tenant: { id: tenantId }, cliente: { id: cliente.id } },
      relations: { tenant: true, cliente: true },
    });

    if (usuarioCliente) {
      const ok = await bcrypt.compare(senha, usuarioCliente.senha);
      if (!ok) {
        throw new UnauthorizedException(
          'Senha incorreta para este telefone. Entre na sua conta ou use a senha correta.',
        );
      }
    } else {
      await this.criarOuAtualizarUsuarioCliente({
        tenantId,
        cliente,
        nome: nome.trim(),
        telefone: tel,
        email: mail,
        senha,
      });
      usuarioCliente = await this.usuarioRepo.findOne({
        where: { tenant: { id: tenantId }, cliente: { id: cliente.id } },
        relations: { tenant: true, cliente: true },
      });
    }

    cliente.nome = nome.trim();
    cliente.email = mail;
    if (!cliente.ativo) {
      cliente.ativo = true;
    }
    cliente = await this.clienteRepo.save(cliente);

    // Se o e-mail mudou, mantém o login do cliente alinhado ao cadastro.
    if (usuarioCliente && usuarioCliente.email !== mail) {
      const outro = await this.usuarioRepo.findOne({
        where: { email: mail, tenant: { id: tenantId } },
      });
      if (outro && outro.id !== usuarioCliente.id) {
        throw new ConflictException(
          'Este e-mail já está em uso nesta barbearia. Use outro e-mail.',
        );
      }
      usuarioCliente.email = mail;
      await this.usuarioRepo.save(usuarioCliente);
    }

    return cliente;
  }

  private async criarOuAtualizarUsuarioCliente(input: {
    tenantId: string;
    cliente: Cliente;
    nome: string;
    telefone: string;
    email: string;
    senha: string;
  }) {
    const existente = await this.usuarioRepo.findOne({
      where: { tenant: { id: input.tenantId }, cliente: { id: input.cliente.id } },
      relations: { tenant: true, cliente: true },
    });

    const senhaHash = await bcrypt.hash(input.senha, BCRYPT_ROUNDS);

    if (existente) {
      existente.nome = input.nome;
      existente.telefone = input.telefone;
      existente.senha = senhaHash;
      existente.role = Role.CLIENTE;
      existente.ativo = true;

      const outro = await this.usuarioRepo.findOne({
        where: { email: input.email, tenant: { id: input.tenantId } },
      });
      if (outro && outro.id !== existente.id) {
        throw new ConflictException(
          'Este e-mail já está em uso nesta barbearia. Use outro e-mail.',
        );
      }
      existente.email = input.email;
      await this.usuarioRepo.save(existente);
      return;
    }

    const emailOcupado = await this.usuarioRepo.exist({
      where: { email: input.email, tenant: { id: input.tenantId } },
    });
    if (emailOcupado) {
      throw new ConflictException(
        'Este e-mail já está em uso nesta barbearia. Entre na sua conta ou use outro e-mail.',
      );
    }

    const usuario = this.usuarioRepo.create({
      nome: input.nome,
      telefone: input.telefone,
      email: input.email,
      senha: senhaHash,
      role: Role.CLIENTE,
      tenant: { id: input.tenantId },
      cliente: input.cliente,
      ativo: true,
    });
    await this.usuarioRepo.save(usuario);
  }

  async softDelete(tenantId: string, id: string) {
    const cliente = await this.clienteRepo.findOne({
      where: { id, tenant: { id: tenantId }, ativo: true },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }
    cliente.ativo = false;
    await this.clienteRepo.save(cliente);
    return { message: 'Cliente desativado com sucesso.' };
  }

  /** Área logada do cliente: dados do cadastro + slug público da barbearia (para agendar). */
  async getMePortal(user: JwtUsuarioPayload) {
    if (user.role !== Role.CLIENTE || !user.clienteId) {
      throw new ForbiddenException('Acesso restrito a clientes.');
    }
    const cliente = await this.clienteRepo.findOne({
      where: {
        id: user.clienteId,
        tenant: { id: user.tenantId },
        ativo: true,
      },
      relations: { tenant: true },
    });
    if (!cliente) {
      throw new NotFoundException('Cliente não encontrado.');
    }
    return {
      id: cliente.id,
      nome: cliente.nome,
      email: cliente.email,
      telefone: cliente.telefone,
      criadoEm: cliente.criadoEm,
      tenantSlug: cliente.tenant.slug,
    };
  }

  async updateMePortal(user: JwtUsuarioPayload, dto: UpdateClienteDto) {
    if (user.role !== Role.CLIENTE || !user.clienteId) {
      throw new ForbiddenException('Acesso restrito a clientes.');
    }
    await this.update(user.tenantId, user.clienteId, dto);

    const fresh = await this.clienteRepo.findOne({
      where: { id: user.clienteId, tenant: { id: user.tenantId }, ativo: true },
    });
    if (!fresh) {
      throw new NotFoundException('Cliente não encontrado.');
    }

    const usuario = await this.usuarioRepo.findOne({
      where: {
        tenant: { id: user.tenantId },
        cliente: { id: user.clienteId },
      },
    });
    if (usuario) {
      usuario.nome = fresh.nome;
      usuario.telefone = fresh.telefone;
      const mail = fresh.email.toLowerCase().trim();
      if (usuario.email !== mail) {
        const outro = await this.usuarioRepo.findOne({
          where: { tenant: { id: user.tenantId }, email: mail },
        });
        if (outro && outro.id !== usuario.id) {
          throw new ConflictException(
            'Este e-mail já está em uso nesta barbearia. Use outro e-mail.',
          );
        }
      }
      usuario.email = mail;
      await this.usuarioRepo.save(usuario);
    }

    return this.getMePortal(user);
  }
}
