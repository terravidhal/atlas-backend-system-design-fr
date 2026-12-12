import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import EmbeddedPostgres from 'embedded-postgres';

try {
  process.loadEnvFile('.env');
} catch {
  // Pas de fichier .env : on utilise les variables déjà présentes.
}
const password = process.env.POSTGRES_PASSWORD;
if (!password) {
  console.error('Copie .env.example vers .env (POSTGRES_PASSWORD), puis relance.');
  process.exit(1);
}

// Option B : PostgreSQL local sans Docker.
// Lancement : npm run db:start
// Arrêt : Ctrl+C dans le terminal, ou npm run db:stop depuis un autre terminal.
//
// Les données vivent dans .pgdata/ (ignoré par Git). Le port 5432 est le même
// que celui de Docker Compose : ne lance pas les deux en même temps.
const dossier = './.pgdata';
const version = `${dossier}/PG_VERSION`;
const port = Number(process.env.PGPORT ?? 5432);

const pg = new EmbeddedPostgres({
  databaseDir: dossier,
  user: 'raccourcisseur',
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

const commande = process.argv[2] ?? 'start';

if (commande === 'start') {
  if (!existsSync(version)) {
    await pg.initialise();
  }

  await pg.start();

  try {
    await pg.createDatabase('raccourcisseur');
    console.log('Base "raccourcisseur" créée.');
  } catch {
    console.log('Base "raccourcisseur" déjà présente.');
  }

  console.log(`PostgreSQL local démarré sur le port ${port}.`);
  console.log(
    'Appuie sur Ctrl+C pour arrêter, ou lance npm run db:stop dans un autre terminal.',
  );
  console.log(
    'Après db:stop, Ctrl+C ferme aussi ce terminal de démarrage.',
  );
} else if (commande === 'stop') {
  // Un autre processus a démarré la base : on lit son PID dans
  // postmaster.pid et on lui envoie SIGINT, comme le ferait pg_ctl stop.
  try {
    const contenu = await readFile(`${dossier}/postmaster.pid`, 'utf8');
    const pid = Number(contenu.split('\n')[0]);

    if (!Number.isInteger(pid) || pid <= 0) {
      throw new Error('PID introuvable');
    }

    process.kill(pid, 'SIGINT');
    console.log('PostgreSQL local arrêté.');
  } catch {
    console.log('Aucun PostgreSQL local à arrêter.');
  }
} else {
  console.error('Commande inconnue. Utilise "start" ou "stop".');
  process.exitCode = 1;
}
