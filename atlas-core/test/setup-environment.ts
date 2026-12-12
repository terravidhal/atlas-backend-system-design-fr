// Vitest runs this file before importing each test file. It gives integration
// and e2e tests a `test` environment and the URL of the throwaway PostgreSQL
// already used by the test harness. No production value.
import { randomUUID } from 'node:crypto';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??=
  `postgres://atlas:${randomUUID()}@localhost:55434/atlas_test`;
process.env.JWT_SECRET ??= `test_only_${randomUUID()}`;
