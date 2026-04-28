import { StatusAgendamento } from '../../common/enums/status-agendamento.enum';
import { Cliente } from '../cliente/cliente.entity';
import { Servico } from '../servico/servico.entity';
import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from '../usuario/usuario.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('agendamentos')
export class Agendamento {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @ManyToOne(() => Cliente, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'cliente_id' })
  cliente: Cliente;

  @ManyToOne(() => Servico, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'servico_id' })
  servico: Servico;

  @ManyToOne(() => Usuario, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  @Column({ type: 'timestamptz' })
  dataHora: Date;

  @Column({
    type: 'enum',
    enum: StatusAgendamento,
    default: StatusAgendamento.PENDENTE,
  })
  status: StatusAgendamento;

  @Column({ type: 'text', nullable: true })
  observacao: string | null;

  /** Motivo informado pelo dono/barbeiro ao cancelar (opcional). Cliente vê na área dele. */
  @Column({ name: 'motivo_cancelamento', type: 'text', nullable: true })
  motivoCancelamento: string | null;

  @CreateDateColumn()
  criadoEm: Date;
}
