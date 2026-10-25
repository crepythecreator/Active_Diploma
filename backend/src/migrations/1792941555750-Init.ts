import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1792941555750 implements MigrationInterface {
    name = 'Init1792941555750'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "name" character varying(100) NOT NULL, CONSTRAINT "UQ_8b0be371d28245da6e4f4b61878" UNIQUE ("name"), CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."event_registrations_status_enum" AS ENUM('REGISTERED', 'ATTENDED', 'CANCELED')`);
        await queryRunner.query(`CREATE TABLE "event_registrations" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "status" "public"."event_registrations_status_enum" NOT NULL DEFAULT 'REGISTERED', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid NOT NULL, "eventId" uuid NOT NULL, CONSTRAINT "UQ_b308df020159fd5c476ace931d6" UNIQUE ("userId", "eventId"), CONSTRAINT "PK_953d3b862c2487289a92b2356e9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."events_format_enum" AS ENUM('OFFLINE', 'ONLINE', 'HYBRID')`);
        await queryRunner.query(`CREATE TYPE "public"."events_status_enum" AS ENUM('DRAFT', 'ACTIVE', 'COMPLETED')`);
        await queryRunner.query(`CREATE TABLE "events" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "title" character varying(200) NOT NULL, "description" text NOT NULL, "tagline" character varying(200), "location" character varying(255), "locationDetails" character varying(255), "program" jsonb NOT NULL DEFAULT '[]', "requirements" text, "startsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "endsAt" TIMESTAMP WITH TIME ZONE NOT NULL, "format" "public"."events_format_enum" NOT NULL DEFAULT 'OFFLINE', "onlineUrl" character varying(500), "coverUrl" character varying(500), "points" integer NOT NULL DEFAULT '0', "capacity" integer, "status" "public"."events_status_enum" NOT NULL DEFAULT 'DRAFT', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "categoryId" uuid NOT NULL, "organizerId" uuid NOT NULL, CONSTRAINT "CHK_3b61b9b37633f425e24d431ac1" CHECK ("capacity" IS NULL OR "capacity" > 0), CONSTRAINT "CHK_4c33da5338e2d019e78a250a76" CHECK ("points" >= 0), CONSTRAINT "CHK_9fe17cc754c770d6452ae1186a" CHECK ("endsAt" > "startsAt"), CONSTRAINT "PK_40731c7151fe4be3116e45ddf73" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2f7107d3528147b9237b6e2a2f" ON "events"  ("categoryId") `);
        await queryRunner.query(`CREATE INDEX "IDX_1024d476207981d1c72232cf3c" ON "events"  ("organizerId") `);
        await queryRunner.query(`CREATE INDEX "IDX_c6d40f00c9537fdab5859f8915" ON "events"  ("status", "endsAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_2fe9c6f2bd89ce5a23b22746f7" ON "events"  ("status", "startsAt") `);
        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum" AS ENUM('REGISTRATION_CONFIRMED', 'ATTENDANCE_MARKED', 'EVENT_UPDATED', 'EVENT_CANCELED', 'EVENT_COMPLETED', 'ROLE_CHANGED')`);
        await queryRunner.query(`CREATE TABLE "notifications" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "type" "public"."notifications_type_enum" NOT NULL, "title" character varying(255) NOT NULL, "body" text, "eventId" uuid, "isRead" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "userId" uuid NOT NULL, CONSTRAINT "PK_6a72c3c0f683f6462415e653c3a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5340fc241f57310d243e5ab20b" ON "notifications"  ("userId", "isRead") `);
        await queryRunner.query(`CREATE TABLE "organizer_profiles" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "department" character varying(255) NOT NULL, "userId" uuid NOT NULL, CONSTRAINT "REL_ffd03e2338254f8358702eceab" UNIQUE ("userId"), CONSTRAINT "PK_8e09aa532f012ff2298b819c04a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "student_profiles" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "course" smallint NOT NULL, "groupName" character varying(50) NOT NULL, "points" integer NOT NULL DEFAULT '0', "userId" uuid NOT NULL, CONSTRAINT "REL_064d129936a1e821d637ee8c88" UNIQUE ("userId"), CONSTRAINT "CHK_ef8797b537790c8b2beff5ef3c" CHECK ("points" >= 0), CONSTRAINT "CHK_36c0734ccfe95af7e5854136c5" CHECK ("course" BETWEEN 1 AND 6), CONSTRAINT "PK_5ed0a32eeaddfe812fb326177d0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_e8a7f5ba69bdba0c77ff682c94" ON "student_profiles"  ("groupName") `);
        await queryRunner.query(`CREATE TYPE "public"."users_roles_enum" AS ENUM('STUDENT', 'ORGANIZER', 'ADMIN')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT gen_random_uuid(), "email" character varying(255) NOT NULL, "login" character varying(64) NOT NULL, "passwordHash" character varying NOT NULL, "firstName" character varying(100) NOT NULL, "lastName" character varying(100) NOT NULL, "roles" "public"."users_roles_enum" array NOT NULL DEFAULT '{STUDENT}', "isBlocked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_2d443082eccd5198f95f2a36e2c" UNIQUE ("login"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ADD CONSTRAINT "FK_7a072346484fe1d7ee0fb9dfaa8" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "event_registrations" ADD CONSTRAINT "FK_e4e6dce237a527e4515f3d430f1" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "events" ADD CONSTRAINT "FK_2f7107d3528147b9237b6e2a2fe" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "events" ADD CONSTRAINT "FK_1024d476207981d1c72232cf3ca" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_3337493bfdc5d0fccd4bd5f51e3" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "notifications" ADD CONSTRAINT "FK_692a909ee0fa9383e7859f9b406" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organizer_profiles" ADD CONSTRAINT "FK_ffd03e2338254f8358702eceabb" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "student_profiles" ADD CONSTRAINT "FK_064d129936a1e821d637ee8c88e" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "student_profiles" DROP CONSTRAINT "FK_064d129936a1e821d637ee8c88e"`);
        await queryRunner.query(`ALTER TABLE "organizer_profiles" DROP CONSTRAINT "FK_ffd03e2338254f8358702eceabb"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_692a909ee0fa9383e7859f9b406"`);
        await queryRunner.query(`ALTER TABLE "notifications" DROP CONSTRAINT "FK_3337493bfdc5d0fccd4bd5f51e3"`);
        await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "FK_1024d476207981d1c72232cf3ca"`);
        await queryRunner.query(`ALTER TABLE "events" DROP CONSTRAINT "FK_2f7107d3528147b9237b6e2a2fe"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" DROP CONSTRAINT "FK_e4e6dce237a527e4515f3d430f1"`);
        await queryRunner.query(`ALTER TABLE "event_registrations" DROP CONSTRAINT "FK_7a072346484fe1d7ee0fb9dfaa8"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_roles_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e8a7f5ba69bdba0c77ff682c94"`);
        await queryRunner.query(`DROP TABLE "student_profiles"`);
        await queryRunner.query(`DROP TABLE "organizer_profiles"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5340fc241f57310d243e5ab20b"`);
        await queryRunner.query(`DROP TABLE "notifications"`);
        await queryRunner.query(`DROP TYPE "public"."notifications_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2fe9c6f2bd89ce5a23b22746f7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c6d40f00c9537fdab5859f8915"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1024d476207981d1c72232cf3c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2f7107d3528147b9237b6e2a2f"`);
        await queryRunner.query(`DROP TABLE "events"`);
        await queryRunner.query(`DROP TYPE "public"."events_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."events_format_enum"`);
        await queryRunner.query(`DROP TABLE "event_registrations"`);
        await queryRunner.query(`DROP TYPE "public"."event_registrations_status_enum"`);
        await queryRunner.query(`DROP TABLE "categories"`);
    }

}
