import type { MigrationInterface, QueryRunner } from "typeorm";

export class CategoryOrganizers1795200000000 implements MigrationInterface {
  name = "CategoryOrganizers1795200000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "organizerRestricted" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`CREATE TABLE "category_organizers" (
      "userId" uuid NOT NULL,
      "categoryId" uuid NOT NULL,
      PRIMARY KEY ("userId", "categoryId"),
      CONSTRAINT "FK_category_organizers_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
      CONSTRAINT "FK_category_organizers_category" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE CASCADE
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_category_organizers_category" ON "category_organizers" ("categoryId")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "users" SET "roles" = array_remove("roles", 'ORGANIZER') WHERE "organizerRestricted"`);
    await queryRunner.query(`DROP TABLE "category_organizers"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "organizerRestricted"`);
  }
}
