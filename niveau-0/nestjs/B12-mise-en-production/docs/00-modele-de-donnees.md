# Modèle de données — version B11

> **Date** : 6 décembre 2026.
> **Origine** : le modèle a été conçu au chapitre B01, puis transformé en
> migrations SQL et en entités TypeORM au chapitre B02. B03 ajoute l'unicité de
> l'email insensible à la casse. B05 ajoute deux tables techniques pour
> l'authentification. B09 ajoute les relations TypeORM et le plusieurs-à-
> plusieurs du catalogue : `categorie` et `materiel_categorie`. B10 ramène les
> rôles à deux valeurs, `utilisateur` et `admin`, et ajoute les règles de
> propriété dans le service du catalogue. B11 n'ajoute aucune table : il ajoute
> des index de recherche et de tri, et un calcul de statistiques.

## 1. Les tables du métier

| Table | Rôle | Clé primaire | Contraintes principales |
|---|---|---|---|
| `utilisateur` | compte qui publie et emprunte | `id` | email unique (insensible à la casse), rôle et statut dans une liste fermée |
| `materiel` | objet publié par un utilisateur | `id` | propriétaire obligatoire, nom non vide, état dans une liste |
| `emprunt` | réservation d'un matériel sur une période | `id` | dates cohérentes, pas de chevauchement actif |
| `categorie` | classement du catalogue | `id` | nom unique, slug unique |
| `materiel_categorie` | liaison plusieurs-à-plusieurs | `(materiel_id, categorie_id)` | clés étrangères avec `ON DELETE CASCADE` |

### Les deux tables techniques de B05

| Table | Rôle | Clé primaire | Contraintes principales |
|---|---|---|---|
| `session_utilisateur` | session ouverte après connexion | `id` | `jeton_hash` unique, `utilisateur_id` obligatoire, `expire_le` obligatoire |
| `tentative_connexion` | comptage des échecs de connexion | `id` | `cle_email` et `cree_le` indexés |

### Les deux rôles de B10

| Rôle | Ce qu'il peut faire |
|---|---|
| `utilisateur` | gérer ses propres matériels et lire le catalogue public |
| `admin` | gérer les matériels de tous les comptes et lister les comptes |

Le rôle ne remplace pas la propriété : un administrateur passe outre, un
utilisateur ordinaire ne peut agir que sur ce qu'il possède. La règle est
écrite dans le service du catalogue, pas dans le contrôleur.

```mermaid
erDiagram
    UTILISATEUR ||--o{ MATERIEL : "possede"
    UTILISATEUR ||--o{ EMPRUNT : "emprunte"
    UTILISATEUR ||--o{ SESSION_UTILISATEUR : "ouvre"
    MATERIEL ||--o{ EMPRUNT : "concerne"
    MATERIEL }o--o{ CATEGORIE : "classe"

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

    CATEGORIE {
        bigint id PK
        text nom UK
        text slug UK
        timestamptz cree_le
    }

    MATERIEL_CATEGORIE {
        bigint materiel_id PK, FK
        bigint categorie_id PK, FK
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
`emprunt.emprunteur_id`, `session_utilisateur.utilisateur_id`,
`materiel_categorie.materiel_id` et `materiel_categorie.categorie_id`.
`tentative_connexion` n'a volontairement aucune clé étrangère : un échec peut
concerner un email qui n'a pas de compte.

## 2. Correspondance entité / table

| Entité TypeORM | Table | Fichier |
|---|---|---|
| `Utilisateur` | `utilisateur` | `src/base-de-donnees/entites/utilisateur.entity.ts` |
| `Materiel` | `materiel` | `src/base-de-donnees/entites/materiel.entity.ts` |
| `Emprunt` | `emprunt` | `src/base-de-donnees/entites/emprunt.entity.ts` |
| `Categorie` | `categorie` | `src/base-de-donnees/entites/categorie.entity.ts` |
| `SessionUtilisateur` | `session_utilisateur` | `src/base-de-donnees/entites/session-utilisateur.entity.ts` |
| `TentativeConnexion` | `tentative_connexion` | `src/base-de-donnees/entites/tentative-connexion.entity.ts` |

Une entité TypeORM ne crée pas la table : `synchronize: false` reste la règle.
Le schéma vient uniquement des migrations.

## 3. Les relations de B09

### Un-à-plusieurs

| Relation | Côté propriétaire de la clé | Côté inverse |
|---|---|---|
| Utilisateur → Materiel | `Materiel.proprietaire` (`@ManyToOne`) | `Utilisateur.materiels` (`@OneToMany`) |
| Utilisateur → Emprunt | `Emprunt.emprunteur` (`@ManyToOne`) | `Utilisateur.emprunts` (`@OneToMany`) |
| Materiel → Emprunt | `Emprunt.materiel` (`@ManyToOne`) | `Materiel.emprunts` (`@OneToMany`) |

Ces relations réutilisent les colonnes `proprietaire_id`, `emprunteur_id` et
`materiel_id` créées en B02. Aucune migration de schéma n'est nécessaire pour
ces trois liens.

### Plusieurs-à-plusieurs

`Materiel.categories` porte `@JoinTable`. `Categorie.materiels` est le côté
inverse et ne porte pas `@JoinTable`. La table de liaison est
`materiel_categorie`.

```ts
@ManyToMany(() => Categorie, (categorie) => categorie.materiels)
@JoinTable({
  name: 'materiel_categorie',
  joinColumn: { name: 'materiel_id', referencedColumnName: 'id' },
  inverseJoinColumn: { name: 'categorie_id', referencedColumnName: 'id' },
})
categories!: Relation<Categorie[]>;
```

### Chargement

Aucune relation n'est `eager`. Une lecture charge seulement ce qu'elle demande :

```ts
const materiel = await depot.findOne({
  where: { id: 1 },
  relations: { proprietaire: true, categories: true },
});
```

Le dépôt du catalogue utilise `leftJoinAndSelect` pour la page et une jointure
de filtre séparée pour la catégorie. Cette séparation évite de perdre les
catégories non filtrées dans la réponse.

## 4. Pourquoi des `bigint`

Les identifiants sont des entiers 64 bits. Le pilote `pg` renvoie souvent un
`bigint` sous forme de chaîne, pour ne pas perdre de précision au-delà de
`Number.MAX_SAFE_INTEGER`. L'infrastructure convertit explicitement en nombre à
la frontière du domaine (`src/catalogue/infrastructure/depot-materiel.typeorm.ts`).
Ce choix évite de laisser fuiter un détail du pilote dans le reste du code.

## 5. Contraintes et leur but

| Table | Contrainte | Ce qu'elle empêche | Migration |
|---|---|---|---|
| `utilisateur` | `UNIQUE (email)` | deux comptes avec le même email écrit à l'identique | 0001 |
| `utilisateur` | `UNIQUE INDEX (lower(email))` | deux comptes avec le même email à la casse près | 0003 |
| `utilisateur` | `CHECK (role IN ('utilisateur', 'admin'))` | un rôle inventé | 0006 |
| `utilisateur` | `CHECK (statut IN (...))` | un statut inventé | 0001 |
| `materiel` | `proprietaire_id REFERENCES utilisateur` | un matériel sans propriétaire | 0001 |
| `materiel` | `CHECK (length(trim(nom)) > 0)` | un nom vide | 0001 |
| `materiel` | `CHECK (etat IN (...))` | un état inventé | 0001 |
| `emprunt` | `CHECK (retour_prevu_le > debut_le)` | des dates impossibles | 0001 |
| `emprunt` | `CHECK (statut IN (...))` | un statut inventé | 0001 |
| `emprunt` | `EXCLUDE USING gist (...)` | deux emprunts actifs qui se chevauchent | 0002 |
| `categorie` | `UNIQUE (nom)` et `UNIQUE (slug)` | deux catégories identiques | 0005 |
| `categorie` | `CHECK (slug ~ '^[a-z0-9-]+$')` | un slug avec des caractères d'URL invalides | 0005 |
| `materiel_categorie` | `PRIMARY KEY (materiel_id, categorie_id)` | deux fois le même couple | 0005 |
| `materiel_categorie` | `REFERENCES ... ON DELETE CASCADE` | une liaison orpheline | 0005 |
| `session_utilisateur` | `UNIQUE (jeton_hash)` | deux sessions avec le même jeton | 0004 |
| `session_utilisateur` | `utilisateur_id REFERENCES utilisateur ON DELETE CASCADE` | une session orpheline ; les sessions partent avec le compte | 0004 |
| `session_utilisateur` | `expire_le NOT NULL` | une session sans date de fin | 0004 |

Une contrainte de base protège les données **même si un autre programme écrit
dans la base**. Un test protège le comportement de l'API. Les deux sont
complémentaires.

## 6. Unicité de l'email

Deux règles se complètent :

1. `UNIQUE (email)` compare les chaînes telles quelles ;
2. `UNIQUE INDEX utilisateur_email_normalise_cle ON utilisateur (lower(email))`
   compare la version minuscule.

L'application normalise aussi l'email avant l'insertion (`trim` puis
`toLowerCase`). Une requête `POST /utilisateurs` avec `Camille@Exemple.Test`
crée donc le compte `camille@exemple.test`.

## 7. La contrainte d'exclusion

La règle « pas deux emprunts actifs sur le même matériel aux mêmes dates » ne
s'exprime pas avec un `UNIQUE` simple. Un `UNIQUE (materiel_id)` interdirait
**tous** les emprunts d'un même matériel, même passés.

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

## 8. Index

| Table | Index | Requête visée |
|---|---|---|
| `materiel` | `materiel_proprietaire_id_idx` | « mes matériels » |
| `materiel` | `materiel_cree_le_idx` | catalogue trié par date |
| `materiel` | `materiel_visible_cree_id_idx` (partiel) | catalogue public trié par date, ordre stable |
| `materiel` | `materiel_visible_etat_cree_idx` (partiel) | filtre par état puis tri par date |
| `materiel` | `materiel_nom_recherche_trgm_idx` (GIN, partiel) | recherche `%mot%` dans le nom |
| `materiel` | `materiel_description_recherche_trgm_idx` (GIN, partiel) | recherche `%mot%` dans la description |
| `emprunt` | `emprunteur_id` | « mes emprunts » |
| `emprunt` | `materiel_id` | disponibilité d'un matériel |
| `utilisateur` | `utilisateur_email_normalise_cle` (unique) | empêcher deux comptes avec le même email à la casse près |
| `categorie` | `categorie_nom_cle`, `categorie_slug_cle` (uniques) | filtrer par slug, éviter les doublons |
| `materiel_categorie` | clé primaire `(materiel_id, categorie_id)` | lister les catégories d'un matériel |
| `materiel_categorie` | `materiel_categorie_categorie_id_idx` | lister les matériels d'une catégorie |
| `session_utilisateur` | `session_utilisateur_utilisateur_id_idx` | retrouver et supprimer les sessions d'un compte |
| `session_utilisateur` | `session_utilisateur_expire_le_idx` | lister les sessions à nettoyer |
| `tentative_connexion` | `tentative_connexion_cle_email_cree_le_idx` | compter les échecs récents par email |

L'index de la contrainte d'exclusion sert déjà les recherches de chevauchement
par matériel. On n'ajoute pas d'index sans une requête mesurée qui le justifie.

## 9. Migrations

| Migration | Fichier | Contenu | Réversible |
|---|---|---|---|
| 0001 | `1764850000000-CreerSchemaInitial.ts` | extension, trois tables, clés, `CHECK`, `UNIQUE` | oui |
| 0002 | `1764850100000-AjouterContraintesEtIndex.ts` | contrainte d'exclusion et index | oui |
| 0003 | `1764850200000-AjouterEmailNormaliseUtilisateur.ts` | index unique sur `lower(email)` | oui |
| 0004 | `1764850300000-AjouterSessionsEtTentatives.ts` | `session_utilisateur` et `tentative_connexion` | oui |
| 0005 | `1764850400000-AjouterCategoriesEtLiaisons.ts` | `categorie` et `materiel_categorie` | oui |
| 0006 | `1764850500000-AjouterRolesAdminEtUtilisateur.ts` | rôles `utilisateur` et `admin`, conversion des anciennes valeurs | oui |
| 0007 | `1764850600000-AjouterIndexRechercheEtStatistiques.ts` | `pg_trgm`, index de recherche, de tri et de filtre | oui |

B11 active `pg_trgm` pour les deux index GIN. La migration `0007` remplace
`materiel_visible_idx`, qui ne couvrait que `cree_le`, par un index composite
`(cree_le DESC, id DESC)`. `down` recrée l'ancien index et supprime
l'extension.

Les commandes pour créer, lancer, annuler et inspecter les migrations sont dans
[`02-migrations.md`](02-migrations.md).

## 10. Suppression et conservation

- Un compte n'est pas supprimé tant qu'un emprunt existe. L'anonymisation est
  envisagée ; la durée exacte reste une question ouverte.
- Un matériel avec un historique est masqué (`masque_le`), pas supprimé.
- Un emprunt n'est jamais supprimé : il prouve le prêt.
- Une catégorie peut être supprimée : les lignes de `materiel_categorie`
  partent avec elle grâce à `ON DELETE CASCADE`.
- Une session expirée est supprimée au passage lors d'une validation, ou par
  une tâche de nettoyage à prévoir.
- Une tentative de connexion ne sert qu'au comptage : elle peut être purgée
  après la fenêtre de quinze minutes.
- Les durées de conservation seront décidées avant la mise en service.

## 11. Sources

Consultées le 6 décembre 2026.

- PostgreSQL 18 — Contraintes :
  <https://www.postgresql.org/docs/18/ddl-constraints.html>.
- TypeORM — Relations : <https://typeorm.io/docs/relations/relations>.
- TypeORM — Many-to-many relations :
  <https://typeorm.io/docs/relations/many-to-many-relations>.
- TypeORM — Migrations, Setup : <https://typeorm.io/docs/migrations/setup/>.
- PostgreSQL 18 — 14.1. Using EXPLAIN :
  <https://www.postgresql.org/docs/18/using-explain.html>.
- PostgreSQL 18 — F.35. pg_trgm — support for similarity of text using
  trigram matching : <https://www.postgresql.org/docs/18/pgtrgm.html>.
