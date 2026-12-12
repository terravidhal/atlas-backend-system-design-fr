# Modèle de données

## 1. Entités

| Entité | Rôle | Invariants |
|---|---|---|
| `utilisateur` | Un compte | email unique (insensible à la casse), rôle `utilisateur` ou `admin`, statut `actif` ou `suspendu` |
| `lien` | Un code court et son URL | code unique au format `^[0-9a-z]{4,12}$`, non réservé ; URL absolue `http`/`https` sans identifiants ; expiration future |
| `clic` | Une redirection réussie | référence toujours un lien existant, jamais modifié, aucune donnée personnelle |
| `etiquette` | Un rangement | nom et slug uniques |
| `lien_etiquette` | Liaison plusieurs-à-plusieurs | clé primaire composite `(lien_id, etiquette_id)` |
| `session_utilisateur` | Session serveur | seule l'empreinte SHA-256 du jeton est stockée |
| `tentative_connexion` | Échec de connexion | seule une empreinte de l'email est stockée |

Le statut d'un lien (`ACTIF`, `EXPIRE`, `SUPPRIME`) n'est pas stocké : il est
calculé à la lecture depuis `expire_le` et `supprime_le`.

## 2. Diagramme

```mermaid
erDiagram
    UTILISATEUR ||--o{ LIEN : "crée"
    LIEN ||--o{ CLIC : "reçoit"
    LIEN }o--o{ ETIQUETTE : "rangé par"
    UTILISATEUR ||--o{ SESSION_UTILISATEUR : "ouvre"
    UTILISATEUR ||--o{ TENTATIVE_CONNEXION : "subit"

    UTILISATEUR {
        bigint id PK
        text email UK
        text nom
        text mot_de_passe_hash
        text role
        text statut
        timestamptz cree_le
    }
    LIEN {
        uuid id PK
        bigint proprietaire_id FK
        varchar code UK
        text url_originale
        timestamptz expire_le
        timestamptz supprime_le
        timestamptz cree_le
    }
    CLIC {
        bigint id PK
        uuid lien_id FK
        timestamptz clique_le
    }
    ETIQUETTE {
        bigint id PK
        text nom UK
        text slug UK
    }
```

## 3. Contraintes principales

| Table | Contrainte | Raison |
|---|---|---|
| `lien` | `code UNIQUE` | deux liens ne partagent pas un code |
| `lien` | `code ~ '^[0-9a-z]{4,12}$'` | format stable et non ambigu |
| `lien` | `code NOT IN (...)` | ne pas masquer une route de l'API |
| `lien` | `char_length(url_originale) BETWEEN 1 AND 2048` | borner le stockage |
| `lien` | `url_originale ~* '^https?://'` | refuser `javascript:`, `data:`, `ftp:` |
| `lien` | `url_originale !~* '^[a-z]+://[^/?#]*@'` | refuser les identifiants dans l'URL |
| `lien` | `expire_le IS NULL OR expire_le > cree_le` | une expiration passée à la création est refusée |
| `clic` | `lien_id REFERENCES lien(id) ON DELETE CASCADE` | aucun clic orphelin |
| `session_utilisateur` | `jeton_hash UNIQUE` | un jeton, une session |
| `utilisateur` | index unique `lower(email)` | un email = un compte |

## 4. Index et requêtes visées

| Index | Requête visée |
|---|---|
| `lien_visible_cree_idx` (partiel `supprime_le IS NULL`) | liste par date décroissante |
| `lien_supprime_cree_idx` (partiel `supprime_le IS NOT NULL`) | historique des suppressions |
| `lien_code_recherche_trgm_idx` (GIN `lower(code)`) | recherche `%mot%` dans le code |
| `lien_url_recherche_trgm_idx` (GIN `lower(url_originale)`) | recherche `%mot%` dans l'URL |
| `lien_etiquette_etiquette_id_idx` | tous les liens d'une étiquette |
| `clic_lien_date_idx` | statistiques d'un lien et comptage |
| `utilisateur_email_normalise_cle` | unicité insensible à la casse |

Les index trigrammes utilisent l'extension `pg_trgm`, fournie avec PostgreSQL 18.

## 5. Migrations

| Numéro | Description | Réversible |
|---|---|---|
| `1765000000000` | schéma initial : utilisateur, lien, clic et index de base | oui |
| `1765000100000` | index unique `lower(email)` | oui |
| `1765000200000` | sessions et tentatives de connexion | oui |
| `1765000300000` | étiquettes et table de liaison | oui |
| `1765000400000` | rôles `utilisateur` et `admin` | oui |
| `1765000500000` | `pg_trgm`, index de recherche et de liste | oui |

`synchronize: false` : le schéma ne change que par migration.
