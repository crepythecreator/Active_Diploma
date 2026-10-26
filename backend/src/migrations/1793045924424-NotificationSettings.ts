import { MigrationInterface, QueryRunner } from "typeorm";

export class NotificationSettings1793045924424 implements MigrationInterface {
    name = 'NotificationSettings1793045924424'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "notificationSettings" jsonb NOT NULL DEFAULT '{}'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "notificationSettings"`);
    }

}
