import { BadRequestException, NotFoundException } from '@nestjs/common';
import type {
  ListTasksInput,
  TaskPage,
  TaskRepository,
} from './domain/task-repository.js';
import type { Task } from './domain/task.js';
import { TasksService } from './tasks.service.js';

const WORKSPACE_ID = '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f';
const OTHER_WORKSPACE_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

class InMemoryTaskRepository implements TaskRepository {
  readonly rows = new Map<string, Task>();

  async create(task: Task): Promise<void> {
    this.rows.set(task.id, task);
  }

  async findById(id: string, workspaceId: string): Promise<Task | null> {
    const task = this.rows.get(id);

    return task?.toPrimitives().workspaceId === workspaceId ? task : null;
  }

  async list(input: ListTasksInput): Promise<TaskPage> {
    const all = [...this.rows.values()].filter(
      (task) =>
        task.toPrimitives().workspaceId === input.workspaceId &&
        (!input.status || task.toPrimitives().status === input.status),
    );
    const start = (input.page - 1) * input.limit;

    return {
      items: all.slice(start, start + input.limit),
      total: all.length,
    };
  }

  async update(task: Task): Promise<void> {
    this.rows.set(task.id, task);
  }

  async delete(id: string, workspaceId: string): Promise<boolean> {
    const task = this.rows.get(id);

    if (task?.toPrimitives().workspaceId !== workspaceId) {
      return false;
    }

    return this.rows.delete(id);
  }
}

describe('TasksService', () => {
  let repository: InMemoryTaskRepository;
  let service: TasksService;

  beforeEach(() => {
    repository = new InMemoryTaskRepository();
    service = new TasksService(repository);
  });

  it('creates a task and returns plain data', async () => {
    const created = await service.create(WORKSPACE_ID, {
      title: 'Measure first',
    });

    expect(created.title).toBe('Measure first');
    expect(created.status).toBe('todo');
    expect(created.workspaceId).toBe(WORKSPACE_ID);
    expect(repository.rows.size).toBe(1);
  });

  it('maps a domain error to a 400 problem', async () => {
    await expect(
      service.create(WORKSPACE_ID, { title: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns a 404 for an unknown id', async () => {
    await expect(
      service.findOne(WORKSPACE_ID, 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns a 404 for a task in another workspace', async () => {
    const created = await service.create(WORKSPACE_ID, { title: 'Mine' });

    await expect(
      service.findOne(OTHER_WORKSPACE_ID, created.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('reads an existing task by id', async () => {
    const created = await service.create(WORKSPACE_ID, { title: 'Read me' });

    await expect(
      service.findOne(WORKSPACE_ID, created.id),
    ).resolves.toMatchObject({
      id: created.id,
      title: 'Read me',
    });
  });

  it('lists tasks with page, limit and total', async () => {
    await service.create(WORKSPACE_ID, { title: 'One' });
    await service.create(WORKSPACE_ID, { title: 'Two' });
    await service.create(WORKSPACE_ID, { title: 'Three' });

    const page = await service.list(WORKSPACE_ID, { page: 1, limit: 2 });

    expect(page.items).toHaveLength(2);
    expect(page.page).toBe(1);
    expect(page.limit).toBe(2);
    expect(page.total).toBe(3);
  });

  it('does not list tasks from another workspace', async () => {
    await service.create(WORKSPACE_ID, { title: 'Mine' });
    await service.create(OTHER_WORKSPACE_ID, { title: 'Other' });

    const page = await service.list(WORKSPACE_ID, { page: 1, limit: 10 });

    expect(page.items.map((task) => task.title)).toEqual(['Mine']);
  });

  it('filters the list by status', async () => {
    const first = await service.create(WORKSPACE_ID, { title: 'Todo' });
    const second = await service.create(WORKSPACE_ID, { title: 'Done' });
    await service.update(WORKSPACE_ID, second.id, { status: 'done' });

    const done = await service.list(WORKSPACE_ID, {
      page: 1,
      limit: 10,
      status: 'done',
    });

    expect(done.items.map((task) => task.id)).toEqual([second.id]);
    expect(first.status).toBe('todo');
  });

  it('updates an existing task', async () => {
    const created = await service.create(WORKSPACE_ID, { title: 'Before' });

    const updated = await service.update(WORKSPACE_ID, created.id, {
      title: 'After',
      status: 'done',
    });

    expect(updated.title).toBe('After');
    expect(updated.status).toBe('done');
  });

  it('returns a 404 when updating an unknown id', async () => {
    await expect(
      service.update(WORKSPACE_ID, 'missing', { title: 'X' }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('removes an existing task and rejects a second removal', async () => {
    const created = await service.create(WORKSPACE_ID, { title: 'Delete me' });

    await service.remove(WORKSPACE_ID, created.id);

    expect(repository.rows.size).toBe(0);
    await expect(
      service.remove(WORKSPACE_ID, created.id),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
