import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { CreateTaskDto } from './dto/create-task.dto.js';
import type { ListTasksDto } from './dto/list-tasks.dto.js';
import type { UpdateTaskDto } from './dto/update-task.dto.js';
import type { TaskRepository } from './domain/task-repository.js';
import { TASK_REPOSITORY } from './domain/task-repository.js';
import { TaskDomainError } from './domain/task-errors.js';
import type { TaskPrimitives } from './domain/task.js';
import { Task } from './domain/task.js';

export interface TaskListResult {
  items: TaskPrimitives[];
  page: number;
  limit: number;
  total: number;
}

// Application service for tasks. Every use case takes a workspace id: the
// resource guard has already checked membership, and the repository filters by
// workspace as well. A task from another workspace is indistinguishable from a
// missing one (both produce a 404).
@Injectable()
export class TasksService {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly repository: TaskRepository,
  ) {}

  async create(
    workspaceId: string,
    input: CreateTaskDto,
  ): Promise<TaskPrimitives> {
    return this.guard(async () => {
      const task = Task.create({
        workspaceId,
        title: input.title,
        description: input.description,
      });
      await this.repository.create(task);

      return task.toPrimitives();
    });
  }

  async findOne(workspaceId: string, id: string): Promise<TaskPrimitives> {
    const task = await this.repository.findById(id, workspaceId);

    if (!task) {
      throw this.notFound(id);
    }

    return task.toPrimitives();
  }

  async list(
    workspaceId: string,
    query: ListTasksDto,
  ): Promise<TaskListResult> {
    const page = query.page;
    const limit = query.limit;
    const result = await this.repository.list({
      workspaceId,
      page,
      limit,
      status: query.status,
    });

    return {
      items: result.items.map((task) => task.toPrimitives()),
      page,
      limit,
      total: result.total,
    };
  }

  async update(
    workspaceId: string,
    id: string,
    input: UpdateTaskDto,
  ): Promise<TaskPrimitives> {
    const task = await this.repository.findById(id, workspaceId);

    if (!task) {
      throw this.notFound(id);
    }

    return this.guard(async () => {
      task.update(input);
      await this.repository.update(task);

      return task.toPrimitives();
    });
  }

  async remove(workspaceId: string, id: string): Promise<void> {
    const deleted = await this.repository.delete(id, workspaceId);

    if (!deleted) {
      throw this.notFound(id);
    }
  }

  private async guard<T>(action: () => T | Promise<T>): Promise<T> {
    try {
      return await action();
    } catch (error) {
      if (error instanceof TaskDomainError) {
        throw new BadRequestException({
          type: 'https://atlas-core.dev/problems/invalid-task',
          title: 'Invalid task',
          status: 400,
          detail: error.message,
        });
      }

      throw error;
    }
  }

  private notFound(id: string): NotFoundException {
    return new NotFoundException({
      type: 'https://atlas-core.dev/problems/task-not-found',
      title: 'Task not found',
      status: 404,
      detail: `No task exists with id ${id} in this workspace.`,
    });
  }
}
