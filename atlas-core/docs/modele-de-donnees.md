# Modèle de données — tâches, comptes et workspaces

## 1. Entités

| Entité | Rôle | Invariants |
|---|---|---|
| `users` | un compte | e-mail normalisé et unique, hash Argon2id non vide |
| `refresh_tokens` | une session rotative | hash SHA-256 unique, famille, expiration, révocation |
| `workspaces` | le tenant | nom non vide (1–200), propriétaire existant |
| `workspace_members` | une adhésion | rôle `owner` ou `member`, paire (workspace, user) unique |
| `tasks` | une tâche du fil rouge | titre 1–200, description ≤ 5000 ou `null`, statut parmi `todo`, `in_progress`, `done`, `workspace_id` pour les tâches créées depuis la semaine 5 |

## 2. Diagramme ER

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "possède"
    USERS ||--o{ WORKSPACES : "possède"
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
        varchar role
        timestamptz created_at
    }

    TASKS {
        uuid id PK
        uuid workspace_id FK
        varchar title
        text description
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }
```

## 3. Contraintes

| Table | Contrainte | Raison |
|---|---|---|
| `users` | `pk_users` (id) | identifiant stable fourni par le domaine |
| `users` | `uq_users_email` | deux comptes ne peuvent pas partager une adresse |
| `refresh_tokens` | `uq_refresh_tokens_token_hash` | un hash ne peut appartenir qu'à un jeton |
| `refresh_tokens` | `fk_refresh_tokens_user` | suppression en cascade avec le compte |
| `workspaces` | `fk_workspaces_owner` | le propriétaire doit exister |
| `workspace_members` | `pk_workspace_members` | une seule adhésion par couple |
| `workspace_members` | `chk_workspace_members_role` | seuls `owner` et `member` sont acceptés |
| `tasks` | `chk_tasks_status` | interdit un statut inconnu, même en SQL direct |
| `tasks` | `fk_tasks_workspace` | une tâche pointe vers un workspace réel |

## 4. Index

| Table | Colonnes | Type | Requête visée |
|---|---|---|---|
| `tasks` | `created_at DESC, id DESC` | B-tree | liste historique (semaine 1) |
| `tasks` | `workspace_id, created_at DESC, id DESC` | B-tree | liste paginée **dans un workspace** |
| `refresh_tokens` | `token_hash` | B-tree unique | retrouver un refresh présenté |
| `refresh_tokens` | `family_id` | B-tree | révoquer toute une famille |
| `refresh_tokens` | `user_id` | B-tree | sessions d'un utilisateur |
| `workspaces` | `owner_id` | B-tree | workspaces possédés |
| `workspace_members` | `user_id` | B-tree | workspaces d'un utilisateur |

## 5. Migrations

| Numéro | Description | Réversible |
|---|---|---|
| `1765000000000` | création de `tasks`, contrainte de statut, index | oui (`drop`) |
| `1765000000001` | `users`, `refresh_tokens`, `workspaces`, `workspace_members`, `tasks.workspace_id` | oui (`drop`) |

## 6. Suppression et historique

- Suppression **réelle** pour l'instant (`DELETE`).
- Supprimer un workspace supprime ses adhésions et ses tâches (`ON DELETE CASCADE`).
- Supprimer un utilisateur supprime ses refresh tokens, ses workspaces et ses adhésions.
- Les refresh tokens expirés ne sont pas encore nettoyés automatiquement.
- Les dates sont stockées en `timestamptz` (UTC côté serveur).
