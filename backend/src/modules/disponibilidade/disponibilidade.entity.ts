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

@Entity('disponibilidades_barbeiro')
export class DisponibilidadeBarbeiro {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @ManyToOne(() => Usuario, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  /** 0=Dom ... 6=Sáb (Date.getDay) */
  @Column({ type: 'int' })
  diaSemana: number;

  /** Minutos desde 00:00 (ex.: 9:30 => 570) */
  @Column({ type: 'int' })
  inicioMin: number;

  /** Minutos desde 00:00 */
  @Column({ type: 'int' })
  fimMin: number;

  @Column({ default: true })
  ativo: boolean;

  @CreateDateColumn()
  criadoEm: Date;
}

