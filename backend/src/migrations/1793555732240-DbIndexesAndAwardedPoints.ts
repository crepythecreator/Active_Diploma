import { MigrationInterface, QueryRunner } from "typeorm";

export class DbIndexesAndAwardedPoints1793555732240 implements MigrationInterface {
    name = 'DbIndexesAndAwardedPoints1793555732240'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_5340fc241f57310d243e5ab20b"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ADD "pointsAwarded" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`CREATE INDEX "IDX_3e336bd6dd7985b01d2e6f0f8f" ON "event_registrations"  ("eventId", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_3337493bfdc5d0fccd4bd5f51e" ON "notifications"  ("eventId") `);
        await queryRunner.query(`CREATE INDEX "IDX_21e65af2f4f242d4c85a92aff4" ON "notifications"  ("userId", "createdAt") `);
        await queryRunner.query(`ALTER TABLE "event_registrations" ADD CONSTRAINT "CHK_f2ac72507062aad1f9d1657128" CHECK ("pointsAwarded" >= 0)`);
        // Логин уникален без учёта регистра; по этому же индексу ищет вход (LOWER(login) = LOWER(:login))
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_login_lower" ON "users" (lower("login"))`);
        // Уже отмеченным посещениям - начисленные баллы по текущим Event.points (точнее данных нет)
        await queryRunner.query(
            `UPDATE "event_registrations" r SET "pointsAwarded" = e."points"
             FROM "events" e WHERE e."id" = r."eventId" AND r."status" = 'ATTENDED'`,
        );
        // Баллы студента - только за посещения: сверяем счётчик с суммой начисленного
        await queryRunner.query(
            `UPDATE "student_profiles" sp SET "points" = coalesce(
               (SELECT sum(r."pointsAwarded") FROM "event_registrations" r WHERE r."userId" = sp."userId"), 0)`,
        );
        // Свежая статистика планировщику после массового UPDATE (VACUUM - сам autovacuum, в транзакции его нельзя)
        await queryRunner.query(`ANALYZE "event_registrations", "student_profiles"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_users_login_lower"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" DROP CONSTRAINT "CHK_f2ac72507062aad1f9d1657128"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_21e65af2f4f242d4c85a92aff4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3337493bfdc5d0fccd4bd5f51e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3e336bd6dd7985b01d2e6f0f8f"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" DROP COLUMN "pointsAwarded"`);
        await queryRunner.query(`CREATE INDEX "IDX_5340fc241f57310d243e5ab20b" ON "notifications" USING btree ("isRead", "userId") `);
    }

}
