import type { MigrationInterface, QueryRunner } from 'typeorm';

// First schema brick: the tasks table and the index that serves the default
// list query (newest first). The CHECK constraint mirrors the domain status
// list, so invalid data cannot enter through SQL either.
export class CreateTasksTable1765000000000 implements MigrationInterface {
  name = 'CreateTasksTable1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "tasks" (
        "id" uuid NOT NULL,
        "title" character varying(200) NOT NULL,
        "description" text,
        "status" character varying(20) NOT NULL DEFAULT 'todo',
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "pk_tasks" PRIMARY KEY ("id"),
        CONSTRAINT "chk_tasks_status" CHECK ("status" IN ('todo', 'in_progress', 'done'))
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_tasks_created_at" ON "tasks" ("created_at" DESC, "id" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "idx_tasks_created_at"');
    await queryRunner.query('DROP TABLE "tasks"');
  }
}
