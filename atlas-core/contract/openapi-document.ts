// Source of truth for the atlas-core HTTP contract.
//
// Why this file exists: a client needs a stable, explicit description of every
// route, request body and response. This module is the machine-readable source;
// `npm run openapi:render` writes it to `openapi.yaml` (OpenAPI 3.1.0) and the
// contract tests check live responses against the same schemas.
//
// Keeping the document in TypeScript avoids a second dependency just to parse
// YAML in tests. The generated YAML stays the file a human or an external tool
// reads and versions.

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const problemResponse = (description: string) => ({
  description,
  content: {
    'application/problem+json': { schema: ref('ProblemDetails') },
  },
});

const jsonResponse = (description: string, schema: unknown) => ({
  description,
  content: {
    'application/json': { schema },
  },
});

const uuidParameter = (name: string, description: string) => ({
  name,
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' },
});

const bearer = [{ bearerAuth: [] }];

export const openApiDocument: Record<string, unknown> = {
  openapi: '3.1.0',
  info: {
    title: 'atlas-core',
    version: '0.1.0',
    summary:
      'Small, measurable task-management API with accounts, workspaces and tenants.',
    description:
      'Every error uses RFC 9457 problem+json. Workspace data is isolated by tenant: a non-member receives 404 so the workspace is not revealed.',
    license: { name: 'MIT' },
  },
  servers: [{ url: 'http://127.0.0.1:3000', description: 'Local development' }],
  tags: [
    { name: 'Health', description: 'Liveness and readiness probes.' },
    { name: 'Auth', description: 'Accounts and sessions.' },
    { name: 'Workspaces', description: 'Tenants and their members.' },
    { name: 'Tasks', description: 'Tasks inside a workspace.' },
    { name: 'Observability', description: 'Prometheus metrics.' },
  ],
  security: bearer,
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        operationId: 'getHealth',
        summary: 'Liveness probe',
        security: [],
        responses: {
          '200': jsonResponse('The process is listening.', ref('Health')),
        },
      },
    },
    '/health/ready': {
      get: {
        tags: ['Health'],
        operationId: 'getReadiness',
        summary: 'Readiness probe',
        security: [],
        responses: {
          '200': jsonResponse('The API can read PostgreSQL.', ref('Readiness')),
          '503': problemResponse('PostgreSQL is not responding.'),
        },
      },
    },
    '/metrics': {
      get: {
        tags: ['Observability'],
        operationId: 'getMetrics',
        summary: 'Prometheus metrics',
        security: [],
        responses: {
          '200': {
            description: 'Prometheus text exposition format.',
            content: {
              'text/plain': { schema: { type: 'string' } },
            },
          },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        operationId: 'register',
        summary: 'Create an account',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('RegisterInput') },
          },
        },
        responses: {
          '201': jsonResponse('Account created.', ref('User')),
          '400': problemResponse('Invalid input.'),
          '409': problemResponse('Email already used.'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        operationId: 'login',
        summary: 'Exchange credentials for a token pair',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('LoginInput') },
          },
        },
        responses: {
          '200': jsonResponse('Signed in.', ref('TokenPair')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Invalid credentials.'),
        },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        operationId: 'refresh',
        summary: 'Rotate a refresh token',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('RefreshTokenInput') },
          },
        },
        responses: {
          '200': jsonResponse('New token pair.', ref('TokenPair')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Invalid, expired or reused refresh token.'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        operationId: 'logout',
        summary: 'Revoke a refresh-token family',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('RefreshTokenInput') },
          },
        },
        responses: {
          '204': { description: 'Session revoked.' },
          '400': problemResponse('Invalid input.'),
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        operationId: 'getCurrentUser',
        summary: 'Read the authenticated account',
        responses: {
          '200': jsonResponse('Current account.', ref('CurrentUser')),
          '401': problemResponse('Missing or invalid access token.'),
        },
      },
    },
    '/workspaces': {
      post: {
        tags: ['Workspaces'],
        operationId: 'createWorkspace',
        summary: 'Create a workspace',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('CreateWorkspaceInput') },
          },
        },
        responses: {
          '201': jsonResponse('Workspace created.', ref('Workspace')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Missing or invalid access token.'),
        },
      },
      get: {
        tags: ['Workspaces'],
        operationId: 'listWorkspaces',
        summary: 'List the workspaces the account belongs to',
        responses: {
          '200': jsonResponse('Workspaces of the current account.', {
            type: 'array',
            items: ref('Workspace'),
          }),
          '401': problemResponse('Missing or invalid access token.'),
        },
      },
    },
    '/workspaces/{workspaceId}': {
      get: {
        tags: ['Workspaces'],
        operationId: 'getWorkspace',
        summary: 'Read a workspace',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        responses: {
          '200': jsonResponse('Workspace.', ref('Workspace')),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
      patch: {
        tags: ['Workspaces'],
        operationId: 'renameWorkspace',
        summary: 'Rename a workspace (owner only)',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('CreateWorkspaceInput') },
          },
        },
        responses: {
          '200': jsonResponse('Workspace renamed.', ref('Workspace')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Missing or invalid access token.'),
          '403': problemResponse('The account is a member but not the owner.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
      delete: {
        tags: ['Workspaces'],
        operationId: 'deleteWorkspace',
        summary: 'Delete a workspace (owner only)',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        responses: {
          '204': { description: 'Workspace deleted.' },
          '401': problemResponse('Missing or invalid access token.'),
          '403': problemResponse('The account is a member but not the owner.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
    },
    '/workspaces/{workspaceId}/members': {
      get: {
        tags: ['Workspaces'],
        operationId: 'listWorkspaceMembers',
        summary: 'List the members of a workspace',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        responses: {
          '200': jsonResponse('Members.', {
            type: 'array',
            items: ref('WorkspaceMember'),
          }),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
      post: {
        tags: ['Workspaces'],
        operationId: 'addWorkspaceMember',
        summary: 'Add an existing account as a member (owner only)',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('AddWorkspaceMemberInput') },
          },
        },
        responses: {
          '201': jsonResponse('Member added.', ref('WorkspaceMemberAdded')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Missing or invalid access token.'),
          '403': problemResponse('The account is a member but not the owner.'),
          '404': problemResponse('Workspace or account not found.'),
          '409': problemResponse('The account is already a member.'),
        },
      },
    },
    '/workspaces/{workspaceId}/tasks': {
      post: {
        tags: ['Tasks'],
        operationId: 'createTask',
        summary: 'Create a task in a workspace',
        parameters: [uuidParameter('workspaceId', 'Workspace identifier.')],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('CreateTaskInput') },
          },
        },
        responses: {
          '201': jsonResponse('Task created.', ref('Task')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
      get: {
        tags: ['Tasks'],
        operationId: 'listTasks',
        summary: 'List the tasks of a workspace',
        parameters: [
          uuidParameter('workspaceId', 'Workspace identifier.'),
          {
            name: 'page',
            in: 'query',
            required: false,
            description: 'Page number, starting at 1.',
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            description: 'Page size, between 1 and 100.',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
          },
          {
            name: 'status',
            in: 'query',
            required: false,
            description: 'Filter by status.',
            schema: ref('TaskStatus'),
          },
        ],
        responses: {
          '200': jsonResponse('A page of tasks.', ref('TaskList')),
          '400': problemResponse('Invalid query parameter.'),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Workspace missing or account not a member.'),
        },
      },
    },
    '/workspaces/{workspaceId}/tasks/{id}': {
      get: {
        tags: ['Tasks'],
        operationId: 'getTask',
        summary: 'Read a task',
        parameters: [
          uuidParameter('workspaceId', 'Workspace identifier.'),
          uuidParameter('id', 'Task identifier.'),
        ],
        responses: {
          '200': jsonResponse('Task.', ref('Task')),
          '400': problemResponse('Invalid identifier.'),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Task not found in this workspace.'),
        },
      },
      patch: {
        tags: ['Tasks'],
        operationId: 'updateTask',
        summary: 'Update a task',
        parameters: [
          uuidParameter('workspaceId', 'Workspace identifier.'),
          uuidParameter('id', 'Task identifier.'),
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: ref('UpdateTaskInput') },
          },
        },
        responses: {
          '200': jsonResponse('Task updated.', ref('Task')),
          '400': problemResponse('Invalid input.'),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Task not found in this workspace.'),
        },
      },
      delete: {
        tags: ['Tasks'],
        operationId: 'deleteTask',
        summary: 'Delete a task',
        parameters: [
          uuidParameter('workspaceId', 'Workspace identifier.'),
          uuidParameter('id', 'Task identifier.'),
        ],
        responses: {
          '204': { description: 'Task deleted.' },
          '400': problemResponse('Invalid identifier.'),
          '401': problemResponse('Missing or invalid access token.'),
          '404': problemResponse('Task not found in this workspace.'),
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description:
          'Short-lived HS256 access token returned by /auth/login or /auth/refresh.',
      },
    },
    schemas: {
      Health: {
        type: 'object',
        required: ['status'],
        properties: {
          status: { type: 'string', enum: ['ok'] },
        },
        additionalProperties: false,
      },
      Readiness: {
        type: 'object',
        required: ['status', 'database'],
        properties: {
          status: { type: 'string', enum: ['ok'] },
          database: { type: 'string', enum: ['ok'] },
        },
        additionalProperties: false,
      },
      ProblemDetails: {
        type: 'object',
        required: ['type', 'title', 'status', 'detail', 'instance'],
        properties: {
          type: { type: 'string' },
          title: { type: 'string' },
          status: { type: 'integer' },
          detail: { type: 'string' },
          instance: { type: 'string' },
          errors: {
            type: 'array',
            items: { type: 'string' },
          },
          retryAfterSeconds: { type: 'integer' },
        },
      },
      User: {
        type: 'object',
        required: ['id', 'email', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        additionalProperties: false,
      },
      CurrentUser: {
        type: 'object',
        required: ['id', 'email'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
        },
        additionalProperties: false,
      },
      TokenPair: {
        type: 'object',
        required: [
          'accessToken',
          'refreshToken',
          'tokenType',
          'expiresIn',
          'refreshExpiresIn',
        ],
        properties: {
          accessToken: { type: 'string' },
          refreshToken: { type: 'string' },
          tokenType: { type: 'string', enum: ['Bearer'] },
          expiresIn: { type: 'integer', minimum: 1 },
          refreshExpiresIn: { type: 'integer', minimum: 1 },
        },
        additionalProperties: false,
      },
      Workspace: {
        type: 'object',
        required: ['id', 'name', 'ownerId', 'createdAt', 'updatedAt'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', minLength: 1, maxLength: 200 },
          ownerId: { type: 'string', format: 'uuid' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        additionalProperties: false,
      },
      WorkspaceMember: {
        type: 'object',
        required: ['userId', 'email', 'role', 'createdAt'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['owner', 'member'] },
          createdAt: { type: 'string', format: 'date-time' },
        },
        additionalProperties: false,
      },
      WorkspaceMemberAdded: {
        type: 'object',
        required: ['userId', 'email', 'role'],
        properties: {
          userId: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['member'] },
        },
        additionalProperties: false,
      },
      TaskStatus: {
        type: 'string',
        enum: ['todo', 'in_progress', 'done'],
      },
      Task: {
        type: 'object',
        required: [
          'id',
          'workspaceId',
          'title',
          'description',
          'status',
          'createdAt',
          'updatedAt',
        ],
        properties: {
          id: { type: 'string', format: 'uuid' },
          workspaceId: { type: 'string', format: 'uuid' },
          title: { type: 'string', minLength: 1, maxLength: 200 },
          description: {
            type: ['string', 'null'],
            maxLength: 5000,
          },
          status: ref('TaskStatus'),
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
        additionalProperties: false,
      },
      TaskList: {
        type: 'object',
        required: ['items', 'page', 'limit', 'total'],
        properties: {
          items: { type: 'array', items: ref('Task') },
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          total: { type: 'integer', minimum: 0 },
        },
        additionalProperties: false,
      },
      RegisterInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 320 },
          password: { type: 'string', minLength: 12, maxLength: 128 },
        },
        additionalProperties: false,
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 320 },
          password: { type: 'string', minLength: 1, maxLength: 128 },
        },
        additionalProperties: false,
      },
      RefreshTokenInput: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: { type: 'string', minLength: 20, maxLength: 200 },
        },
        additionalProperties: false,
      },
      CreateWorkspaceInput: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1, maxLength: 200 },
        },
        additionalProperties: false,
      },
      AddWorkspaceMemberInput: {
        type: 'object',
        required: ['email'],
        properties: {
          email: { type: 'string', format: 'email', maxLength: 320 },
        },
        additionalProperties: false,
      },
      CreateTaskInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200 },
          description: { type: 'string', maxLength: 5000 },
        },
        additionalProperties: false,
      },
      UpdateTaskInput: {
        type: 'object',
        properties: {
          title: { type: 'string', minLength: 1, maxLength: 200 },
          description: { type: 'string', maxLength: 5000 },
          status: ref('TaskStatus'),
        },
        additionalProperties: false,
      },
    },
  },
};
