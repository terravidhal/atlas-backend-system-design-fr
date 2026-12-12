// Vitest runs this file before importing each test file. It gives integration
// and e2e tests a `test` environment and the URL of the throwaway PostgreSQL
// already used by the test harness. No production value.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??=
  'postgres://atlas:dev_only@localhost:55434/atlas_test';
process.env.JWT_SECRET ??=
  'test_only_secret_0123456789abcdef0123456789abcdef';

// The slow login rate limit is off by default in tests: several suites log in
// many times from the same supertest address. The dedicated e2e file turns it
// back on before it builds the application.
process.env.LOGIN_RATE_LIMIT = 'false';
