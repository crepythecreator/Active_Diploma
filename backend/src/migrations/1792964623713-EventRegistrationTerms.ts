import { MigrationInterface, QueryRunner } from "typeorm";

export class EventRegistrationTerms1792964623713 implements MigrationInterface {
    name = 'EventRegistrationTerms1792964623713'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" ADD "registrationDeadline" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "events" ADD "price" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "events" ADD CONSTRAINT "CHK_391a505e9403b6cab18693249f" CHECK ("registrationDeadline" IS NULL OR "registrationDeadline" <= "startsAt")`);
        await queryRunner.query(`ALTER TABLE "events" ADD CONSTRAINT "CHK_ce8c16435ac529cd21fc029f75" CHECK ("price" >= 0)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "CHK_ce8c16435ac529cd21fc029f75"`);
        await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "CHK_391a505e9403b6cab18693249f"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "price"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "registrationDeadline"`);
    }

}
