import { MigrationInterface, QueryRunner } from "typeorm";

export class EventReview1795100000000 implements MigrationInterface {
  name = "EventReview1795100000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "categories" ADD "responsibleId" uuid`);
    await queryRunner.query(`CREATE INDEX "IDX_categories_responsible" ON "categories" ("responsibleId")`);
    await queryRunner.query(
      `ALTER TABLE "categories" ADD CONSTRAINT "FK_categories_responsible" FOREIGN KEY ("responsibleId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(
      `CREATE TYPE "public"."events_reviewstatus_enum" AS ENUM('NOT_SUBMITTED', 'PENDING', 'APPROVED', 'REJECTED')`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ADD "reviewStatus" "public"."events_reviewstatus_enum" NOT NULL DEFAULT 'NOT_SUBMITTED'`,
    );
    await queryRunner.query(`ALTER TABLE "events" ADD "reviewComment" text`);
    await queryRunner.query(`ALTER TABLE "events" ADD "submittedForReviewAt" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`ALTER TABLE "events" ADD "reviewedAt" TIMESTAMP WITH TIME ZONE`);
    await queryRunner.query(`ALTER TABLE "events" ADD "reviewerId" uuid`);
    await queryRunner.query(`UPDATE "events" SET "reviewStatus" = 'APPROVED' WHERE "status" <> 'DRAFT'`);
    await queryRunner.query(
      `ALTER TABLE "events" ADD CONSTRAINT "FK_events_reviewer" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'REVIEW_REQUESTED'`);
    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'REVIEW_APPROVED'`);
    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'REVIEW_REJECTED'`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "notifications" WHERE "type" IN ('REVIEW_REQUESTED', 'REVIEW_APPROVED', 'REVIEW_REJECTED')`);
    await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "FK_events_reviewer"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "reviewerId"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "reviewedAt"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "submittedForReviewAt"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "reviewComment"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "reviewStatus"`);
    await queryRunner.query(`DROP TYPE "public"."events_reviewstatus_enum"`);
    await queryRunner.query(`ALTER TABLE "categories" DROP CONSTRAINT "FK_categories_responsible"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_categories_responsible"`);
    await queryRunner.query(`ALTER TABLE "categories" DROP COLUMN "responsibleId"`);
    // Значения enum уведомлений PostgreSQL удаляются только пересозданием типа; откат приложения их больше не использует.
  }
}
