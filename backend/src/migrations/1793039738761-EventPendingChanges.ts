import { MigrationInterface, QueryRunner } from "typeorm";

export class EventPendingChanges1793039738761 implements MigrationInterface {
    name = 'EventPendingChanges1793039738761'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" ADD "pendingChanges" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "pendingChanges"`);
    }

}
