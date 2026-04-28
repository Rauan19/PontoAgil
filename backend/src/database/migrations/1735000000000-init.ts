import * as bcrypt from 'bcrypt';
import { MigrationInterface, QueryRunner } from 'typeorm';

export class Init1735000000000 implements MigrationInterface {
  name = 'Init1735000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."tenants_plano_enum" AS ENUM('FREE', 'PRO')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."usuarios_role_enum" AS ENUM('OWNER', 'BARBEIRO')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."agendamentos_status_enum" AS ENUM('PENDENTE', 'CONFIRMADO', 'CANCELADO', 'CONCLUIDO')`,
    );

    await queryRunner.query(`
      CREATE TABLE "admins" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "email" character varying NOT NULL,
        "senha" character varying NOT NULL,
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_admins" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_admins_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "tenants" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "nome" character varying NOT NULL,
        "slug" character varying NOT NULL,
        "plano" "public"."tenants_plano_enum" NOT NULL DEFAULT 'FREE',
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_tenants" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_tenants_slug" UNIQUE ("slug")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "usuarios" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "nome" character varying NOT NULL,
        "email" character varying NOT NULL,
        "senha" character varying NOT NULL,
        "telefone" character varying NOT NULL,
        "role" "public"."usuarios_role_enum" NOT NULL DEFAULT 'BARBEIRO',
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_usuarios" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_usuarios_email" UNIQUE ("email"),
        CONSTRAINT "FK_usuarios_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "clientes" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "nome" character varying NOT NULL,
        "telefone" character varying NOT NULL,
        "email" character varying NOT NULL,
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_clientes" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_clientes_tenant_telefone" UNIQUE ("tenant_id", "telefone"),
        CONSTRAINT "FK_clientes_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "servicos" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "nome" character varying NOT NULL,
        "preco" numeric(10,2) NOT NULL,
        "duracao_min" integer NOT NULL,
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_servicos" PRIMARY KEY ("id"),
        CONSTRAINT "FK_servicos_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "agendamentos" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "cliente_id" uuid NOT NULL,
        "servico_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "data_hora" TIMESTAMP WITH TIME ZONE NOT NULL,
        "status" "public"."agendamentos_status_enum" NOT NULL DEFAULT 'PENDENTE',
        "observacao" text,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_agendamentos" PRIMARY KEY ("id"),
        CONSTRAINT "FK_agendamentos_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_agendamentos_cliente" FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_agendamentos_servico" FOREIGN KEY ("servico_id") REFERENCES "servicos"("id") ON DELETE RESTRICT ON UPDATE NO ACTION,
        CONSTRAINT "FK_agendamentos_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    const hash = await bcrypt.hash('SuperAdmin@123', 10);
    await queryRunner.query(
      `INSERT INTO "admins" ("email", "senha") VALUES ($1, $2)`,
      ['admin@agilbarber.com', hash],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "agendamentos"`);
    await queryRunner.query(`DROP TABLE "servicos"`);
    await queryRunner.query(`DROP TABLE "clientes"`);
    await queryRunner.query(`DROP TABLE "usuarios"`);
    await queryRunner.query(`DROP TABLE "tenants"`);
    await queryRunner.query(`DROP TABLE "admins"`);
    await queryRunner.query(`DROP TYPE "public"."agendamentos_status_enum"`);
    await queryRunner.query(`DROP TYPE "public"."usuarios_role_enum"`);
    await queryRunner.query(`DROP TYPE "public"."tenants_plano_enum"`);
  }
}
