import { MigrationInterface, QueryRunner } from 'typeorm';

export class TenantTrialEndsAt1766000000000 implements MigrationInterface {
  name = 'TenantTrialEndsAt1766000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "tenants"
      ADD COLUMN IF NOT EXISTS "trial_ends_at" TIMESTAMPTZ NULL
    `);
    await queryRunner.query(`
      COMMENT ON COLUMN "tenants"."trial_ends_at" IS 'Fim do trial (ex.: 3 dias após registro). NULL = legado sem contagem de trial.'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "tenants" DROP COLUMN IF EXISTS "trial_ends_at"`);
  }
}
