import { MigrationInterface, QueryRunner } from "typeorm";

export class PersonalDataConsent1794245845838 implements MigrationInterface {
    name = 'PersonalDataConsent1794245845838'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "personalDataConsentAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "personalDataConsentAt"`);
    }

}
