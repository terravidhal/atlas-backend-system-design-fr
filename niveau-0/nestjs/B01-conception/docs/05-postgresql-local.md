# PostgreSQL en local — deux options

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Quand l'utiliser** : à partir du chapitre B02, quand le projet aura besoin
> d'une vraie base. Le squelette B01 n'ouvre aucune connexion PostgreSQL.

## 1. La règle

- **Si Docker est accessible**, utilise **Docker Compose** : la version de
  PostgreSQL est la même que celle de la CI, et l'installation est reproductible.
- **Si Docker n'est pas accessible**, utilise le paquet npm
  **`embedded-postgres`** : il télécharge un PostgreSQL local et le démarre
  depuis Node.js, sans conteneur.

Les deux options écoutent sur le port `5432`. Ne les lance pas en même temps.

Sur la machine de rédaction, le socket Docker est présent ; l'option A a donc
été retenue comme chemin principal. Cela peut varier d'une machine à l'autre.

## 2. Option A — Docker Compose

### Vérifier Docker

```bash
docker --version
docker compose version
docker info
```

Si `docker info` échoue avec `permission denied` ou `Cannot connect to the
Docker daemon`, passe à l'option B.

### Démarrer la base

Depuis le dossier du chapitre :

```bash
docker compose up -d
docker compose ps
```

La base est prête quand le service est `healthy`. Vérifie les journaux :

```bash
docker compose logs -f postgres
```

### Se connecter

```bash
psql "postgres://prets:<mot-de-passe>@localhost:5432/prets"
```

Le mot de passe `POSTGRES_PASSWORD` est une valeur de développement, pas un secret
réel. Pour une autre valeur, copie `.env.example` vers `.env` et change
`POSTGRES_PASSWORD`. Le fichier `.env` est ignoré par Git.

### Arrêter

```bash
docker compose down
```

Pour supprimer aussi les données locales :

```bash
docker compose down -v
```

`-v` supprime le volume : les données sont perdues. À n'utiliser que pour
repartir de zéro.

## 3. Option B — `embedded-postgres`

### Version vérifiée

Au 4 décembre 2026, la version qui correspond à PostgreSQL 18.7 est :

```text
embedded-postgres@18.7.0-beta.19
```

Le suffixe `beta` vient de la convention de ce paquet, qui suit les versions de
PostgreSQL. Ce n'est pas une version instable de PostgreSQL lui-même : c'est le
numéro de publication npm du binaire 18.7. La règle « pas de beta dans le socle »
s'applique aux dépendances de l'application ; ici, il s'agit d'un outil local
optionnel, installé seulement si Docker est absent.

### Installer

```bash
npm install --save-dev embedded-postgres@18.7.0-beta.19
```

Le paquet a besoin de scripts post-installation pour créer des liens symboliques.
Si ton gestionnaire de paquets les bloque, consulte le README officiel :
<https://github.com/leinelissen/embedded-postgres#readme>.

### Démarrer avec un script

Crée `scripts/postgres-embedded.mjs` (ce fichier n'est pas nécessaire dans le
squelette B01) :

```js
import EmbeddedPostgres from 'embedded-postgres';

// Base locale de développement, stockée dans .pgdata/ (ignoré par Git).
const pg = new EmbeddedPostgres({
  databaseDir: './.pgdata',
  user: 'prets',
  password: '<mot-de-passe>',
  port: 5432,
  persistent: true,
  autoRehydrateSymlinks: true,
});

await pg.initialise();
await pg.start();
await pg.createDatabase('prets');

console.log('PostgreSQL local démarré sur le port 5432.');
```

Lance-le :

```bash
node scripts/postgres-embedded.mjs
```

Garde le processus actif pendant que tu travailles. Pour l'arrêter, utilise
`Ctrl+C` ou appelle `pg.stop()` dans un script d'arrêt.

### Données et nettoyage

- Les données sont dans `./.pgdata/`, ignoré par Git.
- Pour repartir de zéro, arrête le processus puis supprime `.pgdata/`.
- Ne commit jamais `.pgdata/` : ce sont des données locales, pas du code.

### Se connecter

```bash
psql "postgres://prets:<mot-de-passe>@localhost:5432/prets"
```

## 4. Variables d'environnement

Le chapitre B02 lira une URL de connexion, jamais un mot de passe en dur dans le
code. Exemple de fichier `.env.example` :

```dotenv
POSTGRES_DB=prets
POSTGRES_USER=prets
POSTGRES_PASSWORD=<valeur de .env.example>
DATABASE_URL=postgres://prets:<mot-de-passe>@localhost:5432/prets
PORT=3000
```

Le fichier `.env` réel reste ignoré par Git. En production, les secrets viennent
d'un coffre ou de variables fournies par la plateforme, pas du dépôt.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Cannot connect to the Docker daemon` | Docker n'est pas démarré ou l'utilisateur n'a pas les droits | démarrer Docker, ou passer à `embedded-postgres` |
| `bind: address already in use` sur `5432` | un autre PostgreSQL écoute déjà | arrêter l'autre service ou changer le port |
| `password authentication failed` | mot de passe différent de `.env` | vérifier `POSTGRES_PASSWORD` et `DATABASE_URL` |
| `database "prets" does not exist` | la base n'a pas été créée | `createDatabase('prets')` ou `createdb` |
| `embedded-postgres` échoue au démarrage | liens symboliques manquants | activer `autoRehydrateSymlinks: true` ou suivre le README |

## 6. Sources

- Docker — Documentation : <https://docs.docker.com/>.
- Docker Compose — Documentation : <https://docs.docker.com/compose/>.
- Image PostgreSQL officielle : <https://hub.docker.com/_/postgres>.
- `embedded-postgres` — dépôt et README :
  <https://github.com/leinelissen/embedded-postgres>.
- `embedded-postgres` — page npm :
  <https://www.npmjs.com/package/embedded-postgres>.
- PostgreSQL — versions supportées :
  <https://www.postgresql.org/support/versioning/>.
