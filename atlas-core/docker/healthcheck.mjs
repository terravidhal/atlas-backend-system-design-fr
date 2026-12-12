// Readiness probe used by Docker and docker compose.
// It calls `/health/ready`, which checks PostgreSQL on the server side.
// No external tool (curl, wget) is required: Node 24 provides `fetch`.
const port = process.env.PORT ?? '3000';
const url = `http://127.0.0.1:${port}/health/ready`;

try {
  const response = await fetch(url, {
    // A probe must not hang if the application stops answering.
    signal: AbortSignal.timeout(4000),
  });

  if (!response.ok) {
    console.error(`Readiness probe: HTTP ${response.status}`);
    process.exit(1);
  }

  const body = await response.json();

  if (body?.status !== 'ok') {
    console.error('Readiness probe: unexpected status.');
    process.exit(1);
  }
} catch (error) {
  console.error(
    `Readiness probe unreachable: ${
      error instanceof Error ? error.message : String(error)
    }`,
  );
  process.exit(1);
}
