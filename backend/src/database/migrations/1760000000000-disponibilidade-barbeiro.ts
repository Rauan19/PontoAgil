import { MigrationInterface, QueryRunner } from 'typeorm';

export class DisponibilidadeBarbeiro1760000000000 implements MigrationInterface {
  name = 'DisponibilidadeBarbeiro1760000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "disponibilidades_barbeiro" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "dia_semana" integer NOT NULL,
        "inicio_min" integer NOT NULL,
        "fim_min" integer NOT NULL,
        "ativo" boolean NOT NULL DEFAULT true,
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_disponibilidades_barbeiro" PRIMARY KEY ("id"),
        CONSTRAINT "FK_disp_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_disp_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "bloqueios_agenda" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "inicio" TIMESTAMP WITH TIME ZONE NOT NULL,
        "fim" TIMESTAMP WITH TIME ZONE NOT NULL,
        "motivo" character varying(140),
        "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_bloqueios_agenda" PRIMARY KEY ("id"),
        CONSTRAINT "FK_bloq_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_bloq_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_disp_usuario_dia" ON "disponibilidades_barbeiro" ("tenant_id", "usuario_id", "dia_semana")`);
    await queryRunner.query(`CREATE INDEX "IDX_bloq_usuario_inicio" ON "bloqueios_agenda" ("tenant_id", "usuario_id", "inicio")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_bloq_usuario_inicio"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_disp_usuario_dia"`);
    await queryRunner.query(`DROP TABLE "bloqueios_agenda"`);
    await queryRunner.query(`DROP TABLE "disponibilidades_barbeiro"`);
  }
}

