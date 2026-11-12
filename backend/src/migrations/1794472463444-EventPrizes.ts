import { MigrationInterface, QueryRunner } from "typeorm";

export class EventPrizes1794472463444 implements MigrationInterface {
    name = 'EventPrizes1794472463444'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "event_winners" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "place" smallint NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "eventId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_e871876af3971c8af8fe4453a6a" UNIQUE ("eventId", "userId"), CONSTRAINT "CHK_f2c727673b4ef85122c7cfc4ff" CHECK ("place" BETWEEN 1 AND 3), CONSTRAINT "PK_fe490c5a8bf10e52c68b9218bdf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "events" ADD "prizes" jsonb NOT NULL DEFAULT '[]'`);
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE 'PRIZE_AWARDED'`);
        await queryRunner.query(`ALTER TABLE "event_winners" ADD CONSTRAINT "FK_3bd136b3d9ae6f9a999d4840378" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "event_winners" ADD CONSTRAINT "FK_cb138829dacad0b244b0e81dbe4" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "event_winners" DROP CONSTRAINT "FK_cb138829dacad0b244b0e81dbe4"`);
        await queryRunner.query(`ALTER TABLE "event_winners" DROP CONSTRAINT "FK_3bd136b3d9ae6f9a999d4840378"`);
        // Старый тип не знает PRIZE_AWARDED - такие уведомления при откате удаляются
        await queryRunner.query(`DELETE FROM "notifications" WHERE "type" = 'PRIZE_AWARDED'`);
        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum_old" AS ENUM('REGISTRATION_CONFIRMED', 'ATTENDANCE_MARKED', 'EVENT_UPDATED', 'EVENT_CANCELED', 'EVENT_COMPLETED', 'ROLE_CHANGED', 'ORGANIZER_MESSAGE')`);
        await queryRunner.query(`ALTER TABLE "notifications" ALTER COLUMN "type" TYPE "public"."notifications_type_enum_old" USING "type"::"text"::"public"."notifications_type_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum_old" RENAME TO "notifications_type_enum"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "prizes"`);
        await queryRunner.query(`DROP TABLE "event_winners"`);
    }

}
