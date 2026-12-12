import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticatedUser } from '../auth/current-user.decorator.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { AddWorkspaceMemberDto } from './dto/add-workspace-member.dto.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import type { WorkspaceMemberView } from './domain/workspace-repository.js';
import type { WorkspacePrimitives } from './domain/workspace.js';
import { WorkspaceAccessGuard } from './workspace-access.guard.js';
import { WorkspaceRoles } from './workspace-roles.decorator.js';
import { WorkspacesService } from './workspaces.service.js';

// All workspace routes require a valid access token. Routes with a
// `:workspaceId` also require membership (WorkspaceAccessGuard). Owner-only
// actions are marked with @WorkspaceRoles('owner').
@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspaces: WorkspacesService) {}

  @Post()
  @HttpCode(201)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateWorkspaceDto,
  ): Promise<WorkspacePrimitives> {
    return this.workspaces.create(user.id, input.name);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<WorkspacePrimitives[]> {
    return this.workspaces.list(user.id);
  }

  @Get(':workspaceId')
  @UseGuards(WorkspaceAccessGuard)
  get(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
  ): Promise<WorkspacePrimitives> {
    return this.workspaces.get(workspaceId);
  }

  @Patch(':workspaceId')
  @UseGuards(WorkspaceAccessGuard)
  @WorkspaceRoles('owner')
  rename(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Body() input: CreateWorkspaceDto,
  ): Promise<WorkspacePrimitives> {
    return this.workspaces.rename(workspaceId, user.id, input.name);
  }

  @Delete(':workspaceId')
  @UseGuards(WorkspaceAccessGuard)
  @WorkspaceRoles('owner')
  @HttpCode(204)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
  ): Promise<void> {
    return this.workspaces.remove(workspaceId, user.id);
  }

  @Get(':workspaceId/members')
  @UseGuards(WorkspaceAccessGuard)
  listMembers(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
  ): Promise<WorkspaceMemberView[]> {
    return this.workspaces.listMembers(workspaceId);
  }

  @Post(':workspaceId/members')
  @UseGuards(WorkspaceAccessGuard)
  @WorkspaceRoles('owner')
  @HttpCode(201)
  addMember(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Body() input: AddWorkspaceMemberDto,
  ): Promise<{ userId: string; email: string; role: 'member' }> {
    return this.workspaces.addMember(workspaceId, input.email);
  }
}
