# Architecture — semaines 1 à 5

## 1. Contexte

```mermaid
flowchart LR
    Client["Client HTTP<br/>(curl, test, futur front)"] --> API["atlas-core<br/>NestJS"]
    API --> PG[("PostgreSQL")]
    API --> Logs["Logs JSON<br/>stdout"]
```

Le système est volontairement petit : un processus NestJS, une base
PostgreSQL, des logs. Aucun cache, aucune file, aucun broker.

## 2. Conteneurs

```mermaid
flowchart LR
    subgraph Host["Machine (machine de labo partagée)"]
        subgraph API["Conteneur API (NestJS)"]
            HTTP["Contrôleurs HTTP"]
            GUARDS["JwtAuthGuard<br/>WorkspaceAccessGuard"]
            SVC["Services applicatifs"]
            DOM["Domaine"]
            REPO["Adaptateurs TypeORM"]
        end
        subgraph DB["Conteneur PostgreSQL"]
            TABLES[("users, refresh_tokens,<br/>workspaces, members, tasks")]
        end
        LOGS["stdout JSON"]
    end
    HTTP --> GUARDS --> SVC --> DOM
    SVC --> REPO --> TABLES
    HTTP --> LOGS
```

## 3. Composants

```mermaid
flowchart TB
    subgraph App["AppModule"]
        Config["ConfigModule<br/>env validé"]
        Users["UsersModule"]
        Auth["AuthModule<br/>Argon2id, JWT, refresh"]
        Workspaces["WorkspacesModule<br/>membres, rôles"]
        Tasks["TasksModule<br/>tâches imbriquées"]
        Health["HealthModule"]
        Database["DatabaseModule<br/>TypeORM"]
    end
    Auth --> Users
    Workspaces --> Auth
    Workspaces --> Users
    Tasks --> Auth
    Tasks --> Workspaces
    Auth --> Database
    Workspaces --> Database
    Tasks --> Database
    Health --> Database
    Config -.-> App
```

## 4. Séquence — se connecter

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Auth as AuthController
    participant Svc as AuthService
    participant Hash as Argon2id
    participant Users as UsersService
    participant Tokens as RefreshTokenRepository
    Client->>Auth: POST /auth/login {email, password}
    Auth->>Svc: login(email, password)
    Svc->>Users: findByEmail
    Users-->>Svc: user + password_hash
    Svc->>Hash: verify(password, hash)
    Hash-->>Svc: true/false
    Svc->>Tokens: create(refresh hash, family)
    Svc-->>Auth: access JWT + refresh opaque
    Auth-->>Client: 200 {accessToken, refreshToken}
```

## 5. Séquence — lire une tâche protégée

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Jwt as JwtAuthGuard
    participant Ws as WorkspaceAccessGuard
    participant Ctl as TasksController
    participant Svc as TasksService
    participant Repo as TypeOrmTaskRepository
    Client->>Jwt: GET /workspaces/:wid/tasks/:id + Bearer
    Jwt->>Jwt: vérifier signature, type, expiration
    Jwt->>Ws: utilisateur authentifié
    Ws->>Ws: adhésion à :wid ? sinon 404
    Ws->>Ctl: OK (membre)
    Ctl->>Svc: findOne(wid, id)
    Svc->>Repo: findById(id, wid)
    Repo-->>Svc: tâche ou null
    Svc-->>Client: 200 ou 404
```

## 6. Séquence — erreur d'isolation

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant Ws as WorkspaceAccessGuard
    participant Filter as HttpExceptionFilter
    Alice->>Ws: GET /workspaces/<workspace-de-Bob>
    Ws->>Ws: aucune adhésion
    Ws-->>Filter: NotFoundException
    Filter-->>Alice: 404 application/problem+json
```

## 7. Règles de dépendance

- Un contrôleur ne contient pas de règle métier.
- Un service applicatif orchestre le cas d'usage ; il ne connaît pas HTTP.
- Le domaine ne dépend ni de Nest ni de TypeORM.
- `users` possède la table `users`, `auth` possède les refresh tokens,
  `workspaces` possède les workspaces et les adhésions, `tasks` possède les tâches.
- Un module ne lit pas les tables d'un autre module : il passe par son service ou
  par un garde exporté.
- Toute route de workspace ou de tâche passe par `JwtAuthGuard` **et**
  `WorkspaceAccessGuard`.
- Le dépôt des tâches filtre **toujours** par `workspace_id`, même si le garde a
  déjà dit oui.
