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

// Everything the resource guard needs to authorize one request, fetched in a
// single round trip: the account (still alive?) and the membership (allowed?).
// `null` means the account no longer exists; a context with a `null` membership
// means the account exists but is not a member of this workspace.
export interface WorkspaceAuthorizationContext {
  user: { id: string; email: string };
  membership: WorkspaceMembership | null;
}

// Port for workspace persistence and membership lookups. The guard depends on
// `findAuthorizationContext`; tasks depend on the workspace id, never on
// another table.
export interface WorkspaceRepository {
  createWithOwner(workspace: Workspace): Promise<void>;
  listForUser(userId: string): Promise<Workspace[]>;
  findById(workspaceId: string): Promise<Workspace | null>;
  findAuthorizationContext(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceAuthorizationContext | null>;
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
