# Modèle de données — Raccourcisseur d'URL

## 1. Entités

| Entité | Rôle | Agrégat | Invariants |
|---|---|---|---|
| `LIEN` | Un code court et son URL d'origine | `Lien` | Le code est unique, au format `0-9a-z`, long de 4 à 12, non réservé ; l'URL est absolue en `http` ou `https`, sans identifiants ; l'expiration est dans le futur |
| `CLIC` | Une redirection réussie vers un lien | `Lien` | Un clic référence toujours un lien existant ; il n'est jamais modifié ; il ne contient aucune donnée personnelle |
| `LIEN` + `CLIC` | L'historique de lecture d'un lien | `Lien` | La suppression d'un lien est logique ; les clics restent lisibles |

Le statut (`ACTIF`, `EXPIRE`, `SUPPRIME`) n'est pas stocké : il est calculé à la lecture à partir de `expire_le` et `supprime_le`. Cela évite une tâche de mise à jour et garantit que l'expiration est toujours juste.

## 2. Diagramme ER

```mermaid
erDiagram
    LIEN ||--o{ CLIC : "reçoit"

    LIEN {
        uuid id PK
        varchar code UK
        text url_originale
        timestamptz cree_le
        timestamptz expire_le
        timestamptz supprime_le
    }

    CLIC {
        bigint id PK
        uuid lien_id FK
        timestamptz clique_le
    }
```

## 3. Contraintes

| Table | Contrainte | Raison |
|---|---|---|
| `liens` | `code` `UNIQUE` | Deux liens ne peuvent pas partager le même code court |
| `liens` | `code ~ '^[0-9a-z]{4,12}$'` | Évite les caractères ambigus, les majuscules et les codes trop courts |
| `liens` | `code NOT IN ('liens', 'sante', 'docs', 'api')` | Évite les collisions avec les routes de l'API |
| `liens` | `char_length(url_originale) BETWEEN 1 AND 2048` | Borne la taille et le coût de stockage |
| `liens` | `url_originale ~* '^https?://'` | Interdit `javascript:`, `data:`, `ftp:` et les URL relatives |
| `liens` | `url_originale !~* '^[a-z]+://[^/?#]*@'` | Interdit les identifiants dans l'URL |
| `liens` | `expire_le IS NULL OR expire_le > cree_le` | Une expiration passée à la création est refusée |
| `clics` | `lien_id REFERENCES liens(id) ON DELETE CASCADE` | Aucun clic orphelin |
| `clics` | `clique_le NOT NULL DEFAULT now()` | Un clic a toujours une date |

Les contraintes de format et de schéma sont aussi vérifiées par les DTO NestJS. La base reste la dernière protection : une écriture directe ou un bug applicatif ne peut pas casser ces règles.

## 4. Index

| Table | Colonnes | Type | Requête visée |
|---|---|---|---|
| `liens` | `code` | B-tree unique (via `UNIQUE`) | `SELECT ... WHERE code = $1` pour la redirection et la détection de doublon |
| `liens` | `(cree_le DESC, id DESC)` | B-tree | `GET /liens` avec tri par date et pagination |
| `clics` | `(lien_id, clique_le DESC)` | B-tree | Statistiques d'un lien : `COUNT(*)`, `MIN`, `MAX` |
| `clics` | `(clique_le)` | B-tree | Purge ou agrégation des clics par date |

La redirection est le chemin le plus fréquent : elle tient dans un seul accès par index unique. Le comptage lit un index couvrant pour le lien.

## 5. Requêtes cibles

### Redirection

```sql
SELECT id, url_originale, expire_le, supprime_le
FROM liens
WHERE code = $1;
```

Puis, si le lien est actif :

```sql
INSERT INTO clics (lien_id) VALUES ($1);
```

### Statistiques

```sql
SELECT
  count(*) AS total_clics,
  min(clique_le) AS premier_clic_le,
  max(clique_le) AS dernier_clic_le
FROM clics
WHERE lien_id = $1;
```

À 36,5 millions de clics par an, cette requête reste bornée par l'index `(lien_id, clique_le)`. Pour un lien viral à plusieurs millions de lignes, une agrégation quotidienne ou un compteur dénormalisé sera étudié au niveau 1, étape 2, avec une mesure avant/après.

### Liste paginée

```sql
SELECT id, code, url_originale, cree_le, expire_le, supprime_le
FROM liens
WHERE ($3::text IS NULL OR code = $3)
ORDER BY cree_le DESC, id DESC
LIMIT $1 OFFSET $2;
```

La pagination par `OFFSET` est acceptable pour de petits volumes. Une pagination par curseur sera introduite quand le volume le justifiera, par exemple dans l'exercice 09 sur le fil d'actualité.

## 6. Migrations

| Numéro | Description | Réversible ? |
|---|---|---|
| `0001` | Création des tables `liens` et `clics`, des contraintes et des index | Oui, avec perte de données |

Le fichier [`../migrations/0001-init.sql`](../migrations/0001-init.sql) correspond exactement à ce document.

## 7. Suppression et historique

- **Suppression réelle ou logique** : logique. `DELETE /liens/{id}` remplit `supprime_le`. Le lien et ses clics restent en base.
- **Données à conserver** : le lien, son code, son URL d'origine, sa date de création, sa date d'expiration, sa date de suppression et les clics.
- **Données à ne pas conserver** : l'adresse IP, le `en-tête de navigateur`, les cookies et tout identifiant de visiteur. Aucune donnée personnelle n'est nécessaire au comptage.
- **Durée de conservation** : liens indéfiniment, clics 24 mois dans la v1. Une purge ou une agrégation quotidienne viendra quand le volume le justifiera.
- **Droits** : un code supprimé renvoie `410 Gone`, pas `404`, pour indiquer que le lien a existé. Le code reste réservé et ne peut pas être réutilisé.

## 8. Ce que le modèle refuse volontairement

- Pas de table `utilisateurs` en v1 : pas d'authentification.
- Pas de colonne `total_clics` dans `liens` : elle créerait un point chaud et un risque d'incohérence. Le comptage se fait à la lecture.
- Pas de table d'événements générique : les clics sont le seul événement du projet.
- Pas de partitionnement : 36,5 millions de lignes par an tiennent dans une table PostgreSQL normale avec un bon index.
