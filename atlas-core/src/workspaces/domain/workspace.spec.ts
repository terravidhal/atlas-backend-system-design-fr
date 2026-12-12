import { WorkspaceDomainError } from './workspace-errors.js';
import { normalizeWorkspaceName, Workspace } from './workspace.js';

const OWNER_ID = '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f';

describe('Workspace', () => {
  it('creates a workspace with a trimmed name', () => {
    const workspace = Workspace.create('  Product  ', OWNER_ID);
    const primitives = workspace.toPrimitives();

    expect(primitives.name).toBe('Product');
    expect(primitives.ownerId).toBe(OWNER_ID);
    expect(primitives.id).toBeDefined();
  });

  it('refuses an empty name', () => {
    expect(() => Workspace.create('   ', OWNER_ID)).toThrow(
      WorkspaceDomainError,
    );
  });

  it('refuses a name longer than 200 characters', () => {
    expect(() => Workspace.create('a'.repeat(201), OWNER_ID)).toThrow(
      WorkspaceDomainError,
    );
  });

  it('refuses an empty owner', () => {
    expect(() => Workspace.create('Product', '  ')).toThrow(
      WorkspaceDomainError,
    );
  });

  it('normalizes a name for rename', () => {
    expect(normalizeWorkspaceName('  New name  ')).toBe('New name');
  });

  it('restores a workspace and exposes its id and owner', () => {
    const primitives = {
      id: '9f1d1c2e-3b4a-4c5d-8e6f-7a8b9c0d1e2f',
      name: 'Stored workspace',
      ownerId: OWNER_ID,
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
    };

    const workspace = Workspace.restore(primitives);

    expect(workspace.id).toBe(primitives.id);
    expect(workspace.ownerId).toBe(OWNER_ID);
    expect(workspace.toPrimitives()).toEqual(primitives);
  });
});
