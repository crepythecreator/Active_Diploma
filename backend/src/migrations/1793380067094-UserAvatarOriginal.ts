import { MigrationInterface, QueryRunner } from "typeorm";

export class UserAvatarOriginal1793380067094 implements MigrationInterface {
    name = 'UserAvatarOriginal1793380067094'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatarOriginalUrl" character varying(255)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "avatarCrop" jsonb`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatarCrop"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatarOriginalUrl"`);
    }

}
