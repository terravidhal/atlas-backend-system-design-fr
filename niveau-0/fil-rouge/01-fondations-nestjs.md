# 01 — Fondations : le squelette d'`atlas-core`

<!-- parcours-nav:start -->
> **Tu es ici : étape 41 sur 47 du parcours.** Bloc : Fil rouge, chapitre 01.
> **Difficulté : moyenne** — base de données ou Docker.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie plus lourde.** Ce chapitre a besoin de PostgreSQL 18, ou de Docker, ou du PostgreSQL embarqué fourni. Compte 8 Go de mémoire pour être à l'aise. Si ta machine est faible, utilise GitHub Codespaces (2 cœurs, 8 Go par défaut). Détails et limites : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Chapitre 01.** Ce chapitre construit le socle : une application NestJS
> découpée en modules, une configuration validée, des erreurs uniques, des logs
> corrélés, PostgreSQL et un premier domaine métier. Aucune mesure de charge
> ici : la baseline arrive au chapitre suivant.

## 1. L'objectif

Le niveau 0 vise une seule compétence : **construire et mesurer une API
propre**. Ce chapitre pose les fondations :

- une application NestJS modulaire ;
- une configuration validée au démarrage ;
- une validation des entrées et un format d'erreur unique ;
- des logs JSON avec un identifiant de corrélation ;
- des sondes de vie et de disponibilité ;
- PostgreSQL, un schéma versionné par migration ;
- un premier domaine métier : les **tâches** ;
- des tests unitaires, d'intégration et de bout en bout.

Ce qui **n'est pas** dans ce lot : authentification, multi-tenant, cache, file
de messages, recherche. Chacun arrivera quand une mesure montrera qu'il manque.

## 2. Le fil rouge et le choix du domaine

Le fil rouge est un **SaaS de gestion de tâches multi-tenant** : workspaces,
projets, tâches, commentaires, notifications. Pour commencer, on ne prend que
**la tâche**.

Pourquoi la tâche ?

- c'est le plus petit objet qui a un vrai cycle de vie (créer, lire, modifier,
  supprimer) ;
- elle a des invariants simples mais réels (titre non vide, longueur bornée,
  statut autorisé) ;
- elle permet de prouver la chaîne complète **HTTP → domaine → SQL → HTTP**
  sans introduire l'authentification ni l'isolation par tenant ;
- elle restera au centre des étapes suivantes (index, cache, recherche,
  réplicas, files, sharding).

Le multi-tenant n'est pas oublié : il sera une **brique** ajoutée plus tard,
avec sa propre justification et ses propres tests d'isolation.

## 3. Les briques, une par une

La règle : **partir simple, mesurer, trouver le goulot, ajouter la plus petite
brique, mesurer encore**. Voici chaque brique avec le problème qu'elle règle.

### 3.1 Modules NestJS — `config`, `database`, `tasks`, `health`

**Problème.** Un projet NestJS qui grandit devient vite un ensemble de
contrôleurs qui appellent la base directement. Les frontières disparaissent, et
personne ne sait plus qui a le droit de lire quoi.

**Plus petite brique.** Un module par responsabilité :

- `config` : lire et valider l'environnement, brancher le pipe et le filtre ;
- `database` : la connexion TypeORM et l'entité de persistance ;
- `tasks` : domaine, service, contrôleur, adaptateur SQL ;
- `health` : les sondes.

Le module `tasks` possède la table `tasks`. Un autre module qui aurait besoin
d'une tâche doit passer par son service, jamais lire sa table.

**Preuve.** Les tests de bout en bout appellent les vraies routes ;
l'intégration utilise le vrai dépôt ; le domaine ne dépend ni de Nest ni de
TypeORM et se teste seul.

### 3.2 Configuration validée — échouer au démarrage

**Problème.** Une variable manquante ou mal écrite ne doit pas produire une
application à moitié configurée qui tombe à la première requête.

**Plus petite brique.** Un schéma `class-validator` dans
`src/config/environment.ts`, branché sur `ConfigModule.forRoot({ validate })`.
`DATABASE_URL` est obligatoire, `PORT` est borné, `NODE_ENV` n'accepte que
`development`, `test`, `production`. Un `.env.example` documente tout ; aucun
`.env` réel n'est versionné.

**Preuve.** `src/config/environment.spec.ts` vérifie le cas nominal, la valeur
manquante, l'URL mal formée, le mauvais protocole, le port hors bornes et le
booléen invalide.

### 3.3 Validation des entrées — refuser au bord

**Problème.** Une faute de frappe dans le corps d'une requête doit être refusée
avec un message clair, pas ignorée en silence.

**Plus petite brique.** Des DTO (`CreateTaskDto`, `UpdateTaskDto`,
`ListTasksDto`) et un `ValidationPipe` global avec `whitelist` et
`forbidNonWhitelisted`. Un champ inconnu produit un `400`, pas un succès
trompeur.

**Preuve.** Tests de bout en bout : titre vide → `400`, champ inconnu → `400`,
pagination hors bornes → `400`, identifiant non-UUID → `400`.

### 3.4 Erreurs RFC 9457 — un seul format

**Problème.** Une API qui renvoie parfois `{ message }`, parfois une chaîne,
parfois du HTML, rend le débogage et le support impossibles.

**Plus petite brique.** Un filtre global (`HttpExceptionFilter`) qui produit
toujours `application/problem+json` avec `type`, `title`, `status`, `detail`,
`instance`, et une extension `errors` pour la validation. Une erreur inconnue
devient un `500` neutre ; le détail technique reste dans les logs serveur.

**Preuve.** Tests unitaires sur `buildProblem` et sur `catch` (un `500` est
journalisé avec `requestId`, un `4xx` non), plus les tests de bout en bout sur
les réponses.

### 3.5 Logs JSON et identifiant de corrélation

**Problème.** Sans identifiant de requête, une plainte utilisateur ne peut pas
être reliée à une ligne de log.

**Plus petite brique.** Un `JsonLogger` pour les logs applicatifs, et un
middleware d'accès qui :

- réutilise un `X-Request-Id` entrant raisonnable, sinon en génère un ;
- le renvoie au client dans l'en-tête ;
- écrit une ligne JSON par requête (`method`, `path`, `status`, `durationMs`,
  `requestId`).

Le corps, les en-têtes et les cookies ne sont **jamais** journalisés.

**Preuve.** Un test de bout en bout envoie `X-Request-Id: test-request-id` et
vérifie qu'il est renvoyé.

### 3.6 Sondes de vie et de disponibilité

**Problème.** Un orchestrateur doit savoir si le processus écoute, et si
l'instance peut réellement lire la base avant de lui envoyer du trafic.

**Plus petite brique.** `GET /health` ne touche à rien (vie). `GET
/health/ready` exécute `SELECT 1` (disponibilité) et renvoie un `503` RFC 9457
si la base ne répond pas.

**Preuve.** Tests unitaires du service (succès, échec, rejet non-`Error`) et
tests de bout en bout des deux routes sur une vraie base.

### 3.7 PostgreSQL et migrations

**Problème.** Le schéma doit être explicite, versionné et reproductible. Un
`synchronize: true` en production est un incident qui attend son heure.

**Plus petite brique.** TypeORM avec `synchronize: false`, une entité de
persistance séparée du domaine, et une migration
`1765000000000-CreateTasksTable` qui crée la table `tasks`, la contrainte
`chk_tasks_status` et l'index `idx_tasks_created_at`.

**Preuve.** Les tests d'intégration appliquent la vraie migration, insèrent de
vraies lignes, et vérifient que la contrainte refuse un statut invalide.

### 3.8 Le domaine `tasks`

**Problème.** Les règles ne doivent pas être éparpillées entre le contrôleur et
le SQL.

**Plus petite brique.** Une classe `Task` sans dépendance à Nest ni à TypeORM :

- `Task.create` génère l'UUID et les dates, met le statut à `todo` ;
- le titre est nettoyé et borné (1 à 200 caractères) ;
- la description est nettoyée, vide devient `null`, bornée à 5 000 caractères ;
- `update` modifie les champs et avance `updatedAt`.

Un port `TaskRepository` sépare le domaine de la base. L'adaptateur
`TypeOrmTaskRepository` est le seul à connaître la table.

**Preuve.** `task.spec.ts` couvre les invariants ; `tasks.service.spec.ts`
couvre les cas d'usage avec un faux dépôt ; l'intégration couvre le vrai SQL.

## 4. Modèle de données et migration

```mermaid
erDiagram
    TASKS {
        uuid id PK
        varchar(200) title
        text description "null"
        varchar(20) status "todo | in_progress | done"
        timestamptz created_at
        timestamptz updated_at
    }
```

| Contrainte | Rôle |
|---|---|
| `pk_tasks` | identifiant UUID fourni par le domaine |
| `chk_tasks_status` | seuls `todo`, `in_progress`, `done` sont acceptés |
| `idx_tasks_created_at` | sert la liste triée du plus récent au plus ancien |

La migration est réversible (`down` supprime l'index puis la table). Le schéma
n'est jamais modifié par `synchronize`.

## 5. Contrat HTTP

| Méthode | Route | Succès | Erreurs prévues |
|---|---|---|---|
| `GET` | `/health` | `200` | — |
| `GET` | `/health/ready` | `200` | `503` si la base ne répond pas |
| `POST` | `/tasks` | `201` | `400` |
| `GET` | `/tasks?page=&limit=&status=` | `200` | `400` |
| `GET` | `/tasks/:id` | `200` | `400` (UUID invalide), `404` |
| `PATCH` | `/tasks/:id` | `200` | `400`, `404` |
| `DELETE` | `/tasks/:id` | `204` | `400`, `404` |

Toutes les erreurs ont la forme :

```json
{
  "type": "https://atlas-core.dev/problems/task-not-found",
  "title": "Task not found",
  "status": 404,
  "detail": "No task exists with id ....",
  "instance": "/tasks/...."
}
```

## 6. Les tests

Au terme de ce chapitre, la pyramide compte **77 tests verts** :

| Suite | Fichiers | Tests | Preuve |
|---|---:|---:|---|
| Unitaire | 9 | 54 | Invariants du domaine, service, configuration, erreurs, santé |
| Intégration | 1 | 7 | Vraie migration, vraie base, vraie contrainte SQL |
| Bout en bout | 3 | 16 | Vraies routes HTTP avec supertest, vraie base |

Les tests d'intégration et de bout en bout démarrent une **vraie base
PostgreSQL**. Un test qui mocke la base ne prouve rien sur les migrations, les
transactions ou les contraintes.

## 7. Commandes

```bash
cd atlas-core
npm ci
npm run lint
npm run typecheck
npm run build
npm test
```

Pour explorer l'API à la main :

```bash
npm run db:start
npm run migration:run
npm run start:dev

curl -s http://127.0.0.1:3000/health
curl -s http://127.0.0.1:3000/health/ready
curl -s -X POST http://127.0.0.1:3000/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Mesurer avant d optimiser"}'
```

## 8. Sécurité sur une machine de labo partagée

- ports sur `127.0.0.1` uniquement pour les bases et les démos ;
- aucun secret dans le dépôt : seul `.env.example` est versionné ;
- les identifiants de `.env.example` sont des valeurs de test locales ;
- les tests nettoient leur base et n'écrivent rien hors du projet.

## 9. Exercices

Réponds avec des chiffres ou des noms de fichiers, pas des impressions.

1. Pourquoi le module `tasks` possède-t-il sa table, et pourquoi un autre
   module ne doit-il pas la lire directement ?
2. Que se passe-t-il si `DATABASE_URL` manque au démarrage ? Où est-ce testé ?
3. `findAndCount` exécute deux requêtes SQL. Lesquelles ? Comment le vérifier
   sans modifier le code ?
4. Pourquoi un `500` est-il journalisé alors qu'un `400` ne l'est pas ?
5. Quel test prouve qu'un champ inconnu est refusé ?

## 10. La suite

Le socle répond vite, mais on ne sait pas **combien**. Le chapitre 02 ajoute
les métriques, les traces et la première baseline.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [Guide du bloc Fil rouge](GUIDE.md) · **Étape suivante :** [02 — Observabilité et première baseline](02-observabilite-et-premiere-baseline.md)
<!-- parcours-nav-footer:end -->
