import type { WorkspaceRole } from './workspace.js';
import type { Workspace } from './workspace.js';

export interface WorkspaceMembership {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  createdAt: string;
}

export interface WorkspaceMemberView {
  userId: string;
  email: string;
  role: WorkspaceRole;
  createdAt: string;
}

// Port for workspace persistence and membership lookups. The guard depends on
// `findMembership`; tasks depend on the workspace id, never on another table.
export interface WorkspaceRepository {
  createWithOwner(workspace: Workspace): Promise<void>;
  listForUser(userId: string): Promise<Workspace[]>;
  findById(workspaceId: string): Promise<Workspace | null>;
  findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMembership | null>;
  listMembers(workspaceId: string): Promise<WorkspaceMemberView[]>;
  addMember(membership: WorkspaceMembership): Promise<void>;
  rename(
    workspaceId: string,
    ownerId: string,
    name: string,
  ): Promise<Workspace | null>;
  delete(workspaceId: string, ownerId: string): Promise<boolean>;
}

export const WORKSPACE_REPOSITORY = Symbol('WorkspaceRepository');
