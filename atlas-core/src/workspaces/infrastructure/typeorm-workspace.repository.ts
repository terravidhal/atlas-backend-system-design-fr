import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { WorkspaceMemberEntity } from '../../database/entities/workspace-member.entity.js';
import { WorkspaceEntity } from '../../database/entities/workspace.entity.js';
import { WorkspaceMemberExistsError } from '../domain/workspace-errors.js';
import type {
  WorkspaceMemberView,
  WorkspaceMembership,
  WorkspaceRepository,
} from '../domain/workspace-repository.js';
import type { WorkspaceRole } from '../domain/workspace.js';
import { Workspace } from '../domain/workspace.js';

// SQL adapter for workspaces. `createWithOwner` is transactional: a workspace
// without its owner membership would be invisible and unmanageable.
@Injectable()
export class TypeOrmWorkspaceRepository implements WorkspaceRepository {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private readonly repository: Repository<WorkspaceEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async createWithOwner(workspace: Workspace): Promise<void> {
    const primitives = workspace.toPrimitives();

    await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(WorkspaceEntity).insert({
        id: primitives.id,
        name: primitives.name,
        ownerId: primitives.ownerId,
        createdAt: new Date(primitives.createdAt),
        updatedAt: new Date(primitives.updatedAt),
      });

      await manager.getRepository(WorkspaceMemberEntity).insert({
        workspaceId: primitives.id,
        userId: primitives.ownerId,
        role: 'owner',
        createdAt: new Date(primitives.createdAt),
      });
    });
  }

  async listForUser(userId: string): Promise<Workspace[]> {
    const rows = await this.repository
      .createQueryBuilder('workspace')
      .innerJoin(
        WorkspaceMemberEntity,
        'member',
        'member.workspace_id = workspace.id',
      )
      .where('member.user_id = :userId', { userId })
      .orderBy('workspace.created_at', 'ASC')
      .getMany();

    return rows.map((row) => this.toDomain(row));
  }

  async findById(workspaceId: string): Promise<Workspace | null> {
    const row = await this.repository.findOne({ where: { id: workspaceId } });

    return row ? this.toDomain(row) : null;
  }

  async findMembership(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceMembership | null> {
    const row = await this.dataSource
      .getRepository(WorkspaceMemberEntity)
      .findOne({ where: { workspaceId, userId } });

    return row ? toMembership(row) : null;
  }

  async listMembers(workspaceId: string): Promise<WorkspaceMemberView[]> {
    const rows = await this.dataSource
      .getRepository(WorkspaceMemberEntity)
      .createQueryBuilder('member')
      .innerJoin('users', 'user', 'user.id = member.user_id')
      .select('member.user_id', 'userId')
      .addSelect('user.email', 'email')
      .addSelect('member.role', 'role')
      .addSelect('member.created_at', 'createdAt')
      .where('member.workspace_id = :workspaceId', { workspaceId })
      .orderBy('member.created_at', 'ASC')
      .getRawMany<{
        userId: string;
        email: string;
        role: WorkspaceRole;
        createdAt: Date;
      }>();

    return rows.map((row) => ({
      userId: row.userId,
      email: row.email,
      role: row.role,
      createdAt: new Date(row.createdAt).toISOString(),
    }));
  }

  async addMember(membership: WorkspaceMembership): Promise<void> {
    try {
      await this.dataSource.getRepository(WorkspaceMemberEntity).insert({
        workspaceId: membership.workspaceId,
        userId: membership.userId,
        role: membership.role,
        createdAt: new Date(membership.createdAt),
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new WorkspaceMemberExistsError();
      }

      throw error;
    }
  }

  async rename(
    workspaceId: string,
    ownerId: string,
    name: string,
  ): Promise<Workspace | null> {
    const result = await this.repository.update(
      { id: workspaceId, ownerId },
      { name, updatedAt: new Date() },
    );

    if ((result.affected ?? 0) === 0) {
      return null;
    }

    return this.findById(workspaceId);
  }

  async delete(workspaceId: string, ownerId: string): Promise<boolean> {
    const result = await this.repository.delete({ id: workspaceId, ownerId });

    return (result.affected ?? 0) > 0;
  }

  private toDomain(row: WorkspaceEntity): Workspace {
    return Workspace.restore({
      id: row.id,
      name: row.name,
      ownerId: row.ownerId,
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
    });
  }
}

function toMembership(row: WorkspaceMemberEntity): WorkspaceMembership {
  return {
    workspaceId: row.workspaceId,
    userId: row.userId,
    role: row.role as WorkspaceRole,
    createdAt: new Date(row.createdAt).toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string };
  }).driverError;

  return driverError?.code === '23505';
}
