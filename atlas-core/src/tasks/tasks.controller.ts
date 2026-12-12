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
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { WorkspaceAccessGuard } from '../workspaces/workspace-access.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { ListTasksDto } from './dto/list-tasks.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import type { TaskListResult } from './tasks.service.js';
import { TasksService } from './tasks.service.js';
import type { TaskPrimitives } from './domain/task.js';

// Tasks live under a workspace. Both guards run on every route: a valid access
// token (JwtAuthGuard) and a membership on the workspace (WorkspaceAccessGuard).
// The controller stays thin: it validates, routes and translates transport.
@Controller('workspaces/:workspaceId/tasks')
@UseGuards(JwtAuthGuard, WorkspaceAccessGuard)
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  @HttpCode(201)
  create(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Body() input: CreateTaskDto,
  ): Promise<TaskPrimitives> {
    return this.tasks.create(workspaceId, input);
  }

  @Get()
  list(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Query() query: ListTasksDto,
  ): Promise<TaskListResult> {
    return this.tasks.list(workspaceId, query);
  }

  @Get(':id')
  findOne(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<TaskPrimitives> {
    return this.tasks.findOne(workspaceId, id);
  }

  @Patch(':id')
  update(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: UpdateTaskDto,
  ): Promise<TaskPrimitives> {
    return this.tasks.update(workspaceId, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('workspaceId', new ParseUUIDPipe({ version: '4' }))
    workspaceId: string,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<void> {
    return this.tasks.remove(workspaceId, id);
  }
}
