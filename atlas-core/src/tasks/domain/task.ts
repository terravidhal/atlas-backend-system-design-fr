import { randomUUID } from 'node:crypto';
import type { TaskStatus } from './task-status.js';
import { TaskDomainError } from './task-errors.js';

const TITLE_MAX_LENGTH = 200;
const DESCRIPTION_MAX_LENGTH = 5000;

export interface TaskPrimitives {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  workspaceId: string;
  title: string;
  description?: string | null;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
}

export interface RestoreTaskInput extends TaskPrimitives {}

// The task is the first business object of the red thread (a task-management
// SaaS). It holds the small set of invariants that must stay true whatever the
// transport: a trimmed, non-empty title, a bounded description and a creation
// date that never changes.
export class Task {
  private constructor(private readonly props: RestoreTaskInput) {}

  static create(input: CreateTaskInput): Task {
    const now = new Date();
    const title = normalizeTitle(input.title);

    return new Task({
      id: randomUUID(),
      workspaceId: requireWorkspaceId(input.workspaceId),
      title,
      description: normalizeDescription(input.description),
      status: 'todo',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
  }

  static restore(input: RestoreTaskInput): Task {
    return new Task({ ...input });
  }

  get id(): string {
    return this.props.id;
  }

  update(input: UpdateTaskInput): void {
    if (input.title !== undefined) {
      this.props.title = normalizeTitle(input.title);
    }

    if (input.description !== undefined) {
      this.props.description = normalizeDescription(input.description);
    }

    if (input.status !== undefined) {
      this.props.status = input.status;
    }

    this.props.updatedAt = new Date().toISOString();
  }

  toPrimitives(): TaskPrimitives {
    return { ...this.props };
  }
}

function normalizeTitle(value: string): string {
  const title = typeof value === 'string' ? value.trim() : '';

  if (title.length === 0) {
    throw new TaskDomainError('Task title must not be empty.');
  }

  if (title.length > TITLE_MAX_LENGTH) {
    throw new TaskDomainError(
      `Task title must be at most ${TITLE_MAX_LENGTH} characters.`,
    );
  }

  return title;
}

function requireWorkspaceId(value: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TaskDomainError('Task workspace must not be empty.');
  }

  return value;
}

function normalizeDescription(value: string | null | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  const description = value.trim();

  if (description.length === 0) {
    return null;
  }

  if (description.length > DESCRIPTION_MAX_LENGTH) {
    throw new TaskDomainError(
      `Task description must be at most ${DESCRIPTION_MAX_LENGTH} characters.`,
    );
  }

  return description;
}
