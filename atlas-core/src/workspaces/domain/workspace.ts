import { randomUUID } from 'node:crypto';
import { WorkspaceDomainError } from './workspace-errors.js';

const NAME_MAX_LENGTH = 200;

export const WORKSPACE_ROLES = ['owner', 'member'] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export interface WorkspacePrimitives {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

// A workspace is the tenant. It always has one owner; memberships are stored
// separately so the authorization guard has a single source of truth.
export class Workspace {
  private constructor(private readonly props: WorkspacePrimitives) {}

  static create(name: string, ownerId: string): Workspace {
    const now = new Date().toISOString();

    return new Workspace({
      id: randomUUID(),
      name: normalizeWorkspaceName(name),
      ownerId: requireOwner(ownerId),
      createdAt: now,
      updatedAt: now,
    });
  }

  static restore(input: WorkspacePrimitives): Workspace {
    return new Workspace({ ...input });
  }

  get id(): string {
    return this.props.id;
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  toPrimitives(): WorkspacePrimitives {
    return { ...this.props };
  }
}

export function normalizeWorkspaceName(value: string): string {
  const name = typeof value === 'string' ? value.trim() : '';

  if (name.length === 0) {
    throw new WorkspaceDomainError('Workspace name must not be empty.');
  }

  if (name.length > NAME_MAX_LENGTH) {
    throw new WorkspaceDomainError(
      `Workspace name must be at most ${NAME_MAX_LENGTH} characters.`,
    );
  }

  return name;
}

function requireOwner(value: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new WorkspaceDomainError('Workspace owner must not be empty.');
  }

  return value;
}
