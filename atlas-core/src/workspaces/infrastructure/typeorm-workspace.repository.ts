import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, QueryFailedError, Repository } from 'typeorm';
import { UserEntity } from '../../database/entities/user.entity.js';
import { WorkspaceMemberEntity } from '../../database/entities/workspace-member.entity.js';
import { WorkspaceEntity } from '../../database/entities/workspace.entity.js';
import { WorkspaceMemberExistsError } from '../domain/workspace-errors.js';
import type {
  WorkspaceAuthorizationContext,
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

  // One query answers both authorization questions: does the account still
  // exist, and is it a member of this workspace? A LEFT JOIN keeps the account
  // row visible when the membership is missing, so the guard can still tell a
  // deleted account (401) from a non-member (404) without a second round trip.
  // This read model joins `users`; it does not duplicate any user rule.
  async findAuthorizationContext(
    workspaceId: string,
    userId: string,
  ): Promise<WorkspaceAuthorizationContext | null> {
    const row = await this.dataSource
      .getRepository(UserEntity)
      .createQueryBuilder('user')
      .leftJoin(
        WorkspaceMemberEntity,
        'member',
        'member.user_id = user.id AND member.workspace_id = :workspaceId',
        { workspaceId },
      )
      .select('user.id', 'userId')
      .addSelect('user.email', 'email')
      .addSelect('member.workspace_id', 'membershipWorkspaceId')
      .addSelect('member.user_id', 'membershipUserId')
      .addSelect('member.role', 'membershipRole')
      .addSelect('member.created_at', 'membershipCreatedAt')
      .where('user.id = :userId', { userId })
      .getRawOne<{
        userId: string;
        email: string;
        membershipWorkspaceId: string | null;
        membershipUserId: string | null;
        membershipRole: WorkspaceRole | null;
        membershipCreatedAt: Date | null;
      }>();

    if (!row) {
      return null;
    }

    return {
      user: { id: row.userId, email: row.email },
      membership:
        row.membershipWorkspaceId === null
          ? null
          : {
              workspaceId: row.membershipWorkspaceId,
              userId: row.membershipUserId as string,
              role: row.membershipRole as WorkspaceRole,
              createdAt: new Date(
                row.membershipCreatedAt as Date,
              ).toISOString(),
            },
    };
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

function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const driverError = (error as QueryFailedError & {
    driverError?: { code?: string };
  }).driverError;

  return driverError?.code === '23505';
}
