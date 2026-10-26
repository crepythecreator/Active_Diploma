import { MigrationInterface, QueryRunner } from "typeorm";

export class RegistrationMissed1793052669596 implements MigrationInterface {
    name = 'RegistrationMissed1793052669596'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."event_registrations_status_enum" ADD VALUE 'MISSED'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Отметки «не пришёл» становятся «без отметки»: в старом типе такого значения нет
        await queryRunner.query(`UPDATE "event_registrations" SET "status" = 'REGISTERED' WHERE "status" = 'MISSED'`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`CREATE TYPE "public"."event_registrations_status_enum_old" AS ENUM('REGISTERED', 'ATTENDED', 'CANCELED')`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ALTER COLUMN "status" TYPE "public"."event_registrations_status_enum_old" USING "status"::"text"::"public"."event_registrations_status_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."event_registrations_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."event_registrations_status_enum_old" RENAME TO "event_registrations_status_enum"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ALTER COLUMN "status" SET DEFAULT 'REGISTERED'`);
    }

}
