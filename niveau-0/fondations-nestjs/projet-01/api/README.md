# API — Raccourcisseur d'URL

API NestJS du projet 1. Elle crée des liens courts, redirige et compte les clics.

## Démarrage

```bash
npm ci
export DATABASE_URL="postgres://user:pass@localhost:5432/raccourcisseur"
psql "$DATABASE_URL" -f migrations/0001-init.sql
npm run start:dev
```

L'API écoute sur `http://localhost:3000`.

- Documentation Swagger : `http://localhost:3000/docs`
- Document JSON : `http://localhost:3000/docs-json`
- Document YAML : `http://localhost:3000/docs-yaml`

## Tests

```bash
npm test
```

`npm test` exécute les tests unitaires puis les tests e2e. Les tests utilisent PGlite, un PostgreSQL embarqué : aucun Docker et aucun serveur PostgreSQL ne sont nécessaires.

```bash
npm run test:unit
npm run test:e2e
```

## Build et production

```bash
npm run build
DATABASE_URL="postgres://user:pass@localhost:5432/raccourcisseur" npm run start:prod
```

Appliquer la migration avant le premier démarrage :

```bash
psql "$DATABASE_URL" -f migrations/0001-init.sql
```

## Variables d'environnement

| Variable | Rôle | Obligatoire | Défaut |
|---|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | oui en production | — |
| `PORT` | Port HTTP | non | `3000` |
| `PUBLIC_BASE_URL` | Base des en-têtes `Location` | non | `http://localhost:3000` |
| `PUBLIC_SHORT_BASE_URL` | Base de `url_courte` | non | `https://sho.rt` |
| `BODY_LIMIT` | Limite du corps JSON | non | `8kb` |

L'application lit les variables d'environnement du processus. Elle ne charge pas automatiquement un fichier `.env`.

## Routes

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/liens` | Lister, paginer et filtrer |
| `POST` | `/liens` | Créer un lien |
| `GET` | `/liens/{id}` | Lire les statistiques |
| `DELETE` | `/liens/{id}` | Désactiver un lien |
| `GET` | `/{code}` | Rediriger en `302` |

Les erreurs sont en `application/problem+json` (RFC 9457). Le contrat complet est dans [`../openapi.yaml`](../openapi.yaml), la conception dans [`../docs/`](../docs/00-projet.md).

## Avertissement

La v1 n'a ni authentification ni quota. Elle ne doit pas être exposée sur Internet. Voir l'[ADR-0006](../docs/adr/0006-pas-authentification-v1.md).
