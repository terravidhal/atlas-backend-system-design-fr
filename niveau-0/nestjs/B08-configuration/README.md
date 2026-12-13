# Chapitre B08 — Configuration par environnement

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B07 : authentification, session serveur, garde, déconnexion, limitation
des essais, tests unitaires, tests d'intégration et tests e2e. B08 ne change pas
le comportement de l'API. Il sort la configuration du code : variables
d'environnement, fichiers `.env`, validation au démarrage, valeurs par défaut
sûres et secrets absents de Git.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Les notions de
priorité des fichiers, de schéma de validation et de gestion des secrets sont
détaillées dans [`docs/09-configuration.md`](docs/09-configuration.md).

## Objectif

À la fin de ce chapitre :

- on explique pourquoi la configuration ne doit pas être écrite en dur ;
- on distingue les environnements `development`, `test` et `production` ;
- on charge les fichiers `.env` avec `@nestjs/config` ;
- on valide les variables au démarrage et l'application refuse de démarrer si
  une valeur obligatoire manque ;
- on applique des valeurs par défaut sûres ;
- on lit la configuration par domaine avec `ConfigService` ;
- on garde les secrets hors du code et hors de Git ;
- on teste la validation sans démarrer de base de données ;
- les tests unitaires, d'intégration et e2e de B07 restent verts.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi les chapitres **B07** et, pour le contexte, **B05**.
- Aucune base n'est nécessaire pour `npm run test:unit`. Les commandes
  `npm run test:integration` et `npm test` démarrent un PostgreSQL jetable avec
  `embedded-postgres` ; Docker reste optionnel.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer

```bash
npm ci
```

B08 ajoute une seule dépendance : `@nestjs/config@12.1.1`. Les autres paquets
sont ceux de B07.

### 2. Préparer la configuration locale

```bash
cp .env.example .env
```

Le fichier `.env` est ignoré par Git. Seul `.env.example` est versionné, et il
ne contient que des valeurs de développement.

### 3. Démarrer PostgreSQL

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

### 4. Appliquer les migrations et le seed

```bash
npm run migration:run
npm run seed
```

### 5. Lancer l'API

```bash
npm run start:dev
```

Dans un second terminal :

```bash
curl -i http://localhost:3000/sante
```

```text
HTTP/1.1 200 OK
Content-Type: application/json

{"donnees":{"statut":"ok"},"meta":{...}}
```

### 6. Lancer les tests

```bash
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

`npm test` exécute dans l'ordre les tests unitaires, les tests d'intégration et
les tests e2e.

## Variables d'environnement

| Variable | Obligatoire | Valeur par défaut | Rôle |
|---|---|---|---|
| `NODE_ENV` | non | `development` | Choisit les fichiers `.env` et active `Secure` sur le cookie en production |
| `PORT` | non | `3000` | Port HTTP de l'API |
| `DATABASE_URL` | **oui** | aucune | URL PostgreSQL complète |
| `DATABASE_LOGGING` | non | `false` | Affiche les requêtes SQL de TypeORM |
| `POSTGRES_DB` | non | `prets` | Base créée par `docker compose` |
| `POSTGRES_USER` | non | `prets` | Utilisateur créé par `docker compose` |
| `POSTGRES_PASSWORD` | non | `POSTGRES_PASSWORD` | Mot de passe local de `docker compose`, jamais un secret de production |

### Priorité des fichiers

Pour `NODE_ENV=development`, l'ordre est :

1. `.env.development.local`
2. `.env.development`
3. `.env.local`
4. `.env`

Le premier fichier qui définit une variable gagne. Une variable déjà présente
dans `process.env` garde aussi sa valeur : c'est ce qui permet à la CI et à
l'hébergeur de fournir les secrets sans écrire de fichier.

## B07 et B08 : la différence

| Sujet | B07 | B08 |
|---|---|---|
| Lecture des variables | `process.env` dispersé | `ConfigService` typé |
| Validation | aucune au démarrage | schéma `class-validator`, démarrage bloqué si erreur |
| Fichiers `.env` | un seul `.env` | un fichier par environnement, avec priorité |
| Valeurs par défaut | dans le code, au cas par cas | centralisées et testées |
| Secrets | `.env` ignoré | même règle, documentée et vérifiée |
| Base de données | lit `DATABASE_URL` directement | reçoit la configuration validée |
| Cookie `Secure` | lit `NODE_ENV` directement | lit l'environnement validé |
| Tests | routes et base | validation de la configuration sans base |

## Validation au démarrage

Si `DATABASE_URL` manque, le démarrage s'arrête. Message réel observé :

```text
Configuration invalide : DATABASE_URL est obligatoire. Copie .env.example vers .env, puis adapte la valeur. DATABASE_URL doit être une chaîne.
```

Une valeur inconnue est refusée de la même façon :

```text
NODE_ENV invalide : "dev". Valeurs acceptées : development, test, production.
```

## Vérification

Depuis un dossier propre, avec Node **24.22.1** sur la machine de rédaction :

```text
npm ci            : 339 paquets, 2 vulnérabilités de sévérité basse
npm run lint      : OK
npm run test:unit : 21 fichiers, 152 tests passés
npm run test:cov  : 100 % statements, 93,66 % branches,
                    100 % functions, 100 % lines
npm run test:integration : 5 fichiers, 23 tests passés
npm run test:e2e  : 3 fichiers, 28 tests passés
npm test          : 21 fichiers / 152 tests unitaires,
                    5 fichiers / 23 tests d'intégration,
                    3 fichiers / 28 tests e2e
npm run build     : OK
npm run typecheck : OK
```

Commandes rejouées :

```bash
npm ci
npm run lint
npm run test:unit
npm run test:cov
npm run test:integration
npm run test:e2e
npm test
npm run build
npm run typecheck
```

## Décisions

- `@nestjs/config@12.1.1` est la seule dépendance ajoutée ; la validation
  utilise `class-validator`, déjà présent depuis B03.
- Les environnements acceptés sont `development`, `test` et `production`.
  `NODE_ENV` absent vaut `development`.
- `DATABASE_URL` est obligatoire : aucune valeur par défaut ne peut contenir de
  credentials.
- `PORT` vaut `3000` et `DATABASE_LOGGING` vaut `false` par défaut.
- Les fichiers `.env` réels sont ignorés ; seul `.env.example` est versionné.
- La validation intervient avant le démarrage : une configuration invalide
  arrête l'application.
- Les décisions de B05 restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## Ce que B08 ne fait pas

- Aucune nouvelle route : le contrat OpenAPI de B05 reste valable.
- Aucun gestionnaire de secrets externe (Vault, Parameter Store, Secret
  Manager) : cette étape viendra avec le déploiement de B12.
- Aucune rotation de secrets.
- Aucune configuration des seuils de sécurité (8 heures, 5 essais) : ils
  restent des constantes du code pour qu'une variable mal réglée ne puisse pas
  affaiblir l'authentification.
- Aucun changement aux rôles, aux relations ou aux droits, prévus en B09 et B10.

## Sources

Consultées le 6 décembre 2026.

- NestJS — Configuration : <https://docs.nestjs.com/techniques/configuration>
- nestjs/config — Configuration module for Nest framework (node.js) :
  <https://github.com/nestjs/config>
- The Twelve-Factor App — III. Config : <https://12factor.net/config>
- OWASP — Secrets Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>
- Node.js — Process, `process.env` : <https://nodejs.org/api/process.html#processenv>
- dotenv — Loads environment variables from .env for nodejs projects :
  <https://github.com/motdotla/dotenv>

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
