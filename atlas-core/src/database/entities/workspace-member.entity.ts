import { Column, Entity, PrimaryColumn } from 'typeorm';

// Membership is the authorization fact: a user is linked to a workspace with a
// role. The resource guard reads this row before any workspace or task route
// runs. A missing row means "not found" (404), never "forbidden", so a user
// cannot probe which workspaces exist.
@Entity({ name: 'workspace_members' })
export class WorkspaceMemberEntity {
  @PrimaryColumn({ name: 'workspace_id', type: 'uuid' })
  workspaceId: string;

  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar', length: 20 })
  role: string;

  @Column({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
