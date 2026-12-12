import type { Task } from './task.js';
import type { TaskStatus } from './task-status.js';

export interface TaskPage {
  items: Task[];
  total: number;
}

export interface ListTasksInput {
  workspaceId: string;
  page: number;
  limit: number;
  status?: TaskStatus;
}

// Port for task persistence. Every method is scoped by workspace: there is no
// "find by id alone", so a repository caller cannot accidentally bypass tenant
// isolation. The service depends on this interface, not on TypeORM.
export interface TaskRepository {
  create(task: Task): Promise<void>;
  findById(id: string, workspaceId: string): Promise<Task | null>;
  list(input: ListTasksInput): Promise<TaskPage>;
  update(task: Task): Promise<void>;
  delete(id: string, workspaceId: string): Promise<boolean>;
}

export const TASK_REPOSITORY = Symbol('TaskRepository');
