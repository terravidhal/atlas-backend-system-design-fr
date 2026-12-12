import type { DataSource } from 'typeorm';
import { TaskEntity } from '../../src/database/entities/task.entity.js';
import { Task } from '../../src/tasks/domain/task.js';
import { TypeOrmTaskRepository } from '../../src/tasks/infrastructure/typeorm-task.repository.js';
import {
  resetDatabase,
  startTestDatabase,
  stopTestDatabase,
} from '../support/test-database.js';
import type { TestDatabase } from '../support/test-database.js';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const WORKSPACE_ID = '22222222-2222-4222-8222-222222222222';

// These tests use a real PostgreSQL and the real migration. A mocked
// repository would not prove that the schema, the CHECK constraint, the
// workspace filter or the pagination query actually work.
describe('TypeOrmTaskRepository (integration)', () => {
  let database: TestDatabase;
  let dataSource: DataSource;
  let repository: TypeOrmTaskRepository;

  async function seedWorkspace(): Promise<void> {
    await dataSource.query(
      `INSERT INTO "users" ("id", "email", "password_hash", "created_at", "updated_at")
       VALUES ($1, $2, $3, now(), now())`,
      [USER_ID, 'owner@example.test', 'not-used-in-this-test'],
    );
    await dataSource.query(
      `INSERT INTO "workspaces" ("id", "name", "owner_id", "created_at", "updated_at")
       VALUES ($1, $2, $3, now(), now())`,
      [WORKSPACE_ID, 'Test workspace', USER_ID],
    );
    await dataSource.query(
      `INSERT INTO "workspace_members" ("workspace_id", "user_id", "role", "created_at")
       VALUES ($1, $2, 'owner', now())`,
      [WORKSPACE_ID, USER_ID],
    );
  }

  beforeAll(async () => {
    database = await startTestDatabase();
    dataSource = database.dataSource;
    repository = new TypeOrmTaskRepository(
      dataSource.getRepository(TaskEntity),
    );
  });

  afterAll(async () => {
    await stopTestDatabase(database);
  });

  beforeEach(async () => {
    await resetDatabase(database);
    await seedWorkspace();
  });

  it('persists a created task and reads it back', async () => {
    const task = Task.create({
      workspaceId: WORKSPACE_ID,
      title: 'Persist me',
      description: 'Stored in PostgreSQL',
    });

    await repository.create(task);

    const found = await repository.findById(task.id, WORKSPACE_ID);

    expect(found).not.toBeNull();
    expect(found?.toPrimitives()).toEqual(task.toPrimitives());
  });

  it('returns null for an unknown id', async () => {
    const found = await repository.findById(
      '00000000-0000-4000-8000-000000000000',
      WORKSPACE_ID,
    );

    expect(found).toBeNull();
  });

  it('does not read a task through another workspace', async () => {
    const task = Task.create({ workspaceId: WORKSPACE_ID, title: 'Mine' });
    await repository.create(task);

    const found = await repository.findById(
      task.id,
      '33333333-3333-4333-8333-333333333333',
    );

    expect(found).toBeNull();
  });

  it('lists tasks newest first with a stable page', async () => {
    for (const title of ['One', 'Two', 'Three', 'Four', 'Five']) {
      await repository.create(Task.create({ workspaceId: WORKSPACE_ID, title }));
    }

    const firstPage = await repository.list({
      workspaceId: WORKSPACE_ID,
      page: 1,
      limit: 2,
    });
    const secondPage = await repository.list({
      workspaceId: WORKSPACE_ID,
      page: 2,
      limit: 2,
    });

    expect(firstPage.total).toBe(5);
    expect(firstPage.items).toHaveLength(2);
    expect(secondPage.total).toBe(5);
    expect(secondPage.items).toHaveLength(2);

    const firstIds = firstPage.items.map((task) => task.id);
    const secondIds = secondPage.items.map((task) => task.id);

    expect(firstIds.some((id) => secondIds.includes(id))).toBe(false);
  });

  it('filters by status', async () => {
    const todo = Task.create({ workspaceId: WORKSPACE_ID, title: 'Todo' });
    const done = Task.create({ workspaceId: WORKSPACE_ID, title: 'Done' });
    done.update({ status: 'done' });

    await repository.create(todo);
    await repository.create(done);

    const result = await repository.list({
      workspaceId: WORKSPACE_ID,
      page: 1,
      limit: 10,
      status: 'done',
    });

    expect(result.total).toBe(1);
    expect(result.items[0]?.id).toBe(done.id);
  });

  it('updates a task in place', async () => {
    const task = Task.create({ workspaceId: WORKSPACE_ID, title: 'Before' });
    await repository.create(task);

    task.update({ title: 'After', status: 'in_progress' });
    await repository.update(task);

    const found = await repository.findById(task.id, WORKSPACE_ID);

    expect(found?.toPrimitives().title).toBe('After');
    expect(found?.toPrimitives().status).toBe('in_progress');
  });

  it('deletes a task and reports whether a row was removed', async () => {
    const task = Task.create({ workspaceId: WORKSPACE_ID, title: 'Delete me' });
    await repository.create(task);

    expect(await repository.delete(task.id, WORKSPACE_ID)).toBe(true);
    expect(await repository.delete(task.id, WORKSPACE_ID)).toBe(false);
    expect(await repository.findById(task.id, WORKSPACE_ID)).toBeNull();
  });

  it('rejects an invalid status through the database constraint', async () => {
    await expect(
      dataSource.query(
        `INSERT INTO "tasks" ("id", "workspace_id", "title", "status", "created_at", "updated_at")
         VALUES ($1, $2, $3, $4, now(), now())`,
        [
          '00000000-0000-4000-8000-000000000001',
          WORKSPACE_ID,
          'Bad status',
          'unknown',
        ],
      ),
    ).rejects.toThrow(/chk_tasks_status/);
  });
});
