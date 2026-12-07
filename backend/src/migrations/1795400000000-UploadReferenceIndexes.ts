import type { MigrationInterface, QueryRunner } from "typeorm";

export class UploadReferenceIndexes1795400000000 implements MigrationInterface {
  name = "UploadReferenceIndexes1795400000000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE INDEX "IDX_users_avatarUrl" ON users ("avatarUrl") WHERE "avatarUrl" IS NOT NULL');
    await queryRunner.query('CREATE INDEX "IDX_users_avatarOriginalUrl" ON users ("avatarOriginalUrl") WHERE "avatarOriginalUrl" IS NOT NULL');
    await queryRunner.query('CREATE INDEX "IDX_events_coverUrl" ON events ("coverUrl") WHERE "coverUrl" IS NOT NULL');
    await queryRunner.query(`CREATE INDEX "IDX_events_pendingCoverUrl" ON events (("pendingChanges" ->> 'coverUrl'))`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_events_pendingCoverUrl", "IDX_events_coverUrl", "IDX_users_avatarOriginalUrl", "IDX_users_avatarUrl"');
  }
}
