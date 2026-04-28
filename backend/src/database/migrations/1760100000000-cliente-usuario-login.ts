import { MigrationInterface, QueryRunner } from 'typeorm';

export class ClienteUsuarioLogin1760100000000 implements MigrationInterface {
  name = 'ClienteUsuarioLogin1760100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "public"."usuarios_role_enum" ADD VALUE IF NOT EXISTS 'CLIENTE'`,
    );

    await queryRunner.query(`
      ALTER TABLE "usuarios"
      ADD COLUMN "cliente_id" uuid
    `);

    await queryRunner.query(`
      ALTER TABLE "usuarios"
      ADD CONSTRAINT "FK_usuarios_cliente"
      FOREIGN KEY ("cliente_id") REFERENCES "clientes"("id")
      ON DELETE SET NULL ON UPDATE NO ACTION
    `);

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_usuarios_cliente_id" ON "usuarios" ("cliente_id") WHERE "cliente_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."UQ_usuarios_cliente_id"`);
    await queryRunner.query(
      `ALTER TABLE "usuarios" DROP CONSTRAINT "FK_usuarios_cliente"`,
    );
    await queryRunner.query(`ALTER TABLE "usuarios" DROP COLUMN "cliente_id"`);

    // Postgres não permite remover valor de ENUM de forma simples; manter CLIENTE no tipo é aceitável.
  }
}
