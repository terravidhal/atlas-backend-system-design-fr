# Modèle de données — version B05

> **Date** : 5 décembre 2026.
> **Origine** : le modèle a été conçu au chapitre B01, puis transformé en
> migrations SQL et en entités TypeORM au chapitre B02. B03 ajoute l'unicité de
> l'email insensible à la casse. B05 ajoute deux tables techniques pour
> l'authentification : `session_utilisateur` et `tentative_connexion`.

## 1. Les trois tables du métier

| Table | Rôle | Clé primaire | Contraintes principales |
|---|---|---|---|
| `utilisateur` | compte qui publie et emprunte | `id` | email unique (insensible à la casse), rôle et statut dans une liste fermée |
| `materiel` | objet publié par un utilisateur | `id` | propriétaire obligatoire, nom non vide, état dans une liste |
| `emprunt` | réservation d'un matériel sur une période | `id` | dates cohérentes, pas de chevauchement actif |

### Les deux tables techniques de B05

| Table | Rôle | Clé primaire | Contraintes principales |
|---|---|---|---|
| `session_utilisateur` | session ouverte après connexion | `id` | `jeton_hash` unique, `utilisateur_id` obligatoire, `expire_le` obligatoire |
| `tentative_connexion` | comptage des échecs de connexion | `id` | `cle_email` et `cree_le` indexés |

```mermaid
erDiagram
    UTILISATEUR ||--o{ MATERIEL : "possede"
    UTILISATEUR ||--o{ EMPRUNT : "emprunte"
    UTILISATEUR ||--o{ SESSION_UTILISATEUR : "ouvre"
    MATERIEL ||--o{ EMPRUNT : "concerne"

    UTILISATEUR {
        bigint id PK
        text email UK
        text nom
        text mot_de_passe_hash
        text role
        text statut
        timestamptz cree_le
    }

    MATERIEL {
        bigint id PK
        bigint proprietaire_id FK
        text nom
        text etat
        text description
        timestamptz masque_le
        timestamptz cree_le
    }

    EMPRUNT {
        bigint id PK
        bigint materiel_id FK
        bigint emprunteur_id FK
        date debut_le
        date retour_prevu_le
        date retourne_le
        text statut
        timestamptz cree_le
    }

    SESSION_UTILISATEUR {
        bigint id PK
        bigint utilisateur_id FK
        text jeton_hash UK
        timestamptz cree_le
        timestamptz expire_le
    }

    TENTATIVE_CONNEXION {
        bigint id PK
        text cle_email
        timestamptz cree_le
    }
```

Chaque relation du diagramme correspond à une clé étrangère réelle :
`materiel.proprietaire_id`, `emprunt.materiel_id`,
`emprunt.emprunteur_id` et `session_utilisateur.utilisateur_id`.
`tentative_connexion` n'a volontairement aucune clé étrangère : un échec peut
concerner un email qui n'a pas de compte.

## 2. Correspondance entité / table

| Entité TypeORM | Table | Fichier |
|---|---|---|
| `Utilisateur` | `utilisateur` | `src/base-de-donnees/entites/utilisateur.entity.ts` |
| `Materiel` | `materiel` | `src/base-de-donnees/entites/materiel.entity.ts` |
| `Emprunt` | `emprunt` | `src/base-de-donnees/entites/emprunt.entity.ts` |
| `SessionUtilisateur` | `session_utilisateur` | `src/base-de-donnees/entites/session-utilisateur.entity.ts` |
| `TentativeConnexion` | `tentative_connexion` | `src/base-de-donnees/entites/tentative-connexion.entity.ts` |

En B02, les clés étrangères sont des colonnes simples (`proprietaireId`,
`materielId`, `emprunteurId`). Les décorateurs de relation (`ManyToOne`,
`OneToMany`) arrivent au chapitre B09, quand on apprend à naviguer d'un objet à
l'autre.

## 3. Pourquoi des `bigint`

Les identifiants sont des entiers 64 bits. Le pilote `pg` renvoie souvent un
`bigint` sous forme de chaîne, pour ne pas perdre de précision au-delà de
`Number.MAX_SAFE_INTEGER`. L'infrastructure convertit explicitement en nombre à
la frontière du domaine (`src/catalogue/infrastructure/depot-materiel.typeorm.ts`).
Ce choix évite de laisser fuiter un détail du pilote dans le reste du code.

## 4. Contraintes et leur but

| Table | Contrainte | Ce qu'elle empêche | Migration |
|---|---|---|---|
| `utilisateur` | `UNIQUE (email)` | deux comptes avec le même email écrit à l'identique | 0001 |
| `utilisateur` | `UNIQUE INDEX (lower(email))` | deux comptes avec le même email à la casse près | 0003 |
| `utilisateur` | `CHECK (role IN (...))` | un rôle inventé | 0001 |
| `utilisateur` | `CHECK (statut IN (...))` | un statut inventé | 0001 |
| `materiel` | `proprietaire_id REFERENCES utilisateur` | un matériel sans propriétaire | 0001 |
| `materiel` | `CHECK (length(trim(nom)) > 0)` | un nom vide | 0001 |
| `materiel` | `CHECK (etat IN (...))` | un état inventé | 0001 |
| `emprunt` | `CHECK (retour_prevu_le > debut_le)` | des dates impossibles | 0001 |
| `emprunt` | `CHECK (statut IN (...))` | un statut inventé | 0001 |
| `emprunt` | `EXCLUDE USING gist (...)` | deux emprunts actifs qui se chevauchent | 0002 |
| `session_utilisateur` | `UNIQUE (jeton_hash)` | deux sessions avec le même jeton | 0004 |
| `session_utilisateur` | `utilisateur_id REFERENCES utilisateur ON DELETE CASCADE` | une session orpheline ; les sessions partent avec le compte | 0004 |
| `session_utilisateur` | `expire_le NOT NULL` | une session sans date de fin | 0004 |

Une contrainte de base protège les données **même si un autre programme écrit
dans la base**. Un test protège le comportement de l'API. Les deux sont
complémentaires.

## 4 bis. Unicité de l'email

Deux règles se complètent :

1. `UNIQUE (email)` compare les chaînes telles quelles ;
2. `UNIQUE INDEX utilisateur_email_normalise_cle ON utilisateur (lower(email))`
   compare la version minuscule.

L'application normalise aussi l'email avant l'insertion (`trim` puis
`toLowerCase`). Une requête `POST /utilisateurs` avec `Camille@Exemple.Test`
crée donc le compte `camille@exemple.test`.

L'index fonctionnel est la dernière barrière : même si un autre programme écrit
dans la base sans passer par l'API, il ne peut pas créer deux comptes qui ne
diffèrent que par la casse.

## 5. La contrainte d'exclusion

La règle « pas deux emprunts actifs sur le même matériel aux mêmes dates » ne
s'exprime pas avec un `UNIQUE` simple. Un `UNIQUE (materiel_id)` interdirait
**tous** les emprunts d'un même matériel, même passés.

La contrainte d'exclusion combine deux conditions :

1. le même `materiel_id` ;
2. deux plages de dates qui se chevauchent.

```sql
ALTER TABLE emprunt
  ADD CONSTRAINT pas_de_chevauchement
  EXCLUDE USING gist (
    materiel_id WITH =,
    daterange(debut_le, retour_prevu_le, '[]') WITH &&
  )
  WHERE (statut IN ('en_attente', 'accepte', 'en_cours'));
```

Elle a besoin de l'extension `btree_gist`, qui permet d'utiliser l'opérateur
d'égalité dans un index GiST. Une demande `en_attente` réserve les dates le temps
que le prêteur réponde : c'est une décision de conception du projet B.

## 6. Index

| Table | Index | Requête visée |
|---|---|---|
| `materiel` | `materiel_proprietaire_id_idx` | « mes matériels » |
| `materiel` | `materiel_cree_le_idx` | catalogue trié par date |
| `materiel` | `materiel_visible_idx` (partiel) | catalogue public sans les fiches masquées |
| `emprunt` | `emprunteur_id` | « mes emprunts » |
| `emprunt` | `materiel_id` | disponibilité d'un matériel |
| `utilisateur` | `utilisateur_email_normalise_cle` (unique) | empêcher deux comptes avec le même email à la casse près |
| `session_utilisateur` | `session_utilisateur_utilisateur_id_idx` | retrouver et supprimer les sessions d'un compte |
| `session_utilisateur` | `session_utilisateur_expire_le_idx` | lister les sessions à nettoyer |
| `tentative_connexion` | `tentative_connexion_cle_email_cree_le_idx` | compter les échecs récents par email |

L'index de la contrainte d'exclusion sert déjà les recherches de chevauchement
par matériel. On n'ajoute pas d'index sans une requête mesurée qui le justifie.

## 7. Migrations

| Migration | Fichier | Contenu | Réversible |
|---|---|---|---|
| 0001 | `1764850000000-CreerSchemaInitial.ts` | extension, trois tables, clés, `CHECK`, `UNIQUE` | oui |
| 0002 | `1764850100000-AjouterContraintesEtIndex.ts` | contrainte d'exclusion et index | oui |
| 0003 | `1764850200000-AjouterEmailNormaliseUtilisateur.ts` | index unique sur `lower(email)` | oui |
| 0004 | `1764850300000-AjouterSessionsEtTentatives.ts` | `session_utilisateur` et `tentative_connexion` | oui |

Les commandes pour créer, lancer, annuler et inspecter les migrations sont dans
[`02-migrations.md`](02-migrations.md).

## 8. Suppression et conservation

- Un compte n'est pas supprimé tant qu'un emprunt existe. L'anonymisation est
  envisagée ; la durée exacte reste une question ouverte.
- Un matériel avec un historique est masqué (`masque_le`), pas supprimé.
- Un emprunt n'est jamais supprimé : il prouve le prêt.
- Une session expirée est supprimée au passage lors d'une validation, ou par
  une tâche de nettoyage à prévoir.
- Une tentative de connexion ne sert qu'au comptage : elle peut être purgée
  après la fenêtre de quinze minutes.
- Les durées de conservation seront décidées avant la mise en service.

## 9. Sources

Pour la sécurité des sessions et des mots de passe, voir
[`06-authentification.md`](06-authentification.md). Consultées le 4 décembre
2026.

- PostgreSQL 18 — Contraintes :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>.
- PostgreSQL 18 — Colonnes d'identité :
  <https://www.postgresql.org/docs/18/ddl-identity-columns.html>.
- PostgreSQL 18 — `btree_gist` :
  <https://www.postgresql.org/docs/18/btree-gist.html>.
- PostgreSQL 18 — Types de plage :
  <https://www.postgresql.org/docs/18/rangetypes.html>.
- PostgreSQL 18 — `CREATE INDEX` :
  <https://www.postgresql.org/docs/18/sql-createindex.html>.
- node-postgres — Data Types :
  <https://node-postgres.com/features/types>.
