import { MigrationInterface, QueryRunner } from "typeorm";

export class UserAvatar1793379708310 implements MigrationInterface {
    name = 'UserAvatar1793379708310'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatarUrl" character varying(255)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatarUrl"`);
    }

}
