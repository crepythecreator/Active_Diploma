import { MigrationInterface, QueryRunner } from "typeorm";

export class AdminSearchIndexes1793948269455 implements MigrationInterface {
    name = 'AdminSearchIndexes1793948269455'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE INDEX "IDX_users_name_order" ON "users"  ("lastName", "firstName", "id") `);
        // Триграммы для ILIKE '%…%' (поиск людей). pg_trgm - «доверенное» расширение: создаёт владелец БД,
        // суперпользователь не нужен
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
        // Выражения - ровно как в запросах поиска (services/admin.service, studentOrganizers.service), иначе индекс не подойдёт
        await queryRunner.query(`CREATE INDEX "IDX_users_name_trgm" ON "users" USING gin (("firstName" || ' ' || "lastName") gin_trgm_ops)`);
        await queryRunner.query(`CREATE INDEX "IDX_users_name_reversed_trgm" ON "users" USING gin (("lastName" || ' ' || "firstName") gin_trgm_ops)`);
        await queryRunner.query(`CREATE INDEX "IDX_users_login_trgm" ON "users" USING gin ("login" gin_trgm_ops)`);
        await queryRunner.query(`CREATE INDEX "IDX_users_email_trgm" ON "users" USING gin ("email" gin_trgm_ops)`);
        await queryRunner.query(`CREATE INDEX "IDX_student_profiles_group_trgm" ON "student_profiles" USING gin ("groupName" gin_trgm_ops)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_student_profiles_group_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_email_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_login_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_name_reversed_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_users_name_trgm"`);
        // Расширение не удаляем: им могут пользоваться и другие объекты БД
        await queryRunner.query(`DROP INDEX "public"."IDX_users_name_order"`);
    }

}
