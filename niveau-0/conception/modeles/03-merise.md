# Dossier Merise — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [cahier des charges]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis les sections dans l'ordre : données, règles, MCD, MLD, MPD.
- Supprime les crochets `[...]` et les lignes d'aide.
- Aucun nom de ville ni de pays dans les exemples.
- Aucune donnée personnelle réelle dans les exemples.
- Les choix de types et d'identifiants sont marqués « proposé, à valider par le décideur ».

---

## 1. Périmètre du modèle

| Élément | Contenu |
|---|---|
| Domaine modélisé | [ce que le modèle couvre] |
| Hors périmètre | [ce que le modèle ne couvre pas] |
| Source des règles | [cahier des charges, entretiens, documents] |
| Version | [0.1] |
| Date | [AAAA-MM-JJ] |

---

## 2. Dictionnaire de données

| Code | Libellé | Type | Taille | Obligatoire | Règle | Origine | Exemple |
|---|---|---|---|---|---|---|---|
| [table.champ] | [libellé] | [texte / entier / date / booléen] | [taille] | [oui / non] | [format, unicité, valeurs] | [saisie / calcul / système] | [valeur fictive] |
| [table.champ] | [libellé] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [table.champ] | [libellé] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### Données calculées

| Code | Calcul | Dépend de | Stockée ? |
|---|---|---|---|
| [table.champ] | [formule] | [champs] | [oui / non] |

---

## 3. Règles de gestion

| ID | Règle de gestion | Justification | Protection prévue | Test prévu |
|---|---|---|---|---|
| RG-01 | [règle en français simple] | [pourquoi] | [contrainte / code / trigger] | [test] |
| RG-02 | [règle en français simple] | [pourquoi] | [ ] | [ ] |
| RG-03 | [règle en français simple] | [pourquoi] | [ ] | [ ] |
| RG-04 | [règle en français simple] | [pourquoi] | [ ] | [ ] |

### Règles non protégeables par une contrainte simple

| Règle | Pourquoi la base ne peut pas la protéger | Protection retenue |
|---|---|---|
| [RG-xx] | [raison] | [code / trigger / procédure] |

---

## 4. MCD — modèle conceptuel des données

### 4.1 Entités

| Entité | Rôle | Identifiant | Propriétés |
|---|---|---|---|
| [ENTITE] | [rôle] | [id] | [propriétés] |
| [ENTITE] | [rôle] | [id] | [propriétés] |

### 4.2 Associations

| Association | Entité 1 | Cardinalité 1 | Entité 2 | Cardinalité 2 | Propriétés |
|---|---|---|---|---|---|
| [ASSOCIATION] | [ENTITE] | [0,1 / 1,1 / 0,n / 1,n] | [ENTITE] | [0,1 / 1,1 / 0,n / 1,n] | [propriétés] |
| [ASSOCIATION] | [ENTITE] | [ ] | [ENTITE] | [ ] | [ ] |

### 4.3 Schéma

```mermaid
flowchart LR
    A["[ENTITE A]"]
    B["[ENTITE B]"]
    C{"[ASSOCIATION]"}
    A ---|"[cardinalité]"| C
    C ---|"[cardinalité]"| B
```

### 4.4 Justification des cardinalités

| Association | Cardinalité | Justification |
|---|---|---|
| [ASSOCIATION] | [côté 1] | [règle ou cas d'usage] |
| [ASSOCIATION] | [côté 2] | [règle ou cas d'usage] |

---

## 5. MLD — modèle logique des données

### 5.1 Tables

| Table | Clé primaire | Clés étrangères | Autres contraintes |
|---|---|---|---|
| [table] | [id] | [colonne → table.colonne] | [unique, check] |
| [table] | [id] | [ ] | [ ] |
| [table] | [id] | [ ] | [ ] |

### 5.2 Schéma

```mermaid
erDiagram
    [TABLE_A] ||--o{ [TABLE_B] : "[verbe]"

    [TABLE_A] {
        bigint id PK
        text nom
    }

    [TABLE_B] {
        bigint id PK
        bigint table_a_id FK
        date cree_le
    }
```

### 5.3 Normalisation

| Forme | Vérification | Résultat |
|---|---|---|
| 1NF | valeurs atomiques, pas de groupes répétés | [oui / non, correction] |
| 2NF | pas de dépendance partielle | [oui / non, correction] |
| 3NF | pas de dépendance transitive | [oui / non, correction] |

### 5.4 Choix des identifiants

| Table | Identifiant choisi | Type | Justification | Statut |
|---|---|---|---|---|
| [table] | [id / clé naturelle] | [BIGINT / UUID / texte] | [stabilité, lisibilité, unicité] | proposé, à valider par le décideur |

---

## 6. MPD — modèle physique des données

### 6.1 Choix de la base

| Élément | Choix | Justification |
|---|---|---|
| SGBD | [PostgreSQL] | [besoin relationnel, contraintes, coût] |
| Version | [version] | [support, fonctionnalités] |
| Encodage | [UTF-8] | [textes] |
| Fuseau | [TIMESTAMPTZ] | [dates et heures] |

### 6.2 Script SQL

```sql
-- Table [table]
CREATE TABLE [table] (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    [colonne]   [type] [NOT NULL] [DEFAULT ...],
    [colonne]   [type] [NOT NULL],
    CONSTRAINT [nom_contrainte] CHECK ([expression])
);

-- Clé étrangère
ALTER TABLE [table]
    ADD CONSTRAINT [nom_fk]
    FOREIGN KEY ([colonne]) REFERENCES [autre_table] ([id]);

-- Index justifié
CREATE [UNIQUE] INDEX [nom_index]
    ON [table] ([colonne])
    [WHERE condition];
```

### 6.3 Contraintes et règles

| Règle | Contrainte SQL | Ou protection applicative | Test |
|---|---|---|---|
| [RG-01] | [contrainte] | [ ] | [test] |
| [RG-02] | [ ] | [code / trigger] | [test] |
| [RG-03] | [ ] | [ ] | [ ] |

### 6.4 Index

| Table | Colonnes | Type | Requête visée | Justification |
|---|---|---|---|---|
| [table] | [colonne] | [btree / unique / partiel] | [requête] | [mesure ou requête fréquente] |

### 6.5 Volumétrie et conservation

| Donnée | Volume estimé | Méthode d'estimation | Durée de conservation |
|---|---|---|---|
| [table] | [à mesurer] | [hypothèse / mesure] | [durée] |
| [table] | [à mesurer] | [ ] | [ ] |

**Aucun volume n'est inventé.** Les valeurs sont des hypothèses à mesurer.

---

## 7. Vérification

### 7.1 Le script se crée

- [ ] Le script passe sur une base vide.
- [ ] Les contraintes attendues sont présentes.
- [ ] Les erreurs de création sont corrigées.

### 7.2 Les règles sont protégées

| Règle | Protégée par la base | Protégée par le code | Testée | Preuve |
|---|---|---|---|---|
| [RG-01] | [oui / non] | [oui / non] | [oui / non] | [test / revue] |
| [RG-02] | [ ] | [ ] | [ ] | [ ] |
| [RG-03] | [ ] | [ ] | [ ] | [ ] |

### 7.3 Les cas limites

| Cas | Résultat attendu | Test |
|---|---|---|
| [valeur nulle] | [refus / acceptation] | [test] |
| [doublon] | [refus] | [test] |
| [date incohérente] | [refus] | [test] |
| [référence absente] | [refus] | [test] |

---

## 8. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien vérifié. Voir
`SOURCES.md`.

---

## 9. Checklist de sortie

- [ ] Le dictionnaire couvre toutes les données du périmètre.
- [ ] Chaque donnée a un type, une taille et une règle.
- [ ] Chaque règle de gestion a un identifiant `RG-xx`.
- [ ] Le MCD contient les entités, associations, propriétés et cardinalités.
- [ ] Chaque cardinalité est justifiée.
- [ ] Le MLD contient toutes les tables, clés primaires et clés étrangères.
- [ ] La normalisation est vérifiée.
- [ ] Le MPD se crée sur une base vide.
- [ ] Chaque règle est protégée par une contrainte ou par un test.
- [ ] Les règles non protégeables en base sont documentées.
- [ ] Les index sont justifiés.
- [ ] Les choix de types et d'identifiants sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
