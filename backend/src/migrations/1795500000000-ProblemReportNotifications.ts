import type { MigrationInterface, QueryRunner } from "typeorm";

export class ProblemReportNotifications1795500000000 implements MigrationInterface {
  name = "ProblemReportNotifications1795500000000";

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."notifications_type_enum" ADD VALUE IF NOT EXISTS 'PROBLEM_REPORTED'`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "notifications" WHERE "type" = 'PROBLEM_REPORTED'`);
    // Как и у других типов уведомлений, при откате оставляем неиспользуемое значение enum.
  }
}
