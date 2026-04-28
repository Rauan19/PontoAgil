import { Tenant } from '../tenant/tenant.entity';
import { Usuario } from '../usuario/usuario.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type WhatsAppConnectionStatus = 'DISCONNECTED' | 'PENDING_QR' | 'CONNECTED' | 'ERROR';

@Entity('whatsapp_connections')
export class WhatsAppConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @ManyToOne(() => Usuario, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'usuario_id' })
  usuario: Usuario;

  @Column({ type: 'varchar', length: 20, default: 'DISCONNECTED' })
  status: WhatsAppConnectionStatus;

  @Column({ type: 'varchar', length: 64, nullable: true })
  phoneNumber: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  waId: string | null;

  @Column({ type: 'text', nullable: true })
  qrCode: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt: Date | null;

  @Column({ type: 'varchar', length: 180, nullable: true })
  lastError: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

