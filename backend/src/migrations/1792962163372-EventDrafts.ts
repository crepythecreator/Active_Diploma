import { MigrationInterface, QueryRunner } from "typeorm";

export class EventDrafts1792962163372 implements MigrationInterface {
    name = 'EventDrafts1792962163372'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."events_kind_enum" AS ENUM('LECTURE', 'WORKSHOP', 'PRACTICUM', 'MASTERCLASS', 'MEETING', 'COMPETITION', 'HACKATHON', 'EXCURSION', 'CAMPAIGN', 'FESTIVAL')`);
        await queryRunner.query(`ALTER TABLE "events" ADD "kind" "public"."events_kind_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2fe9c6f2bd89ce5a23b22746f7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c6d40f00c9537fdab5859f8915"`);
        await queryRunner.query(`ALTER TABLE "events" ALTER COLUMN "startsAt" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "events" ALTER COLUMN "endsAt" DROP NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_c6d40f00c9537fdab5859f8915" ON "events"  ("status", "endsAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_2fe9c6f2bd89ce5a23b22746f7" ON "events"  ("status", "startsAt") `);
        await queryRunner.query(`ALTER TABLE "events" ADD CONSTRAINT "CHK_1d7e098b7c25f462d9323d7cd2" CHECK ("status" = 'DRAFT' OR ("startsAt" IS NOT NULL AND "endsAt" IS NOT NULL))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "CHK_1d7e098b7c25f462d9323d7cd2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2fe9c6f2bd89ce5a23b22746f7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c6d40f00c9537fdab5859f8915"`);
        await queryRunner.query(`ALTER TABLE "events" ALTER COLUMN "endsAt" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "events" ALTER COLUMN "startsAt" SET NOT NULL`);
        await queryRunner.query(`CREATE INDEX "IDX_c6d40f00c9537fdab5859f8915" ON "events" USING btree ("endsAt", "status") `);
        await queryRunner.query(`CREATE INDEX "IDX_2fe9c6f2bd89ce5a23b22746f7" ON "events" USING btree ("startsAt", "status") `);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "kind"`);
        await queryRunner.query(`DROP TYPE "public"."events_kind_enum"`);
    }

}
