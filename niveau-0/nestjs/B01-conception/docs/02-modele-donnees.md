# Modèle de données — Prêt de matériel entre voisins

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Périmètre** : les trois entités du cœur métier — utilisateur, matériel,
> emprunt. Les photos, signalements et journaux d'audit viendront plus tard,
> quand leur besoin sera précisé.

## 1. Entités

| Entité | Rôle | Invariants |
|---|---|---|
| `utilisateur` | compte qui publie et emprunte | email unique, mot de passe haché, rôle et statut valides |
| `materiel` | objet publié par un utilisateur | un seul propriétaire, nom non vide, état dans une liste fermée |
| `emprunt` | réservation d'un matériel sur une période | dates cohérentes, pas de chevauchement actif, transitions d'état valides |

## 2. Diagramme ER

```mermaid
erDiagram
    UTILISATEUR ||--o{ MATERIEL : "possede"
    UTILISATEUR ||--o{ EMPRUNT : "emprunte"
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
```

Chaque relation du diagramme correspond à une clé étrangère réelle :
`materiel.proprietaire_id`, `emprunt.materiel_id` et `emprunt.emprunteur_id`.

## 3. Dictionnaire de données (extrait)

| Donnée | Sens | Type | Obligatoire | Contrainte | Exemple |
|---|---|---|---|---|---|
| `utilisateur.email` | identifiant de connexion | texte | oui | unique, format email, 254 max | `voisin@exemple.test` |
| `utilisateur.nom` | nom affiché | texte | oui | non vide, 120 max | `Camille` |
| `utilisateur.mot_de_passe_hash` | empreinte du mot de passe | texte | oui | jamais en clair | `$argon2id$...` |
| `utilisateur.role` | droits du compte | texte | oui | `membre`, `moderateur`, `admin` | `membre` |
| `utilisateur.statut` | état du compte | texte | oui | `actif`, `suspendu` | `actif` |
| `materiel.nom` | nom du matériel | texte | oui | non vide, 120 max | `Perceuse` |
| `materiel.etat` | état déclaré | texte | oui | `neuf`, `bon`, `use` | `bon` |
| `materiel.description` | détail facultatif | texte | non | 2000 max | `Avec sa boîte.` |
| `materiel.masque_le` | date de masquage | horodatage | non | `NULL` si visible | `2026-12-04T10:00:00Z` |
| `emprunt.debut_le` | début du prêt | date | oui | avant le retour prévu | `2026-01-10` |
| `emprunt.retour_prevu_le` | retour prévu | date | oui | après le début | `2026-01-17` |
| `emprunt.retourne_le` | retour réel | date | non | rempli à la clôture | `2026-01-16` |
| `emprunt.statut` | état du prêt | texte | oui | liste fermée | `en_attente` |

## 4. Contraintes

| Table | Contrainte | Raison | Règle |
|---|---|---|---|
| `utilisateur` | `email UNIQUE` | un compte par email | RG-10 |
| `utilisateur` | `CHECK (role IN (...))` | éviter un rôle inconnu | RG-10 |
| `utilisateur` | `CHECK (statut IN (...))` | éviter un statut inconnu | RG-06 |
| `materiel` | `proprietaire_id NOT NULL REFERENCES utilisateur` | un propriétaire obligatoire | RG-01 |
| `materiel` | `CHECK (length(trim(nom)) > 0)` | nom non vide | — |
| `materiel` | `CHECK (etat IN (...))` | état dans la liste | — |
| `emprunt` | `CHECK (retour_prevu_le > debut_le)` | dates cohérentes | RG-04 |
| `emprunt` | `CHECK (statut IN (...))` | statut dans la liste | RG-05 |
| `emprunt` | `EXCLUDE USING gist (...)` | pas de chevauchement actif | RG-03 |

### Pourquoi une contrainte d'exclusion

Un `UNIQUE` simple sur `materiel_id` interdirait **tous** les emprunts d'un même
matériel, même passés. La contrainte d'exclusion dit : « pour le même matériel,
deux périodes actives ne peuvent pas se chevaucher ». Elle a besoin de
l'extension `btree_gist`, qui permet de combiner l'égalité sur `materiel_id` et
le chevauchement sur une plage de dates.

Une demande au statut `en_attente` compte comme active : elle réserve les dates
le temps que le prêteur réponde. C'est un choix de conception, proposé à
validation. La question Q-05 (durée de vie d'une demande) doit être tranchée
avant la mise en service.

## 5. Aperçu PostgreSQL

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE utilisateur (
    id                 BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email              TEXT   NOT NULL UNIQUE,
    nom                TEXT   NOT NULL CHECK (length(trim(nom)) > 0),
    mot_de_passe_hash  TEXT   NOT NULL,
    role               TEXT   NOT NULL DEFAULT 'membre'
                       CHECK (role IN ('membre', 'moderateur', 'admin')),
    statut             TEXT   NOT NULL DEFAULT 'actif'
                       CHECK (statut IN ('actif', 'suspendu')),
    cree_le            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE materiel (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietaire_id  BIGINT NOT NULL REFERENCES utilisateur (id),
    nom              TEXT   NOT NULL CHECK (length(trim(nom)) > 0),
    etat             TEXT   NOT NULL CHECK (etat IN ('neuf', 'bon', 'use')),
    description      TEXT,
    masque_le        TIMESTAMPTZ,
    cree_le          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE emprunt (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    materiel_id       BIGINT NOT NULL REFERENCES materiel (id),
    emprunteur_id     BIGINT NOT NULL REFERENCES utilisateur (id),
    debut_le          DATE   NOT NULL,
    retour_prevu_le   DATE   NOT NULL,
    retourne_le       DATE,
    statut            TEXT   NOT NULL DEFAULT 'en_attente'
                       CHECK (statut IN (
                         'en_attente', 'accepte', 'refuse',
                         'annule', 'en_cours', 'termine', 'litige'
                       )),
    cree_le           TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (retour_prevu_le > debut_le)
);

-- Deux emprunts actifs ne peuvent pas se chevaucher sur un même matériel.
ALTER TABLE emprunt
    ADD CONSTRAINT pas_de_chevauchement
    EXCLUDE USING gist (
        materiel_id WITH =,
        daterange(debut_le, retour_prevu_le, '[]') WITH &&
    )
    WHERE (statut IN ('en_attente', 'accepte', 'en_cours'));
```

Le SQL ci-dessus est un **aperçu de conception**, pas encore une migration. Les
migrations versionnées arrivent au chapitre B02.

## 6. Index

| Table | Colonnes | Type | Requête visée |
|---|---|---|---|
| `utilisateur` | `email` | B-tree unique | connexion, unicité |
| `materiel` | `proprietaire_id` | B-tree | « mes matériels » |
| `materiel` | `cree_le` | B-tree | catalogue trié par date |
| `materiel` | `(masque_le)` partiel `WHERE masque_le IS NULL` | B-tree | catalogue public |
| `emprunt` | `emprunteur_id` | B-tree | « mes emprunts » |
| `emprunt` | `materiel_id` | B-tree | disponibilité d'un matériel |

L'index d'exclusion de la section 5 sert déjà les recherches de chevauchement
par matériel. On ne crée pas d'index supplémentaire sans une requête mesurée qui
le justifie.

## 7. Migrations prévues

| Numéro | Description | Réversible ? |
|---|---|---|
| 0001 | créer `utilisateur`, `materiel`, `emprunt` avec clés, `CHECK` et `UNIQUE` | oui |
| 0002 | ajouter `btree_gist`, la contrainte d'exclusion et les index | oui |
| 0003 | ajouter les tables photo, signalement et journal d'audit (plus tard) | oui |

## 8. Suppression et historique

- **Compte** : suppression réelle interdite tant qu'un emprunt existe. Une
  anonymisation est envisagée ; la durée exacte reste la question Q-01.
- **Matériel** : suppression logique par `masque_le` quand il a un historique.
  Une suppression réelle n'est possible que sans emprunt.
- **Emprunt** : jamais supprimé, car il prouve le prêt. Durée de conservation à
  décider (Q-01).
- **Journal d'audit** : ajout seul, durée à décider (Q-02).

## 9. Sources

- PostgreSQL — Constraints :
  <https://www.postgresql.org/docs/current/ddl-constraints.html>.
- PostgreSQL — `btree_gist` :
  <https://www.postgresql.org/docs/current/btree-gist.html>.
- PostgreSQL — Range types :
  <https://www.postgresql.org/docs/current/rangetypes.html>.
- ISO 8601-1:2019 — dates et heures :
  <https://www.iso.org/standard/70907.html>.
- RFC 3339 — horodatages :
  <https://www.rfc-editor.org/rfc/rfc3339.html>.
