import { MigrationInterface, QueryRunner } from "typeorm";

export class EventStudentOrganizers1793106048667 implements MigrationInterface {
    name = 'EventStudentOrganizers1793106048667'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "event_student_organizers" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "eventId" uuid NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "UQ_1323a71013d5ea4481ec86d3f22" UNIQUE ("eventId", "userId"), CONSTRAINT "PK_37f19169fc806c4a4f01b36c44b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "event_student_organizers" ADD CONSTRAINT "FK_058a9b4653862bbf5cc6178e0e8" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "event_student_organizers" ADD CONSTRAINT "FK_9bba790a098d017e2c14a0fa0ce" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "event_student_organizers" DROP CONSTRAINT "FK_9bba790a098d017e2c14a0fa0ce"`);
        await queryRunner.query(`ALTER TABLE "event_student_organizers" DROP CONSTRAINT "FK_058a9b4653862bbf5cc6178e0e8"`);
        await queryRunner.query(`DROP TABLE "event_student_organizers"`);
    }

}
