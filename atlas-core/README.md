# atlas-core

<!-- parcours-nav:start -->
> **Tu es ici : étape 47 sur 47 du parcours.** Bloc : Fil rouge, code à lancer.
> **Difficulté : lourde** — machine puissante ou mesures de charge.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie lourde.** Ce dossier lance l'API complète avec PostgreSQL et sert aux mesures de charge. Il demande Node 24.22.1, PostgreSQL 18, Docker, et de la marge : 4 cœurs et 8 Go de mémoire sont conseillés. La machine gratuite de GitHub Codespaces (2 cœurs, 8 Go) suffit pour lire et coder, pas pour des mesures fiables. Détails : [docs/AVANT-DE-COMMENCER.md](../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

`atlas-core` est le **fil rouge** d'Atlas : un SaaS de gestion de tâches
multi-tenant, construit avec NestJS et PostgreSQL. C'est la même application qui
grandit niveau après niveau. Ce dépôt en publie l'état qui sert de socle au
niveau 0 ; les briques des niveaux suivants s'ajouteront au même code, chacune
après une mesure.

## Ce que fait l'application

- comptes avec mot de passe Argon2id, jeton d'accès court et refresh opaque
  avec rotation ;
- workspaces, adhésions et contrôle d'accès par ressource ;
- tâches CRUD, pagination et filtre par statut ;
- santé `GET /health` et `GET /health/ready` ;
- métriques Prometheus sur `GET /metrics` ;
- logs JSON avec `X-Request-Id` et traces W3C `traceparent` ;
- erreurs `application/problem+json` (RFC 9457) ;
- contrat OpenAPI 3.1 versionné et tests de contrat ;
- migrations TypeORM versionnées et réversibles ;
- image Docker multi-étapes, healthcheck, retour arrière.

## Démarrage rapide (5 minutes)

Prérequis : Node.js 24.7+ et npm. En cinq minutes, tu obtiens une API qui
répond, une base migrée et des tests verts.

```bash
cp .env.example .env
npm ci
npm run db:start          # PostgreSQL jetable, ou ta propre base
npm run migration:run
npm run start:dev
```

Vérifier :

```bash
curl -s http://127.0.0.1:3000/health
curl -s http://127.0.0.1:3000/health/ready
curl -s http://127.0.0.1:3000/metrics
```

Tous les identifiants de `.env.example` sont des **valeurs de test locales**.
Le fichier `.env` est ignoré par Git ; seul `.env.example` est versionné.

## Tests

```bash
npm run lint
npm run typecheck
npm run build
npm test
```

`npm test` enchaîne quatre suites :

| Script | Ce qu'il vérifie |
|---|---|
| `npm run test:unit` | domaine, configuration, erreurs, sécurité, services |
| `npm run test:integration` | vraies migrations, vraie base PostgreSQL |
| `npm run test:e2e` | vraies routes HTTP avec supertest |
| `npm run test:contract` | réponses réelles contre `openapi.yaml` |

Les tests d'intégration et de bout en bout démarrent une vraie base
PostgreSQL. Un test qui mocke la base ne prouve rien sur les migrations ou les
contraintes.

## Docker

Construire l'image de production :

```bash
docker build --target production -t atlas-core:local .
```

Démo locale :

```bash
cp .env.example .env
docker compose -p atlas-core up -d --build --wait
curl -s http://127.0.0.1:3000/health/ready
docker compose -p atlas-core down -v
```

Vérifier le déploiement complet (migrations, healthcheck, parcours authentifié,
rollback, ré-application) :

```bash
POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 \
  sudo sh scripts/compose-smoke.sh
```

Le script nettoie conteneurs et volume dans un `trap`, même en cas d'échec.

## Mesurer

Les lanceurs sont dans `load/`. Ils écoutent uniquement sur `127.0.0.1` et
utilisent leurs propres ports.

```bash
# Baseline v0 : un plateau à 20 req/s
npm run build
timeout --signal=INT --kill-after=30s 150s \
  node load/baseline-runner.mjs

# Paliers 40 / 80 / 160 req/s
node load/knee-runner.mjs --rates=40,80,160 --duration=20 --warmup=8

# Baseline finale authentifiée
node load/knee-final-runner.mjs

# Coût du hachage et du login
node load/auth-measure.mjs
```

Quand `k6` est installé, `load/baseline.js` et `load/knee.js` décrivent le même
scénario. Les résultats utiles sont résumés dans `docs/ligne-de-base-v0.md` et dans
`../niveau-0/`. Les journaux bruts restent locaux : ils ne sont pas publiés.

## Structure

```text
src/
  auth/           comptes, jetons, gardes
  users/          domaine utilisateur
  workspaces/     workspaces, adhésions, garde d'accès
  tasks/          domaine, service, contrôleur, dépôt SQL
  database/       connexion TypeORM et entités
  config/         validation de l'environnement
  common/         erreurs RFC 9457, logs JSON
  health/         sondes de vie et de disponibilité
  observability/  métriques, traces, corrélation
migrations/       schéma versionné
test/             intégration, bout en bout, contrat
load/             scénarios de charge
scripts/          outils de build, smoke et OpenAPI
contract/         source TypeScript du contrat OpenAPI
docs/             architecture, données, observabilité, runbook, sécurité, ADR
```

## Documentation

- [docs/architecture.md](docs/architecture.md) — contexte et conteneurs (C4) ;
- [docs/modele-de-donnees.md](docs/modele-de-donnees.md) — entités, contraintes, index ;
- [docs/observabilite.md](docs/observabilite.md) — logs, métriques, traces ;
- [docs/procedure-exploitation.md](docs/procedure-exploitation.md) — démarrer, arrêter, incident, retour arrière ;
- [docs/securite.md](docs/securite.md) — secrets, isolation, modèle de menace ;
- [docs/ligne-de-base-v0.md](docs/ligne-de-base-v0.md) — chiffres de départ et reproduction ;
- [docs/adr/](docs/adr) — décisions d'architecture.

Le cours correspondant est dans [../niveau-0/](../niveau-0/README.md).

## Sécurité

- aucun secret dans le dépôt ; les valeurs de `.env.example` sont des valeurs
  de test locales ;
- ports de démonstration liés à `127.0.0.1` ;
- conteneur API en lecture seule, utilisateur non privilégié, `cap_drop: ALL`,
  `no-new-privileges` ;
- les journaux ne contiennent ni corps de requête, ni en-têtes, ni cookies ;
- les erreurs inconnues deviennent un `500` neutre ; le détail reste dans les
  logs serveur.

## Licence

Code sous licence MIT. Voir [../LICENSE](../LICENSE). Les textes du dépôt sont
sous CC BY 4.0 ; voir [../LICENSE-docs](../LICENSE-docs).

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [06 — La mesure conteneurisée : le trou refermé](../niveau-0/fil-rouge/06-mesure-conteneurisee.md) · **Fin du parcours.**
<!-- parcours-nav-footer:end -->
