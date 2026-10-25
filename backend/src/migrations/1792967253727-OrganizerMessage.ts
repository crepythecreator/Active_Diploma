import { MigrationInterface, QueryRunner } from "typeorm";

export class OrganizerMessage1792967253727 implements MigrationInterface {
    name = 'OrganizerMessage1792967253727'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'ORGANIZER_MESSAGE'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum_old" AS ENUM('REGISTRATION_CONFIRMED', 'ATTENDANCE_MARKED', 'EVENT_UPDATED', 'EVENT_CANCELED', 'EVENT_COMPLETED', 'ROLE_CHANGED')`);
        await queryRunner.query(`ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "public"."notifications_type_enum_old" USING "type"::"text"::"public"."notifications_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum_old" RENAME TO "notifications_type_enum"`);
    }

}
