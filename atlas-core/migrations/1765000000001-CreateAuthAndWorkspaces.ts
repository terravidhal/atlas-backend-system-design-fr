import type { MigrationInterface, QueryRunner } from 'typeorm';

// Week 5 schema: accounts, refresh-token rotation, workspaces and the tenant
// link on tasks.
//
// `tasks.workspace_id` is nullable on purpose: the table may already contain
// rows created before authentication existed. New tasks always set it, and the
// application only reads tasks through a workspace, so a legacy row is never
// exposed to another user.
export class CreateAuthAndWorkspaces1765000000001 implements MigrationInterface {
  name = 'CreateAuthAndWorkspaces1765000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid NOT NULL,
        "email" character varying(320) NOT NULL,
        "password_hash" character varying(255) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "pk_users" PRIMARY KEY ("id"),
        CONSTRAINT "uq_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE "refresh_tokens" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "family_id" uuid NOT NULL,
        "token_hash" character(64) NOT NULL,
        "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "revoked_at" TIMESTAMP WITH TIME ZONE,
        "replaced_by_id" uuid,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "pk_refresh_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "uq_refresh_tokens_token_hash" UNIQUE ("token_hash"),
        CONSTRAINT "fk_refresh_tokens_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_refresh_tokens_family" ON "refresh_tokens" ("family_id")
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_refresh_tokens_user" ON "refresh_tokens" ("user_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "workspaces" (
        "id" uuid NOT NULL,
        "name" character varying(200) NOT NULL,
        "owner_id" uuid NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "pk_workspaces" PRIMARY KEY ("id"),
        CONSTRAINT "fk_workspaces_owner" FOREIGN KEY ("owner_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_workspaces_owner" ON "workspaces" ("owner_id")
    `);

    await queryRunner.query(`
      CREATE TABLE "workspace_members" (
        "workspace_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "role" character varying(20) NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "pk_workspace_members" PRIMARY KEY ("workspace_id", "user_id"),
        CONSTRAINT "chk_workspace_members_role" CHECK ("role" IN ('owner', 'member')),
        CONSTRAINT "fk_workspace_members_workspace" FOREIGN KEY ("workspace_id")
          REFERENCES "workspaces" ("id") ON DELETE CASCADE,
        CONSTRAINT "fk_workspace_members_user" FOREIGN KEY ("user_id")
          REFERENCES "users" ("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_workspace_members_user" ON "workspace_members" ("user_id")
    `);

    await queryRunner.query(`
      ALTER TABLE "tasks" ADD COLUMN "workspace_id" uuid
    `);
    await queryRunner.query(`
      ALTER TABLE "tasks"
        ADD CONSTRAINT "fk_tasks_workspace" FOREIGN KEY ("workspace_id")
        REFERENCES "workspaces" ("id") ON DELETE CASCADE
    `);
    await queryRunner.query(`
      CREATE INDEX "idx_tasks_workspace_created_at"
        ON "tasks" ("workspace_id", "created_at" DESC, "id" DESC)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "idx_tasks_workspace_created_at"');
    await queryRunner.query(
      'ALTER TABLE "tasks" DROP CONSTRAINT "fk_tasks_workspace"',
    );
    await queryRunner.query('ALTER TABLE "tasks" DROP COLUMN "workspace_id"');
    await queryRunner.query('DROP TABLE "workspace_members"');
    await queryRunner.query('DROP TABLE "workspaces"');
    await queryRunner.query('DROP TABLE "refresh_tokens"');
    await queryRunner.query('DROP TABLE "users"');
  }
}
