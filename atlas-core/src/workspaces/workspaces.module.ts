import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { WorkspaceMemberEntity } from '../database/entities/workspace-member.entity.js';
import { WorkspaceEntity } from '../database/entities/workspace.entity.js';
import { UsersModule } from '../users/users.module.js';
import { WORKSPACE_REPOSITORY } from './domain/workspace-repository.js';
import { TypeOrmWorkspaceRepository } from './infrastructure/typeorm-workspace.repository.js';
import { WorkspaceAccessGuard } from './workspace-access.guard.js';
import { WorkspacesController } from './workspaces.controller.js';
import { WorkspacesService } from './workspaces.service.js';

// The workspaces module owns the workspace and membership tables. It exports
// WorkspaceAccessGuard so the tasks module can require membership on its nested
// routes.
@Module({
  imports: [
    UsersModule,
    AuthModule,
    TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMemberEntity]),
  ],
  controllers: [WorkspacesController],
  providers: [
    WorkspacesService,
    WorkspaceAccessGuard,
    {
      provide: WORKSPACE_REPOSITORY,
      useClass: TypeOrmWorkspaceRepository,
    },
  ],
  // The guard and its service are exported because the tasks module applies
  // the membership guard on its nested routes.
  exports: [WorkspaceAccessGuard, WorkspacesService],
})
export class WorkspacesModule {}
