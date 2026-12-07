import type { MigrationInterface, QueryRunner } from "typeorm";

export class AuthSessions1795300000000 implements MigrationInterface {
  name = "AuthSessions1795300000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "auth_sessions" (
      "id" uuid PRIMARY KEY,
      "userId" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
      "expiresAt" timestamptz NOT NULL
    )`);
    await queryRunner.query(`CREATE INDEX "IDX_auth_sessions_user" ON "auth_sessions" ("userId")`);
    await queryRunner.query(`CREATE INDEX "IDX_auth_sessions_expiry" ON "auth_sessions" ("expiresAt")`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "auth_sessions"`);
  }
}
