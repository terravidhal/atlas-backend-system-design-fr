import { Task } from './task.js';
import { TaskDomainError } from './task-errors.js';

const WORKSPACE_ID = '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f';

describe('Task', () => {
  it('creates a task in todo status with a trimmed title', () => {
    const task = Task.create({
      workspaceId: WORKSPACE_ID,
      title: '  Write the baseline  ',
    });

    const primitives = task.toPrimitives();

    expect(primitives.workspaceId).toBe(WORKSPACE_ID);
    expect(primitives.title).toBe('Write the baseline');
    expect(primitives.description).toBeNull();
    expect(primitives.status).toBe('todo');
    expect(primitives.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(primitives.createdAt).toBe(primitives.updatedAt);
  });

  it('rejects an empty title', () => {
    expect(() =>
      Task.create({ workspaceId: WORKSPACE_ID, title: '   ' }),
    ).toThrow(TaskDomainError);
  });

  it('rejects an empty workspace', () => {
    expect(() =>
      Task.create({ workspaceId: '  ', title: 'Task' }),
    ).toThrow(TaskDomainError);
  });

  it('rejects a title longer than 200 characters', () => {
    expect(() =>
      Task.create({ workspaceId: WORKSPACE_ID, title: 'a'.repeat(201) }),
    ).toThrow(TaskDomainError);
  });

  it('stores a blank description as null', () => {
    const task = Task.create({
      workspaceId: WORKSPACE_ID,
      title: 'Task',
      description: '   ',
    });

    expect(task.toPrimitives().description).toBeNull();
  });

  it('rejects a description longer than 5000 characters', () => {
    expect(() =>
      Task.create({
        workspaceId: WORKSPACE_ID,
        title: 'Task',
        description: 'a'.repeat(5001),
      }),
    ).toThrow(TaskDomainError);
  });

  it('updates fields and moves the updated date forward', () => {
    const task = Task.create({
      workspaceId: WORKSPACE_ID,
      title: 'Old',
      description: 'Before',
    });
    const created = task.toPrimitives().createdAt;

    task.update({
      title: '  New  ',
      description: ' After ',
      status: 'in_progress',
    });

    const primitives = task.toPrimitives();

    expect(primitives.title).toBe('New');
    expect(primitives.description).toBe('After');
    expect(primitives.status).toBe('in_progress');
    expect(primitives.createdAt).toBe(created);
    expect(new Date(primitives.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created).getTime(),
    );
  });

  it('keeps the existing status when only the title changes', () => {
    const task = Task.create({ workspaceId: WORKSPACE_ID, title: 'Task' });
    task.update({ status: 'done' });
    task.update({ title: 'Renamed' });

    expect(task.toPrimitives().status).toBe('done');
    expect(task.toPrimitives().title).toBe('Renamed');
  });

  it('restores a task without changing its data', () => {
    const primitives = {
      id: '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f',
      workspaceId: WORKSPACE_ID,
      title: 'Stored task',
      description: 'From the database',
      status: 'done' as const,
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:05:00.000Z',
    };

    expect(Task.restore(primitives).toPrimitives()).toEqual(primitives);
  });
});
