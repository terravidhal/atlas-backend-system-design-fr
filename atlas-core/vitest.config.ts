import { defineConfig } from 'vitest/config';

// Unit tests. A `*.spec.ts` file lives next to the code it tests.
//
// Coverage measures the logic that unit tests can prove on their own: the
// domain, the application service, the configuration schema, the exception
// filter and the readiness service. Controllers, DTOs, the SQL adapter and the
// wiring are exercised by the integration and e2e suites instead, so they are
// not counted here (counting them would only lower a number, not prove more).
export default defineConfig({
  test: {
    globals: true,
    include: ['src/**/*.spec.ts'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html'],
      include: [
        'src/auth/jwt.ts',
        'src/auth/password.ts',
        'src/auth/refresh-token.ts',
        'src/common/filters/**/*.ts',
        'src/config/environment.ts',
        'src/health/health.service.ts',
        'src/observability/db-instrumentation.ts',
        'src/observability/metrics.ts',
        'src/observability/trace.ts',
        'src/tasks/domain/**/*.ts',
        'src/tasks/tasks.service.ts',
        'src/users/domain/user.ts',
        'src/workspaces/domain/workspace.ts',
      ],
      exclude: ['src/**/*.spec.ts'],
      thresholds: {
        statements: 90,
        branches: 80,
        functions: 90,
        lines: 90,
      },
    },
  },
});
