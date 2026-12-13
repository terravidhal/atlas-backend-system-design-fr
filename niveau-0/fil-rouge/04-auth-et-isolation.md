# 04 — Authentification, sessions et isolation multi-tenant

<!-- parcours-nav:start -->
> **Tu es ici : étape 44 sur 47 du parcours.** Bloc : Fil rouge, chapitre 04.
> **Difficulté : lourde** — machine puissante ou mesures de charge.
<!-- parcours-nav:end -->

<!-- parcours-warning -->
> **Attention — partie lourde.** Ce chapitre lance des mesures de charge. Il demande Node 24.22.1, PostgreSQL 18, et de la marge : 4 cœurs et 8 Go de mémoire sont conseillés. La machine gratuite de GitHub Codespaces (2 cœurs, 8 Go) suffit pour lire et coder, pas pour des mesures fiables. Détails : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).
<!-- /parcours-warning -->

> **Chapitre 04.** Les chapitres précédents ont construit et mesuré une API sans
> comptes. Elle répond vite, mais **n'importe qui** peut lire les tâches de tout
> le monde. Ce chapitre ajoute des **comptes**, des **sessions** et des
> **workspaces** avec un contrôle d'accès par ressource, puis mesure le coût.
> Pas de cache, pas de file, pas de microservice.

## 1. Ce que ce chapitre devait répondre

| Question | Réponse |
|---|---|
| Comment stocker un mot de passe sans pouvoir le lire ? | Argon2id natif, sel aléatoire, paramètres dans une chaîne PHC, coût mesuré. |
| Comment garder une session sans jeton éternel ? | Jeton d'accès **15 minutes** + refresh **opaque** de 30 jours, **rotation** atomique et détection de réutilisation. |
| Comment empêcher un utilisateur de lire les données d'un autre ? | Workspaces + adhésions + deux gardes + filtre `workspace_id` en SQL. |
| Quels refus prouver ? | `401` sans jeton, `404` pour un non-membre, `403` pour un membre sans le rôle. |
| Combien coûtent le hachage et le login ? | Hash Argon2id p50 **35–41 ms** ; login p50 **60–64 ms**. |

## 2. Les briques, une par une

| Brique | Problème qui la force | Plus petite solution |
|---|---|---|
| Table `users` + domaine `User` | un mot de passe en clair ou réversible est un incident | compte avec e-mail normalisé, hachage opaque, contrainte `UNIQUE` |
| Hachage **Argon2id** | un hash rapide (SHA-256) se casse hors ligne | `node:crypto` Argon2id, PHC, coût OWASP, sel aléatoire |
| `JwtAuthGuard` | sans garde, toute route est publique | vérifie `Authorization: Bearer`, signature, type, expiration, et recharge l'utilisateur |
| Jeton d'accès HS256 court | un jeton de longue durée volé reste valide trop longtemps | 15 minutes, aucun secret dedans, vérification stricte |
| Refresh opaque + rotation | un refresh volé doit être détectable | 256 bits aléatoires, SHA-256 en base, famille, rotation atomique, révocation de famille |
| Workspaces + adhésions | les tâches ne doivent pas être globales | `workspaces` + `workspace_members` (`owner` / `member`) |
| `WorkspaceAccessGuard` | un identifiant dans l'URL peut être deviné (IDOR) | lit `:workspaceId`, vérifie l'adhésion ; non-membre → `404`, mauvais rôle → `403` |
| Tâches imbriquées + filtre SQL | un garde oublié ne doit pas exposer les données | routes `/workspaces/:workspaceId/tasks`, toutes les requêtes filtrent par workspace |
| Script de mesure | une affirmation de coût sans chiffre est une croyance | mesure hash, verify, inscription, login séquentiel/concurrent et refresh |

Ce qui **n'est pas** ajouté : cache, file, MFA, vérification d'e-mail, TLS,
limitation de débit. Chacun viendra seulement avec une mesure ou un besoin
clair (voir `../../atlas-core/docs/securite.md`).

## 3. Modèle de données

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "possède"
    USERS ||--o{ WORKSPACES : "possède en tant que owner"
    USERS ||--o{ WORKSPACE_MEMBERS : "adhère"
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : "contient"
    WORKSPACES ||--o{ TASKS : "contient"

    USERS {
        uuid id PK
        varchar email UK
        varchar password_hash
        timestamptz created_at
        timestamptz updated_at
    }

    REFRESH_TOKENS {
        uuid id PK
        uuid user_id FK
        uuid family_id
        char token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        uuid replaced_by_id
        timestamptz created_at
    }

    WORKSPACES {
        uuid id PK
        varchar name
        uuid owner_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    WORKSPACE_MEMBERS {
        uuid workspace_id PK, FK
        uuid user_id PK, FK
        varchar role "owner | member"
        timestamptz created_at
    }

    TASKS {
        uuid id PK
        uuid workspace_id FK "nullable (legacy)"
        varchar title
        text description
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
```

Deux points à noter :

- `tasks.workspace_id` est **nullable** dans la migration : la table existe
  depuis le chapitre 01 et pouvait déjà contenir des lignes. Toute tâche créée
  depuis ce chapitre passe par une route de workspace et **remplit** la
  colonne. Une ligne legacy sans workspace n'est jamais renvoyée, puisque toutes
  les lectures filtrent par `workspace_id`.
- `refresh_tokens` ne stocke **jamais** le jeton en clair, seulement son
  SHA-256. La famille (`family_id`) permet de révoquer toutes les rotations
  d'une même connexion.

La migration est `migrations/1765000000001-CreateAuthAndWorkspaces.ts`
(`up` / `down`, index sur `workspace_id, created_at DESC, id DESC`).

## 4. Contrat HTTP

Toutes les erreurs gardent le format RFC 9457 déjà en place.

### 4.1 Authentification

| Méthode | Route | Succès | Erreurs |
|---|---|---|---|
| `POST` | `/auth/register` | `201` utilisateur sans hash | `400` entrée invalide, `409` e-mail déjà utilisé |
| `POST` | `/auth/login` | `200` paire de jetons | `401` identifiants invalides |
| `POST` | `/auth/refresh` | `200` nouvelle paire | `401` jeton invalide, expiré ou déjà utilisé |
| `POST` | `/auth/logout` | `204` | — |
| `GET` | `/auth/me` | `200` utilisateur courant | `401` |

Réponse de login / refresh :

```json
{
  "accessToken": "eyJ...",
  "refreshToken": "Xy7...",
  "tokenType": "Bearer",
  "expiresIn": 900,
  "refreshExpiresIn": 2592000
}
```

### 4.2 Workspaces et tâches

| Méthode | Route | Rôle requis | Succès |
|---|---|---|---|
| `POST` | `/workspaces` | authentifié | `201` |
| `GET` | `/workspaces` | authentifié | `200` (seulement les siens) |
| `GET` | `/workspaces/:workspaceId` | membre | `200` |
| `PATCH` | `/workspaces/:workspaceId` | **owner** | `200` |
| `DELETE` | `/workspaces/:workspaceId` | **owner** | `204` |
| `GET` | `/workspaces/:workspaceId/members` | membre | `200` |
| `POST` | `/workspaces/:workspaceId/members` | **owner** | `201` |
| `POST` | `/workspaces/:workspaceId/tasks` | membre | `201` |
| `GET` | `/workspaces/:workspaceId/tasks` | membre | `200` |
| `GET` | `/workspaces/:workspaceId/tasks/:id` | membre | `200` |
| `PATCH` | `/workspaces/:workspaceId/tasks/:id` | membre | `200` |
| `DELETE` | `/workspaces/:workspaceId/tasks/:id` | membre | `204` |

### 4.3 Sémantique des refus

- **`401`** : pas de jeton, jeton malformé, expiré, signé avec un autre secret,
  ou compte supprimé.
- **`404`** : workspace inexistant **ou** utilisateur non membre. On ne révèle
  pas l'existence d'un workspace à un inconnu.
- **`403`** : l'utilisateur est bien membre, mais son rôle (`member`) ne permet
  pas l'action (renommer, supprimer, ajouter un membre).
- **`404`** aussi pour une tâche demandée à travers un autre workspace : la
  ressource n'existe pas *dans ce workspace*.

> **Changement d'API assumé.** L'ancien `/tasks` global, non authentifié, a été
> supprimé. Il ne peut pas coexister avec l'isolation. Les scripts de mesure des
> chapitres 02 et 03 ciblent donc l'API **avant** ce changement. La mesure de
> l'authentification a son propre script (`load/auth-measure.mjs`).

## 5. Décisions de sécurité

### 5.1 Argon2id, pas bcrypt ni SHA

- Argon2id est recommandé par l'OWASP pour les mots de passe : coût mémoire et
  CPU, résistant aux attaques GPU.
- Paramètres par défaut : `m = 19456 KiB`, `t = 2`, `p = 1` (le minimum OWASP),
  configurables par variables d'environnement pour mesurer.
- Le module natif `node:crypto` évite un addon npm compilé. Node 24.7+ est donc
  requis ; `package.json` et la CI sont ajustés en conséquence.
- Le sel fait 16 octets, le hash 32 octets. La chaîne PHC permet de vérifier un
  ancien hash même si le coût change plus tard.

### 5.2 JWT HS256 court

- Le jeton d'accès est un JWT signé, pas chiffré : il ne contient que `sub`,
  `email`, `type`, `iat`, `exp`, `jti`.
- La vérification refuse un algorithme différent, un type différent, une
  signature fausse ou une expiration dépassée.
- 15 minutes : assez court pour limiter l'impact d'un vol, assez long pour ne
  pas rafraîchir à chaque requête.

### 5.3 Refresh opaque, rotation et réutilisation

- Le refresh n'est **pas** un JWT : c'est 32 octets aléatoires. Seul son
  SHA-256 est en base.
- Chaque refresh crée un nouveau jeton dans la même `family_id` et révoque
  l'ancien dans une transaction.
- Si un jeton déjà révoqué est présenté, toute la famille meurt. C'est la
  réponse standard à un vol de refresh token.

### 5.4 Pourquoi `404` et pas `403` pour un non-membre

Un `403` confirmerait l'existence du workspace. Un `404` ne dit rien. En
revanche, un membre qui tente une action de propriétaire reçoit un `403` : il
sait déjà que le workspace existe, et le message est utile.

### 5.5 Défense en profondeur

Le garde vérifie l'accès, puis le dépôt SQL filtre **aussi** par
`workspace_id` sur `findById`, `update` et `delete`. Une erreur de garde ne
suffit donc pas à exposer une tâche d'un autre workspace.

## 6. Tests : ce qui est prouvé

| Suite | Fichiers | Tests | Ce qu'elle prouve |
|---|---:|---:|---|
| Unitaire | 14 | **83** | Argon2id, JWT, refresh, domaine utilisateur/workspace, service tâches |
| Intégration | 1 | **8** | Vraies migrations, contraintes SQL, filtre workspace |
| Bout en bout | 5 | **33** | Vraies routes, gardes, isolation, rotation, déconnexion |
| **Total** | **20** | **124** | |

Le test d'isolation couvre exactement le cas demandé : **deux utilisateurs,
deux workspaces**.

| Scénario | Attendu | Vérifié |
|---|---|---|
| Alice lit le workspace de Bob | `404` | oui |
| Alice liste les tâches du workspace de Bob | `404` | oui |
| Alice lit une tâche de Bob via le workspace de Bob | `404` | oui |
| Bob lit une tâche d'Alice via son propre workspace | `404` | oui |
| Alice supprime le workspace de Bob | `404` | oui |
| Bob ajoute Alice comme `member`, puis Alice renomme/supprime | `403` | oui |
| Alice (membre) lit les tâches partagées | `200` | oui |
| Sans jeton | `401` | oui |

Les tests d'authentification vérifient aussi : le hash n'est jamais renvoyé,
un e-mail dupliqué donne `409`, un mot de passe trop court `400`, un mauvais
mot de passe et un e-mail inconnu `401`, l'ancien refresh est refusé après
rotation, la déconnexion invalide le refresh, et `/auth/me` exige un jeton.

## 7. Mesure du coût

Conditions : 8 processeurs, environ 24 Gio, Node.js 24.22.1, PostgreSQL 18.7,
Argon2id `m = 19456 KiB`, `t = 2`, `p = 1`, machine partagée, générateur sur la
même machine.

| Indicateur | Campagne A | Campagne B |
|---|---:|---:|
| Hash Argon2id p50 | **40,80 ms** | **35,38 ms** |
| Hash p95 | 73,86 ms | 53,05 ms |
| Verify p50 | **41,37 ms** | **31,35 ms** |
| Inscription | 96,53 ms | 97,89 ms |
| Login séquentiel p50 | **64,28 ms** | **59,71 ms** |
| Login concurrent 8 (débit) | **67,30 req/s** | **68,43 req/s** |
| Refresh p50 | **31,07 ms** | **15,43 ms** |
| Erreurs | **0** | **0** |
| CPU de l'API | 0,77 cœur | 0,82 cœur |
| RSS max | 263,6 Mo | 255,1 Mo |

**Lecture.**

1. **Le hachage domine le login.** Login p50 ≈ 60 ms ≈ hash p50 (35–41 ms) +
   vérification SQL + HTTP + signature JWT. Le coût vient d'Argon2id, pas de la
   base ni de Nest.
2. **C'est un coût voulu.** Un hash de 35–41 ms rend une attaque par dictionnaire
   hors ligne beaucoup plus chère. À un rythme de connexions normal, ce n'est
   pas un goulot.
3. **La queue est de la variance.** Le login séquentiel a un p95 de 247–421 ms
   alors que le hash p95 est de 53–74 ms. La machine est partagée.
4. **Le login concurrent plafonne vers 67–68 req/s avec 8 en parallèle.**
   Argon2id tourne sur le pool de threads libuv (4 threads par défaut) : au-delà,
   les hachages font la queue. Si le login devient un pic, le premier levier
   sera la **limitation de débit** et le dimensionnement du pool, **pas** un
   cache.
5. **La mémoire suit le coût.** Argon2id réserve environ 19 Mio par hash.

## 8. Commandes

Vérifier le code et les tests (124 au total) :

```bash
cd atlas-core
npm run lint
npm run typecheck
npm run build
npm run test:unit
npm run test:integration
npm run test:e2e
npm test
```

Mesurer le coût du hachage et du login :

```bash
npm run build
timeout --signal=INT --kill-after=30s 150s \
  node load/auth-measure.mjs
```

Le script démarre une base jetable, applique les migrations, démarre l'API
compilée, mesure le hash, l'inscription, 30 logins séquentiels, 32 logins avec
8 en parallèle et 10 rotations de refresh, écrit un JSON local, puis arrête et
supprime tout.

Essayer l'API à la main (les valeurs viennent de ton `.env`, jamais d'un
fichier publié) :

```bash
export EMAIL="$(whoami)@example.test"
export PASSWORD="$(openssl rand -base64 24)"

curl -s -X POST http://127.0.0.1:3000/auth/register \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"

curl -s -X POST http://127.0.0.1:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}"
```

## 9. Ce qu'on ne fait pas encore

- **pas de cache** : le login n'est pas une lecture répétée, et le coût vient du
  hachage ;
- **pas de file** : aucune écriture lente n'a été mesurée ;
- **pas de limitation de débit** : c'est la première brique manquante, mais elle
  demande sa propre mesure et ses propres tests ;
- **pas de révocation immédiate des jetons d'accès** : le TTL de 15 minutes est
  le compromis assumé ;
- **pas de MFA, vérification d'e-mail, réinitialisation de mot de passe** ;
- **pas de TLS** dans l'application : à terminer par un proxy en déploiement ;
- **pas de nettoyage planifié** des refresh tokens expirés.

## 10. Exercices

1. Pourquoi le login médian coûte-t-il environ 60 ms alors que la requête SQL
   de lecture d'un utilisateur coûte moins de 2 ms ?
2. Pourquoi un cache n'est-il pas la bonne réponse au coût du login ? Quelle
   mesure ferait changer d'avis ?
3. Un utilisateur non membre reçoit `404`, pas `403`. Explique le compromis.
4. Quels deux mécanismes empêchent un garde oublié d'exposer les tâches d'un
   autre workspace ?
5. Que se passe-t-il si un refresh token déjà utilisé est présenté ?

## 11. La suite

L'API est sûre, mais elle n'a pas de contrat explicite pour ses clients, et le
déploiement n'a pas été rejoué. Le chapitre 05 ajoute OpenAPI, la CI et un
déploiement vérifié de bout en bout.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [03 — Mesurer par paliers et chercher le genou](03-mesurer-par-paliers.md) · **Étape suivante :** [05 — Contrat, CI et déploiement vérifié](05-contrat-ci-deploiement.md)
<!-- parcours-nav-footer:end -->
