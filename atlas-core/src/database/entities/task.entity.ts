import { Column, Entity, PrimaryColumn } from 'typeorm';

// Persistence row for a task. The domain object owns ids and timestamps; this
// entity only maps columns. Keeping it separate lets the domain stay free of
// TypeORM and lets the schema change without rewriting business rules.
//
// `workspaceId` is nullable in the table because the first task migration
// predates workspaces: legacy rows have no tenant. Every task created after
// week 5 goes through a workspace route and always sets it.
@Entity({ name: 'tasks' })
export class TaskEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ name: 'workspace_id', type: 'uuid', nullable: true })
  workspaceId: string | null;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20 })
  status: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
