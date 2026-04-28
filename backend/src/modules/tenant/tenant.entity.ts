import { Plano } from '../../common/enums/plano.enum';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  nome: string;

  @Column({ unique: true })
  slug: string;

  /** Formato `YYYY-MM` do mês civil em que `slugChangesCount` vale. */
  @Column({ type: 'varchar', length: 7, nullable: true })
  slugChangesMonth: string | null;

  /** Quantas vezes o slug foi alterado em `slugChangesMonth` (máx. 2 por mês). */
  @Column({ type: 'int', default: 0 })
  slugChangesCount: number;

  @Column({ type: 'enum', enum: Plano, default: Plano.FREE })
  plano: Plano;

  /** Trial (ex.: 3 dias após registro). `null` = tenant legado sem fim de trial explícito. */
  @Column({ type: 'timestamptz', nullable: true })
  trialEndsAt: Date | null;

  @Column({ default: true })
  ativo: boolean;

  @CreateDateColumn()
  criadoEm: Date;
}
