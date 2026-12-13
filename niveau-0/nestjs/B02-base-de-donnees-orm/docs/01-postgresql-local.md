# PostgreSQL en local — deux options

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **But** : lancer une vraie base PostgreSQL pour les migrations, le seed et les
> tests e2e du chapitre B02.

## 1. La règle

- **Si Docker est accessible**, utilise **Docker Compose** : la version de
  PostgreSQL est la même que celle de la CI, et l'installation est reproductible.
- **Si Docker n'est pas accessible**, utilise le paquet npm
  `embedded-postgres@18.7.0-beta.19`, qui télécharge un PostgreSQL local et le
  démarre depuis Node.js.

Les deux options de développement écoutent sur le port **5432**. Ne les lance pas
en même temps. Les tests e2e, eux, démarrent leur propre base sur le port
**55432** : ils ne touchent ni ta base de développement, ni ses données.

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

Au 4 décembre 2026, la version installée par ce chapitre est :

```text
embedded-postgres@18.7.0-beta.19
```

Le suffixe `beta` vient de la convention de publication de ce paquet, qui suit
les versions de PostgreSQL. Ce n'est pas une version instable de PostgreSQL
lui-même : c'est le numéro npm du binaire 18.7. Le paquet reste un outil de
développement, pas une dépendance de production.

### Démarrer

```bash
npm run db:start
```

Le script crée `.pgdata/` au premier lancement, démarre PostgreSQL sur le port
5432 et crée la base `prets`. Garde le terminal ouvert pendant que tu travailles.

### Arrêter

Dans le terminal qui fait tourner la base, `Ctrl+C`. Depuis un autre terminal :

```bash
npm run db:stop
```

`db:stop` lit le PID dans `.pgdata/postmaster.pid` et envoie un arrêt propre à
PostgreSQL. Le terminal qui a lancé `npm run db:start` reste ouvert : termine-le
avec `Ctrl+C`.

### Données et nettoyage

- Les données sont dans `./.pgdata/`, ignoré par Git.
- Pour repartir de zéro, arrête la base puis supprime `.pgdata/`.
- Ne commit jamais `.pgdata/` : ce sont des données locales, pas du code.

### Se connecter

```bash
psql "postgres://prets:<mot-de-passe>@localhost:5432/prets"
```

## 4. Variables d'environnement

```bash
cp .env.example .env
```

Le fichier `.env.example` contient :

```dotenv
POSTGRES_DB=prets
POSTGRES_USER=prets
POSTGRES_PASSWORD=<valeur de .env.example>
DATABASE_URL=postgres://prets:<mot-de-passe>@localhost:5432/prets
DATABASE_LOGGING=false
PORT=3000
```

L'application lit `DATABASE_URL` et refuse de démarrer si elle manque ou si elle
n'est pas une URL PostgreSQL. Le fichier `.env` réel reste ignoré par Git. En
production, les secrets viennent d'un coffre ou de variables fournies par la
plateforme, jamais du dépôt.

## 5. Ce que font les tests e2e

Les tests ne supposent pas que ta base de développement tourne. Ils démarrent
une base jetable avec `embedded-postgres` sur le port 55432, créent la base
`prets_test`, lancent les migrations, insèrent les données de démonstration,
puis arrêtent et suppriment le dossier temporaire.

```bash
npm run test:e2e
```

Cette approche a un coût : le premier démarrage est plus lent qu'un test
unitaire. En échange, le test prouve les vraies contraintes PostgreSQL, pas un
faux serveur.

## 6. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Cannot connect to the Docker daemon` | Docker n'est pas démarré ou l'utilisateur n'a pas les droits | démarrer Docker, ou passer à `embedded-postgres` |
| `bind: address already in use` sur `5432` | un autre PostgreSQL écoute déjà | arrêter l'autre service ou changer le port |
| `password authentication failed` | mot de passe différent de `.env` | vérifier `POSTGRES_PASSWORD` et `DATABASE_URL` |
| `database "prets" does not exist` | la base n'a pas été créée | `npm run db:start`, ou `createdb` avec Docker |
| `embedded-postgres` échoue au démarrage | liens symboliques manquants | le script utilise `autoRehydrateSymlinks: true` ; vérifie que `npm ci` a bien installé `@embedded-postgres/linux-x64` |
| `EADDRINUSE` sur `55432` | deux exécutions de tests e2e en même temps | arrêter l'autre exécution |

## 7. Sources

Consultées le 4 décembre 2026.

- Docker — Documentation : <https://docs.docker.com/>.
- Docker Compose — Documentation : <https://docs.docker.com/compose/>.
- Image PostgreSQL officielle : <https://hub.docker.com/_/postgres>.
- `embedded-postgres` — dépôt et README :
  <https://github.com/leinelissen/embedded-postgres>.
- `embedded-postgres` — page npm :
  <https://www.npmjs.com/package/embedded-postgres>.
- PostgreSQL — versions supportées :
  <https://www.postgresql.org/support/versioning/>.
- The Twelve-Factor App — Config : <https://12factor.net/config>.
