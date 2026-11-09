import { MigrationInterface, QueryRunner } from "typeorm";

export class Polls1794041312988 implements MigrationInterface {
    name = 'Polls1794041312988'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "poll_votes" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "optionId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "eventId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_919b4ab31b40025b5cb4ceb6ad9" UNIQUE ("eventId", "userId", "optionId"), CONSTRAINT "PK_b94b2749fdb5f5dd3836b8f907a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_0281387f2c63687277cd175c4f" ON "poll_votes"  ("userId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c34b00259ec699b192bbc68ed6" ON "poll_votes"  ("eventId", "optionId") `);
        await queryRunner.query(`CREATE TYPE "public"."events_type_enum" AS ENUM('EVENT', 'POLL')`);
        await queryRunner.query(`ALTER TABLE "events" ADD "type" "public"."events_type_enum" NOT NULL DEFAULT 'EVENT'`);
        await queryRunner.query(`ALTER TABLE "events" ADD "poll" jsonb`);
        await queryRunner.query(`ALTER TABLE "poll_votes" ADD CONSTRAINT "FK_612e8bd94af90992eded70c0d3c" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "poll_votes" ADD CONSTRAINT "FK_0281387f2c63687277cd175c4f4" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "poll_votes" DROP CONSTRAINT "FK_0281387f2c63687277cd175c4f4"`);
        await queryRunner.query(`ALTER TABLE "poll_votes" DROP CONSTRAINT "FK_612e8bd94af90992eded70c0d3c"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "poll"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "type"`);
        await queryRunner.query(`DROP TYPE "public"."events_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c34b00259ec699b192bbc68ed6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_0281387f2c63687277cd175c4f"`);
        await queryRunner.query(`DROP TABLE "poll_votes"`);
    }

}
