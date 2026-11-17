import { MigrationInterface, QueryRunner } from "typeorm";

export class EventEditors1795000000000 implements MigrationInterface {
  name = "EventEditors1795000000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "event_editors" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "eventId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_event_editors_event_user" UNIQUE ("eventId", "userId"), CONSTRAINT "PK_event_editors" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_event_editors_user" ON "event_editors" ("userId")`);
    await queryRunner.query(
      `ALTER TABLE "event_editors" ADD CONSTRAINT "FK_event_editors_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "event_editors" ADD CONSTRAINT "FK_event_editors_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "event_editors" DROP CONSTRAINT "FK_event_editors_user"`);
    await queryRunner.query(`ALTER TABLE "event_editors" DROP CONSTRAINT "FK_event_editors_event"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_event_editors_user"`);
    await queryRunner.query(`DROP TABLE "event_editors"`);
  }
}
