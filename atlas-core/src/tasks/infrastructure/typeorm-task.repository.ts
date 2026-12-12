import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TaskEntity } from '../../database/entities/task.entity.js';
import type {
  ListTasksInput,
  TaskPage,
  TaskRepository,
} from '../domain/task-repository.js';
import { Task } from '../domain/task.js';
import type { TaskStatus } from '../domain/task-status.js';

// SQL adapter for the task repository port. It is the only place that knows
// the table name and the column layout. Every read and write is filtered by
// `workspace_id`, which is the second line of defence behind the resource
// guard: even a buggy service cannot return another workspace's task.
@Injectable()
export class TypeOrmTaskRepository implements TaskRepository {
  constructor(
    @InjectRepository(TaskEntity)
    private readonly repository: Repository<TaskEntity>,
  ) {}

  async create(task: Task): Promise<void> {
    await this.repository.insert(this.toRow(task));
  }

  async findById(id: string, workspaceId: string): Promise<Task | null> {
    const row = await this.repository.findOne({
      where: { id, workspaceId },
    });

    return row ? this.toDomain(row) : null;
  }

  async list(input: ListTasksInput): Promise<TaskPage> {
    const where = input.status
      ? { workspaceId: input.workspaceId, status: input.status }
      : { workspaceId: input.workspaceId };

    const [rows, total] = await this.repository.findAndCount({
      where,
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (input.page - 1) * input.limit,
      take: input.limit,
    });

    return { items: rows.map((row) => this.toDomain(row)), total };
  }

  async update(task: Task): Promise<void> {
    await this.repository.update(
      { id: task.id, workspaceId: task.toPrimitives().workspaceId },
      this.toRow(task),
    );
  }

  async delete(id: string, workspaceId: string): Promise<boolean> {
    const result = await this.repository.delete({ id, workspaceId });

    return (result.affected ?? 0) > 0;
  }

  private toRow(task: Task): TaskEntity {
    const primitives = task.toPrimitives();

    return {
      id: primitives.id,
      workspaceId: primitives.workspaceId,
      title: primitives.title,
      description: primitives.description,
      status: primitives.status,
      createdAt: new Date(primitives.createdAt),
      updatedAt: new Date(primitives.updatedAt),
    };
  }

  private toDomain(row: TaskEntity): Task {
    return Task.restore({
      id: row.id,
      // Rows are only loaded through a workspace filter, so the column is set.
      workspaceId: row.workspaceId as string,
      title: row.title,
      description: row.description,
      status: row.status as TaskStatus,
      createdAt: new Date(row.createdAt).toISOString(),
      updatedAt: new Date(row.updatedAt).toISOString(),
    });
  }
}
