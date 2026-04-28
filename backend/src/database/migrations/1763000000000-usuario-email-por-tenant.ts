import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * E-mail de login passa a ser único por barbearia (tenant), não globalmente.
 * Permite o mesmo e-mail como cliente (ou profissional) em tenants diferentes.
 */
export class UsuarioEmailPorTenant1763000000000 implements MigrationInterface {
  name = 'UsuarioEmailPorTenant1763000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "usuarios" DROP CONSTRAINT IF EXISTS "UQ_usuarios_email"`);
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_usuarios_tenant_id_email" ON "usuarios" ("tenant_id", "email")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "public"."UQ_usuarios_tenant_id_email"`);
    await queryRunner.query(
      `ALTER TABLE "usuarios" ADD CONSTRAINT "UQ_usuarios_email" UNIQUE ("email")`,
    );
  }
}
