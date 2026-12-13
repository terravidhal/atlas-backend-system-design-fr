# 03 — Merise : MCD, MLD, MPD, règles de gestion, dictionnaire de données

<!-- parcours-nav:start -->
> **Tu es ici : étape 8 sur 47 du parcours.** Bloc : Conception, fiche 03.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 3 h 30 · **Prérequis** : 01 et 02 · **Livrable** : un dossier Merise
> rempli, copié depuis `modeles/03-merise.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] remplir un **dictionnaire de données** ;
- [ ] écrire des **règles de gestion** en français simple ;
- [ ] construire un **MCD** (modèle conceptuel des données) avec des entités, des
      associations et des cardinalités ;
- [ ] traduire un MCD en **MLD** (modèle logique des données) avec des clés primaires et
      des clés étrangères ;
- [ ] écrire un **MPD** (modèle physique des données) en SQL pour PostgreSQL ;
- [ ] relier chaque règle de gestion à une contrainte ou à un test.

**Pourquoi ce module existe.** Le cahier des charges dit *quoi* faire. Merise aide à dire
*avec quelles données* le faire, sans mélanger les règles métier et les choix techniques.
Un modèle de données faux coûte très cher : il faut migrer les données, réécrire les
requêtes et corriger les bugs. Ce module apprend à le poser avant de coder.

**Ce que l'on ne fait pas encore.** On ne modélise pas les traitements (MCT, MLT, MPT) ;
ils viendront avec UML et les diagrammes de séquence (04). On ne choisit pas encore la
base définitive (06). On produit un modèle relationnel propre, puis un MPD PostgreSQL.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Merise** | Une méthode francophone d'analyse et de conception des systèmes d'information. Elle sépare les données et les traitements, et propose plusieurs niveaux de modèles. |
| **Dictionnaire de données** | La liste de toutes les données utilisées par le projet, avec leur type, leur taille, leurs règles et leur origine. |
| **Règle de gestion** | Une règle du métier qui s'applique toujours. Exemple : « un matériel a un seul propriétaire ». |
| **Entité** | Un objet du métier qui a une existence propre : un membre, un matériel, un emprunt. |
| **Association** | Un lien entre deux entités : « un membre possède un matériel », « un membre emprunte un matériel ». |
| **Propriété** | Une donnée attachée à une entité ou à une association : nom, date, statut. |
| **Occurrence** | Une valeur concrète d'une entité. Exemple : le membre « A » ou le matériel « perceuse ». |
| **Cardinalité** | Le nombre de fois qu'une occurrence d'une entité peut participer à une association : `0,1`, `1,1`, `0,n`, `1,n`. |
| **Identifiant** | La propriété qui distingue une occurrence d'une autre. Dans une base relationnelle, cela devient une clé primaire. |
| **MCD** | Modèle conceptuel des données : les entités, associations, propriétés et cardinalités, indépendamment de la base. |
| **MLD** | Modèle logique des données : les tables, colonnes, clés primaires et clés étrangères. |
| **MPD** | Modèle physique des données : le SQL réel pour une base donnée, avec les types, contraintes et index. |
| **Clé primaire** | La colonne ou le groupe de colonnes qui identifie une ligne de façon unique. |
| **Clé étrangère** | Une colonne qui référence la clé primaire d'une autre table. |
| **Intégrité référentielle** | La garantie qu'une clé étrangère pointe vers une ligne qui existe. |
| **Normalisation** | Le fait d'organiser les tables pour éviter les doublons et les incohérences. |
| **Dénormalisation** | Le fait d'accepter volontairement une redondance pour améliorer une lecture, après mesure. |

---

## 3. La démarche Merise pour les données

```mermaid
flowchart TD
    A["1. Dictionnaire<br/>de données"] --> B["2. Règles<br/>de gestion"]
    B --> C["3. MCD<br/>entités et associations"]
    C --> D["4. MLD<br/>tables, clés, normalisation"]
    D --> E["5. MPD<br/>SQL, types, contraintes, index"]
    E --> F["6. Vérification<br/>règles et tests"]
    F -.->|"règle oubliée"| B
```

| Étape | Question | Livrable | Critère de sortie |
|---|---|---|---|
| 1 | quelles données manipule-t-on ? | dictionnaire | chaque donnée a un type et une règle |
| 2 | quelles règles s'appliquent toujours ? | liste `RG-xx` | chaque règle est compréhensible seule |
| 3 | quelles entités et quelles associations ? | MCD | chaque cardinalité est justifiée |
| 4 | quelles tables et quelles clés ? | MLD | chaque relation a une clé étrangère |
| 5 | quel SQL pour PostgreSQL ? | MPD | le script se crée sans erreur |
| 6 | quelles règles sont protégées ? | tableau de vérification | chaque règle a une contrainte ou un test |

**Important.** Merise couvre aussi les traitements (MCT, MLT, MPT). Ce module ne traite que
la partie **données**. Les traitements seront vus avec UML (04) et le DDD (05).

---

## 4. Les trois niveaux de modèle

| Niveau | Modèle | Ce qu'il décrit | Dépend de la base ? |
|---|---|---|---|
| Conceptuel | MCD | le métier : entités, associations, règles | non |
| Logique | MLD | les tables, les clés, la normalisation | peu |
| Physique | MPD | le SQL, les types, les index, le stockage | oui |

```mermaid
flowchart LR
    MCD["MCD<br/>« un membre emprunte un matériel »"] --> MLD["MLD<br/>tables membre, materiel, emprunt"]
    MLD --> MPD["MPD<br/>CREATE TABLE, contraintes, index"]
```

**À retenir.** On ne commence pas par le MPD. Si tu écris `CREATE TABLE` avant d'avoir
compris les entités et les règles, tu risques de figer une erreur dans le schéma.

---

## 5. Étape 1 — Le dictionnaire de données

### But

Lister toutes les données, une seule fois, avec assez de précision pour pouvoir les
implémenter et les tester.

### Les colonnes utiles

| Colonne | Rôle |
|---|---|
| **Code** | nom stable de la donnée, par exemple `membre.email` |
| **Libellé** | nom lisible, par exemple « adresse électronique » |
| **Type** | texte, entier, date, booléen, etc. |
| **Taille** | longueur maximale ou précision |
| **Obligatoire** | oui ou non |
| **Règle** | format, unicité, valeurs autorisées |
| **Origine** | saisie, calcul, import, système |
| **Exemple** | une valeur générique, sans donnée personnelle réelle |

### Exemple

| Code | Libellé | Type | Taille | Obligatoire | Règle | Origine | Exemple |
|---|---|---|---|---|---|---|---|
| `membre.id` | identifiant du membre | entier | — | oui | unique | système | `1` |
| `membre.nom` | nom affiché | texte | 120 | oui | non vide | saisie | `Camille` |
| `membre.email` | adresse électronique | texte | 254 | oui | unique, format valide | saisie | `camille@exemple.test` |
| `membre.statut` | état du compte | texte | 20 | oui | `actif` ou `suspendu` | système | `actif` |
| `materiel.nom` | nom du matériel | texte | 120 | oui | non vide | saisie | `Perceuse` |
| `materiel.etat` | état du matériel | texte | 20 | oui | `neuf`, `bon`, `use` | saisie | `bon` |
| `emprunt.debut_le` | date de début | date | — | oui | avant la date de retour prévue | saisie | `2026-01-10` |
| `emprunt.retour_prevu_le` | date de retour prévue | date | — | oui | après la date de début | saisie | `2026-01-17` |

**Piège.** Ne mets pas d'adresse réelle, de numéro de téléphone réel ou de nom de famille
réel dans un exemple. Utilise des valeurs fictives et génériques.

### Ce que le dictionnaire révèle

- deux noms différents pour la même donnée (`email` et `courriel`) ;
- une donnée obligatoire à un endroit et facultative à un autre ;
- une date stockée en texte au lieu d'un type date ;
- une donnée calculable qui est dupliquée sans raison.

---

## 6. Étape 2 — Les règles de gestion

### But

Écrire les règles du métier en français, avant de les traduire en contraintes. Une règle
de gestion doit pouvoir être comprise par une personne qui ne connaît pas SQL.

### Exemples pour le fil rouge

| ID | Règle de gestion | Justification |
|---|---|---|
| RG-01 | un matériel appartient à un seul membre | éviter les conflits de propriété |
| RG-02 | un membre ne peut pas emprunter son propre matériel | la règle n'a pas de sens métier |
| RG-03 | un matériel ne peut pas avoir deux emprunts en cours | éviter le double prêt |
| RG-04 | la date de retour prévue est postérieure à la date de début | éviter les dates impossibles |
| RG-05 | un emprunt terminé ne peut pas être rouvert | garder un historique fiable |
| RG-06 | un compte suspendu ne peut pas emprunter | appliquer la modération |

### Toutes les règles ne deviennent pas des contraintes SQL

C'est un point essentiel. Une règle peut être protégée de plusieurs façons :

| Règle | Protection possible | Pourquoi |
|---|---|---|
| RG-01 | clé étrangère `NOT NULL` | la base garantit qu'un matériel a un propriétaire |
| RG-03 | index unique partiel | un seul emprunt `en_cours` par matériel |
| RG-04 | contrainte `CHECK` | la base refuse une date incohérente |
| RG-02 | contrôle applicatif ou trigger | un `CHECK` PostgreSQL ne peut pas contenir de sous-requête |
| RG-05 | contrôle applicatif | c'est une règle de transition d'état |
| RG-06 | contrôle applicatif | dépend du statut du compte au moment de l'action |

**À retenir.** La base protège ce qu'elle peut protéger. Le code protège le reste. Chaque
règle doit avoir au moins un test, même si elle est déjà protégée par la base.

---

## 7. Étape 3 — Le MCD

### But

Dessiner les entités, les associations et les cardinalités, sans penser aux tables.

### Les éléments du MCD

- **Entité** : un objet du métier. Exemple : `MEMBRE`, `MATERIEL`.
- **Association** : un lien entre entités. Exemple : `POSSEDER`, `EMPRUNTER`.
- **Propriété** : une donnée portée par une entité ou une association.
- **Identifiant** : la propriété qui distingue les occurrences.
- **Cardinalité** : le nombre de participations possibles.

### Les cardinalités

| Cardinalité | Sens |
|---|---|
| `0,1` | zéro ou une fois |
| `1,1` | exactement une fois |
| `0,n` | zéro ou plusieurs fois |
| `1,n` | une ou plusieurs fois |

### MCD du fil rouge

```mermaid
flowchart LR
    M["MEMBRE"]
    P{"POSSEDER"}
    E{"EMPRUNTER"}
    MAT["MATERIEL"]

    M ---|"0,n"| P
    P ---|"1,1"| MAT
    M ---|"0,n"| E
    E ---|"0,n"| MAT
```

Lecture :

- un **membre** possède `0,n` matériels ; un **matériel** a exactement `1,1` propriétaire ;
- un **membre** peut avoir `0,n` emprunts ; un **matériel** peut être concerné par `0,n`
  emprunts au fil du temps.

La règle « un seul emprunt en cours par matériel » n'est pas une cardinalité simple : elle
dépend du statut et des dates. Elle sera protégée par un index unique partiel au MPD.

### Les propriétés des entités et de l'association

| Élément | Propriétés |
|---|---|
| `MEMBRE` | `id`, `nom`, `email`, `statut`, `cree_le` |
| `MATERIEL` | `id`, `nom`, `etat`, `cree_le` |
| `POSSEDER` | aucune propriété supplémentaire (le lien suffit) |
| `EMPRUNTER` | `debut_le`, `retour_prevu_le`, `retourne_le`, `statut` |

**Note sur le rendu.** Mermaid dessine des entités et des relations, mais pas les losanges
de la notation Merise. Le schéma ci-dessus est un rendu pratique des mêmes entités, des
mêmes associations et des mêmes cardinalités. La notation Merise officielle utilise des
rectangles, des ellipses et des losanges ; le fond reste identique.

### Vérifier un MCD

- [ ] Chaque entité a un identifiant.
- [ ] Chaque association relie au moins deux entités.
- [ ] Chaque cardinalité est justifiée par une règle ou un cas d'usage.
- [ ] Une association peut porter des propriétés (comme les dates d'un emprunt).
- [ ] Les règles qui ne sont pas des cardinalités sont notées à part.

---

## 8. Étape 4 — Le MLD

### But

Transformer le MCD en tables relationnelles, avec des clés primaires et des clés
étrangères. C'est ici que l'on applique les règles de passage et la normalisation.

### Les règles de passage

| Situation dans le MCD | Traduction dans le MLD |
|---|---|
| association `1,1` — `0,n` | clé étrangère du côté `1,1` vers le côté `0,n` |
| association `1,1` — `1,n` | clé étrangère du côté `1,1` vers le côté `1,n` |
| association `0,n` — `0,n` | table de jointure avec deux clés étrangères |
| association porteuse de propriétés | table dédiée, ou table de jointure enrichie |
| entité avec identifiant simple | clé primaire simple |
| entité avec identifiant composé | clé primaire composée, ou clé de substitution |

Dans le fil rouge :

- `POSSEDER` devient `materiel.proprietaire_id`, clé étrangère vers `membre.id` ;
- `EMPRUNTER` devient une table `emprunt`, avec `materiel_id`, `emprunteur_id` et les
  dates.

On ajoute un `id` technique à `emprunt`. Une clé composée `(materiel_id, emprunteur_id,
debut_le)` serait aussi possible, mais un `id` simple rend les références et les tests plus
faciles. Ce choix est **proposé, à valider par le décideur**.

### MLD du fil rouge

```mermaid
erDiagram
    MEMBRE ||--o{ MATERIEL : "possede"
    MEMBRE ||--o{ EMPRUNT : "emprunte"
    MATERIEL ||--o{ EMPRUNT : "concerne"

    MEMBRE {
        bigint id PK
        text nom
        text email UK
        text statut
        timestamptz cree_le
    }

    MATERIEL {
        bigint id PK
        bigint proprietaire_id FK
        text nom
        text etat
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
    }
```

### Normalisation

La normalisation évite de répéter la même information dans plusieurs lignes.

| Forme | Idée | Exemple de problème évité |
|---|---|---|
| **1NF** | valeurs atomiques, pas de groupes répétés | une colonne `telephones` qui contient plusieurs numéros séparés par des virgules |
| **2NF** | pas de dépendance partielle à une partie de la clé | dans une table à clé composée, une colonne qui dépend seulement d'une partie de la clé |
| **3NF** | pas de dépendance transitive entre colonnes non clés | `emprunt` contient `membre_email`, qui dépend de `membre_id`, pas de l'emprunt |

#### Exemple de correction

Avant :

```text
emprunt(id, materiel_id, materiel_nom, emprunteur_id, emprunteur_email, debut_le)
```

Problèmes :

- le nom du matériel est répété dans chaque emprunt ;
- si le matériel change de nom, il faut mettre à jour plusieurs lignes ;
- l'email de l'emprunteur est répété.

Après :

```text
membre(id, nom, email, statut)
materiel(id, proprietaire_id, nom, etat)
emprunt(id, materiel_id, emprunteur_id, debut_le, retour_prevu_le, retourne_le, statut)
```

Le nom et l'email ne vivent plus qu'à un seul endroit. C'est la 3NF.

### Clé naturelle ou clé de substitution ?

- **Clé naturelle** : une donnée du métier qui identifie déjà l'objet, par exemple l'email
  d'un membre.
- **Clé de substitution** : un identifiant technique, par exemple `id`.

On propose ici un `id` technique, plus une contrainte d'unicité sur l'email. Pourquoi ?
L'email peut changer, et une clé primaire ne devrait pas changer. Ce choix est **proposé,
à valider par le décideur**.

### Vérifier un MLD

- [ ] Chaque table a une clé primaire.
- [ ] Chaque clé étrangère pointe vers une clé primaire ou une clé unique.
- [ ] Chaque relation du MCD se retrouve dans une clé étrangère ou une table de jointure.
- [ ] Les données répétées ont été déplacées dans leur propre table.
- [ ] Les règles de gestion sont notées avec leur future protection.

---

## 9. Étape 5 — Le MPD

### But

Écrire le SQL réel pour PostgreSQL, avec les types, les contraintes et les index. Le MPD
est propre à une base donnée : un MPD PostgreSQL n'est pas un MPD MySQL.

### Choix de types

| Donnée | Type proposé | Pourquoi |
|---|---|---|
| identifiant | `BIGINT GENERATED ALWAYS AS IDENTITY` | simple, stable, adapté à un petit projet |
| nom, email | `TEXT` | PostgreSQL gère la longueur avec des contraintes si besoin |
| état, statut | `TEXT` + `CHECK` | lisible et vérifiable |
| date | `DATE` | une date sans heure |
| horodatage | `TIMESTAMPTZ` | date et heure avec fuseau |
| booléen | `BOOLEAN` | clair |

Le choix `BIGINT` plutôt que `UUID` est **proposé, à valider par le décideur**. Un `UUID` peut
être utile pour des identifiants publics ou des systèmes distribués, mais il est moins
simple à lire pour un débutant.

### Script MPD

```sql
CREATE TABLE membre (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom         TEXT   NOT NULL,
    email       TEXT   NOT NULL UNIQUE,
    statut      TEXT   NOT NULL DEFAULT 'actif'
                       CHECK (statut IN ('actif', 'suspendu')),
    cree_le     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE materiel (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietaire_id  BIGINT NOT NULL REFERENCES membre (id),
    nom              TEXT   NOT NULL,
    etat            TEXT   NOT NULL
                      CHECK (etat IN ('neuf', 'bon', 'use')),
    cree_le          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE emprunt (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    materiel_id       BIGINT NOT NULL REFERENCES materiel (id),
    emprunteur_id     BIGINT NOT NULL REFERENCES membre (id),
    debut_le          DATE   NOT NULL,
    retour_prevu_le   DATE   NOT NULL,
    retourne_le       DATE,
    statut            TEXT   NOT NULL DEFAULT 'en_cours'
                       CHECK (statut IN ('en_cours', 'termine', 'annule')),
    CHECK (retour_prevu_le > debut_le)
);

-- Un seul emprunt en cours par matériel.
CREATE UNIQUE INDEX un_emprunt_en_cours_par_materiel
    ON emprunt (materiel_id)
    WHERE statut = 'en_cours';
```

### Ce que ce script protège

| Règle | Protection |
|---|---|
| RG-01 propriétaire unique | `proprietaire_id BIGINT NOT NULL REFERENCES membre (id)` |
| RG-03 pas de double prêt | index unique partiel `WHERE statut = 'en_cours'` |
| RG-04 dates cohérentes | `CHECK (retour_prevu_le > debut_le)` |
| RG-06 compte suspendu | non protégé par ce script : contrôle applicatif |
| RG-02 pas son propre matériel | non protégé par un `CHECK` : contrôle applicatif ou trigger |
| RG-05 emprunt non rouvert | contrôle applicatif : règle de transition d'état |

**Pourquoi RG-02 n'est pas un `CHECK` ?** Parce qu'un `CHECK` PostgreSQL ne peut pas
contenir de sous-requête. Il ne peut pas lire `materiel.proprietaire_id` depuis la table
`emprunt`. On protège donc cette règle dans le service applicatif, avec un test, ou dans un
trigger si l'on veut une garantie au niveau de la base.

### Index

Un index accélère certaines lectures, mais ralentit les écritures et prend de la place. On
n'ajoute pas un index « au cas où ». On l'ajoute après une mesure ou pour une requête
fréquente identifiée.

Les clés étrangères `materiel.proprietaire_id`, `emprunt.materiel_id` et
`emprunt.emprunteur_id` sont des candidates naturelles pour des jointures. PostgreSQL crée
automatiquement un index pour une clé primaire ou une contrainte d'unicité, mais pas pour
une clé étrangère. Vérifie la documentation de ta version et mesure avant d'ajouter un
index.

### Vérifier un MPD

- [ ] Le script se crée sans erreur sur une base vide.
- [ ] Chaque règle protégée par la base a une contrainte nommée ou identifiable.
- [ ] Chaque règle non protégée par la base a un test applicatif prévu.
- [ ] Les types correspondent au dictionnaire de données.
- [ ] Les index sont justifiés par une requête ou une mesure.
- [ ] Les noms de tables et de colonnes sont cohérents.

---

## 10. Exemple complet — du dictionnaire au SQL

```mermaid
flowchart TD
    D["Dictionnaire<br/>membre, materiel, emprunt"] --> R["Règles<br/>RG-01 à RG-06"]
    R --> MCD["MCD<br/>POSSEDER, EMPRUNTER"]
    MCD --> MLD["MLD<br/>3 tables, 3 clés étrangères"]
    MLD --> MPD["MPD<br/>CREATE TABLE + index partiel"]
    MPD --> V["Vérification<br/>contraintes et tests"]
```

| Règle | Nature | Protection | Test |
|---|---|---|---|
| RG-01 | propriété | clé étrangère `NOT NULL` | test d'intégrité |
| RG-02 | interdiction métier | service applicatif ou trigger | test e2e |
| RG-03 | unicité temporelle | index unique partiel | test d'intégration |
| RG-04 | cohérence de dates | `CHECK` | test d'intégration |
| RG-05 | transition d'état | service applicatif | test unitaire |
| RG-06 | contrôle d'accès | service applicatif | test e2e |

**À retenir.** Le MPD n'est pas la fin du travail. C'est un modèle à vérifier avec des
tests. Une contrainte non testée peut être contournée par une migration ou un import.

---

## 11. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Une colonne contient plusieurs valeurs | on a stocké une liste dans un champ | créer une table séparée (1NF) |
| Le nom du membre est répété dans `emprunt` | on n'a pas normalisé | déplacer le nom dans `membre` (3NF) |
| Aucune clé primaire | on a oublié l'identifiant | ajouter une clé primaire à chaque table |
| Une clé étrangère pointe vers une colonne non unique | la cible n'est pas une clé candidate | corriger la cible ou ajouter une contrainte d'unicité |
| Deux emprunts en cours pour le même matériel | la règle n'est pas protégée | ajouter un index unique partiel |
| Un `CHECK` contient une sous-requête | PostgreSQL l'interdit | déplacer la règle dans le code ou un trigger |
| Les dates sont stockées en texte | on a choisi le mauvais type | utiliser `DATE` ou `TIMESTAMPTZ` |
| Un index est ajouté partout | on optimise sans mesure | mesurer, puis ajouter l'index utile |
| Le MCD et le MLD ne correspondent pas | on a modifié l'un sans l'autre | mettre à jour les deux et vérifier les cardinalités |

---

## 12. Exercice

### Énoncé

Reprends l'exercice 01/02 (le club de lecture qui prête des livres). Produis :

1. un dictionnaire de données pour `membre`, `livre` et `pret` ;
2. quatre règles de gestion ;
3. un MCD avec les entités, l'association de prêt et les cardinalités ;
4. un MLD avec les clés primaires et étrangères ;
5. un MPD PostgreSQL avec les contraintes principales ;
6. un tableau qui relie chaque règle à sa protection ou à son test.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucune donnée personnelle réelle dans les exemples.
- [ ] Chaque table a une clé primaire.
- [ ] Chaque règle a une protection ou un test.
- [ ] Les choix de types et d'identifiants sont marqués « proposé, à valider par le décideur ».

### Indice

Commence par les règles. La règle « un livre ne peut pas avoir deux prêts en cours » se
protège comme la règle RG-03 du fil rouge : un index unique partiel sur le livre, limité
aux prêts en cours.

### Correction — extrait

````markdown
## Dictionnaire de données
| Code | Libellé | Type | Obligatoire | Règle |
|---|---|---|---|---|
| membre.id | identifiant | entier | oui | unique |
| membre.email | adresse électronique | texte | oui | unique |
| livre.id | identifiant | entier | oui | unique |
| livre.titre | titre | texte | oui | non vide |
| pret.debut_le | date de début | date | oui | avant le retour prévu |
| pret.retour_prevu_le | date de retour prévue | date | oui | après le début |

## Règles de gestion
| ID | Règle |
|---|---|
| RG-01 | un livre a un seul propriétaire |
| RG-02 | un membre ne peut pas emprunter son propre livre |
| RG-03 | un livre ne peut pas avoir deux prêts en cours |
| RG-04 | la date de retour prévue est postérieure à la date de début |

## MLD
- `membre(id, nom, email, statut)`
- `livre(id, proprietaire_id, titre, etat)`
- `pret(id, livre_id, emprunteur_id, debut_le, retour_prevu_le, retourne_le, statut)`

## MPD — extrait
```sql
CREATE TABLE pret (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    livre_id         BIGINT NOT NULL REFERENCES livre (id),
    emprunteur_id    BIGINT NOT NULL REFERENCES membre (id),
    debut_le         DATE   NOT NULL,
    retour_prevu_le  DATE   NOT NULL,
    retourne_le      DATE,
    statut           TEXT   NOT NULL DEFAULT 'en_cours'
                      CHECK (statut IN ('en_cours', 'termine', 'annule')),
    CHECK (retour_prevu_le > debut_le)
);

CREATE UNIQUE INDEX un_pret_en_cours_par_livre
    ON pret (livre_id)
    WHERE statut = 'en_cours';
```

## Vérification
| Règle | Protection | Test |
|---|---|---|
| RG-01 | clé étrangère `NOT NULL` | intégrité |
| RG-02 | contrôle applicatif | e2e |
| RG-03 | index unique partiel | intégration |
| RG-04 | `CHECK` | intégration |
````

### Ce que l'exercice apprend

Un modèle de données se construit en trois temps : les données, les règles, puis les
tables. Si tu commences par le SQL, tu oublieras des règles. Si tu t'arrêtes au MCD, tu ne
sauras pas si les contraintes sont réellement protégées.

---

## 13. Checklist de sortie

- [ ] Le dictionnaire de données couvre toutes les données du périmètre.
- [ ] Chaque donnée a un type, une taille et une règle.
- [ ] Chaque règle de gestion a un identifiant `RG-xx`.
- [ ] Le MCD contient les entités, associations, propriétés et cardinalités.
- [ ] Chaque cardinalité est justifiée.
- [ ] Le MLD contient toutes les tables, clés primaires et clés étrangères.
- [ ] La normalisation est vérifiée (1NF, 2NF, 3NF).
- [ ] Le MPD est un script SQL qui se crée sur une base vide.
- [ ] Chaque règle est protégée par une contrainte ou par un test.
- [ ] Les règles non protégeables en base sont documentées comme telles.
- [ ] Les index sont justifiés par une requête ou une mesure.
- [ ] Les choix de types et d'identifiants sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 14. Sources

- **Hubert Tardieu, Arnold Rochfeld et René Colletti** — *La méthode Merise*, tome 1 :
  *Principes et outils*, Éditions d'Organisation, 1983, ISBN 2-7081-0551-5. Notice de
  bibliothèque : <https://www.sudoc.fr/01849692X>. Ouvrage fondateur de la méthode.
- **Dominique Nanci et Bernard Espinasse**, avec Bernard Cohen, J.-C. Asselborn et
  Henri Heckenroth — *Ingénierie des systèmes d'information : Merise deuxième génération*,
  4e édition, Vuibert, 2001, ISBN 2-7117-8674-9. Page de l'auteur et PDF libre :
  <https://pageperso.lis-lab.fr/bernard.espinasse/index.php/livre-merise/>. Chapitres sur
  la modélisation conceptuelle, logique et physique des données.
- **Wikipédia en français** — « Merise (informatique) ».
  <https://fr.wikipedia.org/wiki/Merise_(informatique)>. Vue d'ensemble des niveaux
  conceptuel, logique et physique. À compléter par les ouvrages ci-dessus, car l'article
  signale lui-même un manque de sources.
- **Edgar F. Codd** — « A Relational Model of Data for Large Shared Data Banks »,
  *Communications of the ACM*, vol. 13, no 6, juin 1970, p. 377-387.
  DOI : <https://doi.org/10.1145/362384.362685>. Origine du modèle relationnel.
- **PostgreSQL** — *Documentation 19 : Constraints*.
  <https://www.postgresql.org/docs/current/ddl-constraints.html>. Contraintes `CHECK`,
  `NOT NULL`, `UNIQUE`, clés primaires et clés étrangères.
- **PostgreSQL** — *Documentation 19 : CREATE TABLE*.
  <https://www.postgresql.org/docs/current/sql-createtable.html>. Syntaxe des contraintes
  et des clés.
- **PostgreSQL** — *Documentation 19 : Partial Indexes*.
  <https://www.postgresql.org/docs/current/indexes-partial.html>. Index unique partiel
  utilisé pour la règle « un seul emprunt en cours par matériel ».

Toutes les explications de ce module sont originales. Les sources servent à vérifier les
notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [02 — Cahier des charges : fonctionnel, technique, contraintes, critères d'acceptation, user stories](02-cahier-des-charges.md) · **Étape suivante :** [04 — UML et C4 : dessiner le système avant de le coder](04-uml-c4.md)
<!-- parcours-nav-footer:end -->
