import { MigrationInterface, QueryRunner } from 'typeorm';

export class TenantSlugChanges1748500000000 implements MigrationInterface {
  name = 'TenantSlugChanges1748500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tenants" ADD "slug_changes_month" character varying(7)`,
    );
    await queryRunner.query(
      `ALTER TABLE "tenants" ADD "slug_changes_count" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tenants" DROP COLUMN "slug_changes_count"`);
    await queryRunner.query(`ALTER TABLE "tenants" DROP COLUMN "slug_changes_month"`);
  }
}
