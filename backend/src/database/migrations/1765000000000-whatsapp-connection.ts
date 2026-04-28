import { MigrationInterface, QueryRunner } from 'typeorm';

export class WhatsappConnection1765000000000 implements MigrationInterface {
  name = 'WhatsappConnection1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "whatsapp_connections" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "tenant_id" uuid NOT NULL,
        "usuario_id" uuid NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'DISCONNECTED',
        "phone_number" character varying(64),
        "wa_id" character varying(64),
        "qr_code" text,
        "last_seen_at" TIMESTAMP WITH TIME ZONE,
        "last_error" character varying(180),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_whatsapp_connections" PRIMARY KEY ("id"),
        CONSTRAINT "FK_wa_tenant" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_wa_usuario" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_wa_tenant_usuario" ON "whatsapp_connections" ("tenant_id", "usuario_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."UQ_wa_tenant_usuario"`);
    await queryRunner.query(`DROP TABLE "whatsapp_connections"`);
  }
}

