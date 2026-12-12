import 'dotenv/config';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import EmbeddedPostgres from 'embedded-postgres';

// Option B: a local PostgreSQL without Docker.
// Start: npm run db:start
// Stop:  Ctrl+C in the terminal, or npm run db:stop from another terminal.
//
// Data lives in .pgdata/ (ignored by Git). The default port is 55432 so it does
// not clash with a host PostgreSQL on 5432 or with docker compose.
const directory = './.pgdata';
const versionFile = `${directory}/PG_VERSION`;
const port = Number(process.env.PGPORT ?? 55432);
const password = process.env.POSTGRES_PASSWORD;

if (!password) {
  console.error('Set POSTGRES_PASSWORD in .env (copy .env.example to .env).');
  process.exit(1);
}

const pg = new EmbeddedPostgres({
  databaseDir: directory,
  user: 'atlas',
  password,
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  onLog: (message) => {
    if (process.env.PG_LOG === 'true') {
      console.log(message.trimEnd());
    }
  },
});

const command = process.argv[2] ?? 'start';

if (command === 'start') {
  if (!existsSync(versionFile)) {
    await pg.initialise();
  }

  await pg.start();

  try {
    await pg.createDatabase('atlas');
    console.log('Database "atlas" created.');
  } catch {
    console.log('Database "atlas" already exists.');
  }

  console.log(`Local PostgreSQL started on port ${port}.`);
  console.log(
    'Press Ctrl+C to stop, or run npm run db:stop in another terminal.',
  );
} else if (command === 'stop') {
  // Another process started the database: read its PID from postmaster.pid and
  // send SIGINT, as pg_ctl stop would.
  try {
    const content = await readFile(`${directory}/postmaster.pid`, 'utf8');
    const pid = Number(content.split('\n')[0]);

    if (!Number.isInteger(pid) || pid <= 0) {
      throw new Error('PID not found');
    }

    process.kill(pid, 'SIGINT');
    console.log('Local PostgreSQL stopped.');
  } catch {
    console.log('No local PostgreSQL to stop.');
  }
} else {
  console.error('Unknown command. Use "start" or "stop".');
  process.exitCode = 1;
}
