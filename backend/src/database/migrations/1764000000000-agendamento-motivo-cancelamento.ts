import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgendamentoMotivoCancelamento1764000000000 implements MigrationInterface {
  name = 'AgendamentoMotivoCancelamento1764000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agendamentos" ADD COLUMN "motivo_cancelamento" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "agendamentos" DROP COLUMN "motivo_cancelamento"`,
    );
  }
}
