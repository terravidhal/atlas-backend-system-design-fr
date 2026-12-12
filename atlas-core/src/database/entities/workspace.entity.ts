import { Column, Entity, PrimaryColumn } from 'typeorm';

// A workspace is the tenant boundary of the red thread. Every task, project and
// membership will reference it. The owner is a user; the membership table also
// stores the owner so access checks stay in one place.
@Entity({ name: 'workspaces' })
export class WorkspaceEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
