import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { normalizeEmail, User } from '../users/domain/user.js';
import { UserDomainError } from '../users/domain/user-errors.js';
import { UsersService } from '../users/users.service.js';
import type { WorkspaceMembership } from './domain/workspace-repository.js';
import type { WorkspaceRepository } from './domain/workspace-repository.js';
import { WORKSPACE_REPOSITORY } from './domain/workspace-repository.js';
import { WorkspaceMemberExistsError, WorkspaceDomainError } from './domain/workspace-errors.js';
import type { WorkspacePrimitives } from './domain/workspace.js';
import { Workspace, normalizeWorkspaceName } from './domain/workspace.js';

// Application service for workspaces. The resource guard already checked
// membership and role; this service still scopes rename and delete by owner id,
// so a guard mistake cannot widen access.
@Injectable()
export class WorkspacesService {
  constructor(
    @Inject(WORKSPACE_REPOSITORY)
    private readonly repository: WorkspaceRepository,
    private readonly users: UsersService,
  ) {}

  async create(userId: string, name: string): Promise<WorkspacePrimitives> {
    return this.guard(async () => {
      const workspace = Workspace.create(name, userId);
      await this.repository.createWithOwner(workspace);

      return workspace.toPrimitives();
    });
  }

  async list(userId: string): Promise<WorkspacePrimitives[]> {
    const workspaces = await this.repository.listForUser(userId);

    return workspaces.map((workspace) => workspace.toPrimitives());
  }

  async get(workspaceId: string): Promise<WorkspacePrimitives> {
    const workspace = await this.repository.findById(workspaceId);

    if (!workspace) {
      throw this.notFound();
    }

    return workspace.toPrimitives();
  }

  async rename(
    workspaceId: string,
    ownerId: string,
    name: string,
  ): Promise<WorkspacePrimitives> {
    return this.guard(async () => {
      const workspace = await this.repository.rename(
        workspaceId,
        ownerId,
        normalizeWorkspaceName(name),
      );

      if (!workspace) {
        throw this.notFound();
      }

      return workspace.toPrimitives();
    });
  }

  async remove(workspaceId: string, ownerId: string): Promise<void> {
    const deleted = await this.repository.delete(workspaceId, ownerId);

    if (!deleted) {
      throw this.notFound();
    }
  }

  findMembership(
    userId: string,
    workspaceId: string,
  ): Promise<WorkspaceMembership | null> {
    return this.repository.findMembership(workspaceId, userId);
  }

  listMembers(workspaceId: string) {
    return this.repository.listMembers(workspaceId);
  }

  async addMember(
    workspaceId: string,
    email: string,
  ): Promise<{ userId: string; email: string; role: 'member' }> {
    const user = await this.findUserByEmail(email);

    if (!user) {
      throw new NotFoundException({
        type: 'https://atlas-core.dev/problems/user-not-found',
        title: 'User not found',
        status: 404,
        detail: 'No account exists with this email.',
      });
    }

    try {
      await this.repository.addMember({
        workspaceId,
        userId: user.id,
        role: 'member',
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof WorkspaceMemberExistsError) {
        throw new ConflictException({
          type: 'https://atlas-core.dev/problems/member-exists',
          title: 'Member already exists',
          status: 409,
          detail: 'This user is already a member of the workspace.',
        });
      }

      throw error;
    }

    return { userId: user.id, email: user.email, role: 'member' };
  }

  private async findUserByEmail(email: string): Promise<User | null> {
    try {
      return await this.users.findByEmail(normalizeEmail(email));
    } catch (error) {
      if (error instanceof UserDomainError) {
        return null;
      }

      throw error;
    }
  }

  private async guard<T>(action: () => T | Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof WorkspaceDomainError) {
        throw new BadRequestException({
          type: 'https://atlas-core.dev/problems/invalid-workspace',
          title: 'Invalid workspace',
          status: 400,
          detail: error.message,
        });
      }

      throw error;
    }
  }

  private notFound(): NotFoundException {
    return new NotFoundException({
      type: 'https://atlas-core.dev/problems/workspace-not-found',
      title: 'Workspace not found',
      status: 404,
      detail: 'No workspace exists with this id, or you are not a member.',
    });
  }
}
