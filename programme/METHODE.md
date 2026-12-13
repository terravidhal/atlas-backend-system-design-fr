# MÉTHODE — Concevoir un backend NestJS, du petit au système évolutif

> Pour toi. On apprend le **system design backend** avec NestJS.
> Pas de front-end : on teste uniquement les API (curl, Postman, Bruno, tests e2e, tests de charge).
> La méthode complète est ici. `README.md` donne le parcours, `SOURCES.md` donne les liens vérifiés.

---

## 1. Pourquoi une méthode

Un backend ne commence pas par `nest new`. Il commence par des questions :

- Qui utilise le système ?
- Que doit-il faire, et que doit-il refuser ?
- Combien de requêtes, de données et de temps avons-nous ?
- Quelles erreurs sont normales ?
- Que se passe-t-il si la base tombe, si un message arrive deux fois, si le trafic double ?

La méthode suit toujours le même ordre. On peut raccourcir une étape pour un petit projet, mais on doit savoir pourquoi on la raccourcit.

Trois principes :

1. **Comprendre avant de coder.** Le contrat et le modèle passent avant l'implémentation.
2. **Mesurer avant d'optimiser.** Pas de cache, pas de file, pas de microservice sans une mesure qui montre le problème.
3. **Décider et écrire.** Une décision structurante qui n'est pas écrite sera oubliée ou contredite.

---

## 2. Le cycle complet

```mermaid
flowchart TD
    A["1. Exigences<br/>fonctionnelles et non fonctionnelles"]
    B["2. Estimations<br/>charge, stockage, débit"]
    C["3. Contrat d'API<br/>OpenAPI 3.1"]
    D["4. Modèle de données<br/>diagramme ER"]
    E["5. Diagrammes<br/>C4 + séquences"]
    F["6. Décisions<br/>ADR"]
    G["7. Implémentation<br/>NestJS, modules, couches"]
    H["8. Tests<br/>unitaires et e2e"]
    I["9. Observabilité<br/>logs, métriques, traces"]
    J["10. Montée en charge<br/>cache, files, réplicas, découpage"]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J
    J -.->|"mesures, incidents, nouveaux besoins"| A
```

Le cycle n'est pas une cascade parfaite. En pratique, une mesure ou un incident renvoie aux exigences, puis à une décision, puis au code. C'est normal.

---

## 3. Les trois tailles de projet

La même méthode s'applique partout. Seule l'ampleur change.

| Taille | Exemple | Architecture | Étapes à approfondir |
|---|---|---|---|
| **Petit** | API de tâches ou de notes | 1 module, PostgreSQL, pas de cache ni de file | 1 à 9 ; étape 10 = un test de charge simple |
| **Moyen** | Réservation, facturation, catalogue | Monolithe modulaire, auth, outbox, cache | 1 à 10 |
| **Grand** | Plateforme avec commandes et notifications | Plusieurs services, broker, sagas, traces distribuées | 1 à 10, avec plus de rigueur sur 5, 6, 9 et 10 |

```mermaid
flowchart LR
    P1["Petit projet<br/>API CRUD<br/>1 module, 1 base"]
    P2["Projet moyen<br/>Monolithe modulaire<br/>3 à 5 modules, auth, outbox"]
    P3["Grand projet<br/>Services + événements<br/>broker, sagas, traces"]

    P1 --> P2 --> P3
```

**Règle** : on ne saute pas du petit projet au grand projet. Le découpage en services se justifie par une mesure, une équipe ou un cycle de déploiement, pas par la mode.

---

## 4. La fiche projet

Chaque projet commence par une fiche courte. Elle évite de mélanger plusieurs sujets.

**Modèle vide à copier dans `docs/00-projet.md` :**

```markdown
# Projet — [Nom]

- **Palier** : 0 | 1 | 2 | 3
- **But** :
- **Durée prévue** :
- **Périmètre inclus** :
- **Hors périmètre** :
- **Critères de réussite** :
- **Étapes à approfondir** :
- **Risques connus** :
```

---

## 5. Le dossier de conception

Pour chaque projet, on garde les livrables au même endroit :

```text
projet/
  README.md
  docs/
    00-projet.md
    01-exigences.md
    02-estimations.md
    04-modele-donnees.md
    05-architecture.md
    07-realisation.md
    08-tests.md
    09-observabilite.md
    10-montee-en-charge.md
    adr/
      0001-[titre-court].md
  openapi.yaml
  src/
  test/
  migrations/
  k6/
```

Le contrat d'API vit dans `openapi.yaml`. Les décisions vivent dans `docs/adr/`. Le reste est numéroté comme les étapes.

---

## 6. Les 10 étapes de conception en un tableau

Ces dix étapes sont celles de la **méthode de conception**. Le fil rouge du
niveau 1 a, lui, **onze étapes d'architecture (0 à 10)**. Ne confonds pas les
deux familles.

| # | Étape | Question principale | Livrable | Critère de sortie |
|---|---|---|---|---|
| 1 | Exigences | Que doit faire le système, et dans quelles limites ? | `docs/01-exigences.md` | Chaque exigence a une cible et une priorité |
| 2 | Estimations | Combien de charge, de stockage et de débit ? | `docs/02-estimations.md` | Les ordres de grandeur sont écrits avec leurs hypothèses |
| 3 | Contrat d'API | Quelles routes, quelles entrées, quelles erreurs ? | `openapi.yaml` | Chaque route a un cas heureux et un cas d'erreur |
| 4 | Modèle de données | Quelles entités, contraintes et index ? | `docs/04-modele-donnees.md` | Le diagramme ER et les migrations sont cohérents |
| 5 | Diagrammes | Qui appelle qui, et dans quel ordre ? | `docs/05-architecture.md` | Contexte, conteneurs, composants et séquences existent |
| 6 | ADR | Quelles décisions, et pourquoi ? | `docs/adr/` | Chaque décision structurante a un ADR |
| 7 | Implémentation | Quels modules et quelles couches NestJS ? | `src/` + `docs/07-realisation.md` | Le contrôleur est mince, le domaine est testable |
| 8 | Tests | Comment prouver que tout tient ? | `test/` + `docs/08-tests.md` | Chaque route a un test heureux et un test d'erreur |
| 9 | Observabilité | Comment voir ce qui se passe en production ? | `docs/09-observabilite.md` | Logs, métriques et traces sont branchés |
| 10 | Montée en charge | Que faut-il ajouter quand la charge augmente ? | `docs/10-montee-en-charge.md` | Chaque levier a une mesure avant/après |

---

## Étape 1 — Exigences fonctionnelles et non fonctionnelles

### But

Dire ce que le système fait, pour qui, et ce qu'il doit supporter. Une exigence sans cible mesurable n'est pas une exigence : c'est un souhait.

### À faire

- Lister les acteurs et leurs cas d'usage.
- Écrire les règles métier et les cas d'erreur attendus.
- Séparer le **fonctionnel** (ce que le système fait) du **non fonctionnel** (latence, débit, disponibilité, sécurité, coût).
- Donner une cible mesurable à chaque exigence non fonctionnelle.
- Prioriser avec une échelle simple : `Must`, `Should`, `Could`, `Won't`.
- Noter les hypothèses et les questions ouvertes.

### Livrable

`docs/01-exigences.md`

### Modèle vide à copier

```markdown
# Exigences — [Nom du projet]

## 1. Contexte
- Problème :
- Utilisateurs :
- Périmètre inclus :
- Hors périmètre :
- Contraintes (temps, équipe, budget, hébergement) :

## 2. Acteurs
| Acteur | Ce qu'il veut faire | Droits |
|---|---|---|
| ... | ... | ... |

## 3. Exigences fonctionnelles
| ID | Exigence | Acteur | Règle métier | Priorité |
|---|---|---|---|---|
| F1 | ... | ... | ... | Must |
| F2 | ... | ... | ... | Should |

## 4. Cas d'erreur attendus
| ID | Situation | Réponse attendue |
|---|---|---|
| E1 | Donnée invalide | 400 + détail du champ |
| E2 | Ressource absente | 404 |
| E3 | Conflit d'état | 409 |
| E4 | Action non autorisée | 403 |

## 5. Exigences non fonctionnelles
| ID | Exigence | Cible | Comment on mesure | Priorité |
|---|---|---|---|---|
| N1 | Latence | p95 < 200 ms | test de charge | Must |
| N2 | Débit | 50 req/s au pic | test de charge | Must |
| N3 | Disponibilité | 99,5 % | métriques | Should |
| N4 | Sécurité | auth + validation | revue + tests | Must |
| N5 | Coût | ... | facture | Could |

## 6. Hypothèses
- ...

## 7. Questions ouvertes
- ...
```

### Critère de passage

Toute exigence non fonctionnelle a une **cible** et une **mesure**. On sait dire comment on vérifiera qu'elle est tenue.

---

## Étape 2 — Estimations : charge, stockage, débit

### But

Passer des phrases aux ordres de grandeur. On ne cherche pas la précision au début : on cherche à savoir si le système tient dans une petite base ou s'il faut déjà penser à plusieurs machines.

### Formules utiles

- **Requêtes par seconde (moyenne)** = requêtes par jour ÷ 86 400.
- **Pic** = moyenne × facteur de pic (souvent 2 à 10).
- **Stockage par an** = nombre de lignes par an × taille moyenne d'une ligne × facteur d'index (souvent 1,5 à 2).
- **Bande passante** = requêtes par seconde × taille moyenne d'une réponse.
- **Connexions base** = requêtes simultanées × temps de traitement ÷ temps total.

### Exemple rapide

100 000 requêtes par jour :

- moyenne : 100 000 ÷ 86 400 ≈ **1,2 req/s** ;
- pic × 10 : ≈ **12 req/s** ;
- réponse de 5 Ko : 12 × 5 Ko ≈ **60 Ko/s**, soit très peu.

C'est un petit système. Il n'a pas besoin de microservices. Il a besoin d'une base correcte, d'index et de tests.

### Livrable

`docs/02-estimations.md`

### Modèle vide à copier

```markdown
# Estimations — [Nom du projet]

## 1. Hypothèses
| Donnée | Valeur | Source / hypothèse |
|---|---|---|
| Utilisateurs actifs par jour | ... | hypothèse |
| Requêtes par jour | ... | ... |
| Facteur de pic | ... | ... |
| Taille moyenne d'une requête | ... | ... |
| Taille moyenne d'une réponse | ... | ... |
| Données créées par jour | ... | ... |

## 2. Débit
- Requêtes/s moyen : ... ÷ 86 400 = ...
- Requêtes/s au pic : ... × ... = ...
- Bande passante : ... × ... = ...

## 3. Stockage
| Donnée | Taille par ligne | Lignes par an | Total par an |
|---|---|---|---|
| ... | ... | ... | ... |

## 4. Calcul
- CPU estimé :
- Mémoire estimée :
- Connexions base estimées :

## 5. Conclusion
- Le système doit tenir : ... req/s, ... Go/an, ... ms au p95.
- Marge de sécurité :
- Ce qui peut attendre :
```

### Critère de passage

Les chiffres sont des **ordres de grandeur**, pas des promesses. Chaque hypothèse a une source ou une justification.

---

## Étape 3 — Contrat d'API (OpenAPI)

### But

Définir les routes, les entrées, les sorties et les erreurs **avant** de coder. Le contrat est la promesse faite aux clients de l'API.

### À faire

- Écrire l'API en **OpenAPI 3.1**.
- Utiliser des noms de ressources au pluriel : `/taches`, `/commandes`.
- Définir un format d'erreur stable : **RFC 9457** (`application/problem+json`).
- Prévoir la pagination, le filtrage et le tri.
- Prévoir l'**idempotence** (`Idempotency-Key`) sur les `POST` sensibles : paiement, création de commande, webhook.
- Définir l'authentification et les autorisations.
- Donner un exemple de requête et de réponse pour chaque route importante.
- Valider le fichier avec un linter OpenAPI.

### Livrable

`openapi.yaml`

### Modèle vide à copier

```yaml
openapi: 3.1.0
info:
  title: "[Nom de l'API]"
  version: "0.1.0"
  description: "[But de l'API]"

servers:
  - url: "http://localhost:3000"
    description: "Développement"

paths:
  "/[ressources]":
    get:
      summary: "Lister les [ressources]"
      parameters:
        - name: "page"
          in: "query"
          schema:
            type: "integer"
            minimum: 1
            default: 1
        - name: "limit"
          in: "query"
          schema:
            type: "integer"
            minimum: 1
            maximum: 100
            default: 20
        - name: "sort"
          in: "query"
          schema:
            type: "string"
            example: "-created_at"
      responses:
        "200":
          description: "Liste paginée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/RessourcePage"
        "400":
          $ref: "#/components/responses/Problem"
        "401":
          $ref: "#/components/responses/Problem"

    post:
      summary: "Créer une [ressource]"
      parameters:
        - name: "Idempotency-Key"
          in: "header"
          required: false
          schema:
            type: "string"
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/RessourceInput"
      responses:
        "201":
          description: "Créée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Ressource"
        "400":
          $ref: "#/components/responses/Problem"
        "409":
          $ref: "#/components/responses/Problem"

  "/[ressources]/{id}":
    get:
      summary: "Lire une [ressource]"
      parameters:
        - name: "id"
          in: "path"
          required: true
          schema:
            type: "string"
            format: "uuid"
      responses:
        "200":
          description: "Trouvée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Ressource"
        "404":
          $ref: "#/components/responses/Problem"

components:
  securitySchemes:
    bearerAuth:
      type: "http"
      scheme: "bearer"
      bearerFormat: "JWT"

  schemas:
    Ressource:
      type: "object"
      required: ["id", "created_at"]
      properties:
        id:
          type: "string"
          format: "uuid"
        created_at:
          type: "string"
          format: "date-time"

    RessourceInput:
      type: "object"
      required: ["nom"]
      properties:
        nom:
          type: "string"
          minLength: 1
          maxLength: 200

    RessourcePage:
      type: "object"
      required: ["items", "page", "limit", "total"]
      properties:
        items:
          type: "array"
          items:
            $ref: "#/components/schemas/Ressource"
        page:
          type: "integer"
        limit:
          type: "integer"
        total:
          type: "integer"

    Problem:
      type: "object"
      required: ["type", "title", "status"]
      properties:
        type:
          type: "string"
          format: "uri-reference"
        title:
          type: "string"
        status:
          type: "integer"
        detail:
          type: "string"
        instance:
          type: "string"
          format: "uri-reference"

  responses:
    Problem:
      description: "Erreur au format RFC 9457"
      content:
        application/problem+json:
          schema:
            $ref: "#/components/schemas/Problem"
```

### Critère de passage

Chaque route a au moins **un cas heureux** et **un cas d'erreur**. Les noms sont stables. Une erreur ne renvoie jamais un format différent selon la route.

---

## Étape 4 — Modèle de données et diagramme ER

### But

Traduire le métier en tables sans perdre les règles. Le modèle de données est un détail d'implémentation, mais un détail qui coûte cher quand il est faux.

### À faire

- Partir des entités, des agrégats et des invariants.
- Définir les clés primaires, les clés étrangères et les contraintes d'unicité.
- Ajouter des index sur les colonnes utilisées pour filtrer, trier et joindre.
- Versionner les migrations.
- Penser à la suppression (suppression réelle ou logique) et à l'historique.
- Ne pas cacher des règles métier importantes uniquement dans le code : une contrainte `UNIQUE`, `CHECK` ou `FOREIGN KEY` protège aussi les données.

### Livrable

`docs/04-modele-donnees.md` + `migrations/`

### Modèle vide à copier

````markdown
# Modèle de données — [Nom]

## 1. Entités
| Entité | Rôle | Agrégat | Invariants |
|---|---|---|---|
| ... | ... | ... | ... |

## 2. Diagramme ER
```mermaid
erDiagram
    UTILISATEUR ||--o{ PROJET : "possède"
    PROJET ||--o{ TACHE : "contient"

    UTILISATEUR {
        uuid id PK
        string email UK
        timestamptz created_at
    }

    PROJET {
        uuid id PK
        uuid utilisateur_id FK
        string nom
        timestamptz created_at
    }

    TACHE {
        uuid id PK
        uuid projet_id FK
        string titre
        string statut
        timestamptz created_at
    }
```

## 3. Contraintes
| Table | Contrainte | Raison |
|---|---|---|
| ... | ... | ... |

## 4. Index
| Table | Colonnes | Type | Requête visée |
|---|---|---|---|
| ... | ... | ... | ... |

## 5. Migrations
| Numéro | Description | Réversible ? |
|---|---|---|
| 0001 | ... | oui |

## 6. Suppression et historique
- Suppression réelle ou logique :
- Données à conserver :
- Durée de conservation :
````

Remplace les entités d'exemple (`UTILISATEUR`, `PROJET`, `TACHE`) par les tiennes. Vérifie que chaque relation du diagramme correspond à une clé étrangère réelle.

### Critère de passage

Chaque règle métier importante est protégée par une contrainte **ou** par un test. Chaque requête fréquente a un index qui la sert.

---

## Étape 5 — Diagrammes C4 et diagrammes de séquence

### But

Montrer l'architecture à trois niveaux, puis les flux importants dans le temps. Un bon diagramme répond à une question précise. Un diagramme qui montre tout ne montre rien.

### Les niveaux C4

- **Contexte** : le système vu de l'extérieur. Qui l'utilise ? Quels systèmes externes appelle-t-il ?
- **Conteneurs** : les grosses briques déployables. API, base de données, cache, file de messages, worker.
- **Composants** : l'intérieur d'un conteneur. Contrôleur, service, domaine, repository.
- **Séquence** : l'ordre des appels pour un flux critique, avec les erreurs et les retries.

### À faire

- Un diagramme de contexte.
- Un diagramme de conteneurs.
- Un diagramme de composants pour le conteneur le plus important.
- Deux ou trois séquences : création, lecture paginée, paiement ou webhook.
- Nommer les technologies et les protocoles.
- Montrer au moins un chemin d'erreur.
- Garder les diagrammes à jour : un diagramme faux est pire qu'un diagramme absent.

### Livrable

`docs/05-architecture.md`

### Modèle vide à copier

````markdown
# Architecture — [Nom]

## 1. Contexte
```mermaid
C4Context
    title Contexte — [Nom du système]
    Person(utilisateur, "[Acteur]", "[Ce qu'il fait]")
    System(systeme, "[Nom du système]", "[Ce qu'il fait]")
    System_Ext(externe, "[Système externe]", "[Ce qu'il fournit]")
    Rel(utilisateur, systeme, "Utilise", "HTTPS/JSON")
    Rel(systeme, externe, "Appelle", "[Protocole]")
```

## 2. Conteneurs
```mermaid
C4Container
    title Conteneurs — [Nom du système]
    Person(utilisateur, "[Acteur]", "[Rôle]")
    Container(api, "API", "NestJS", "Expose les routes HTTP")
    ContainerDb(base, "Base de données", "PostgreSQL", "Stocke les données")
    Container(cache, "Cache", "Redis", "Accélère les lectures")
    Rel(utilisateur, api, "Appelle", "HTTPS/JSON")
    Rel(api, base, "Lit et écrit", "SQL")
    Rel(api, cache, "Lit et écrit", "Redis")
```

## 3. Composants
```mermaid
C4Component
    title Composants — [Conteneur]
    Container_Boundary(api, "API NestJS") {
        Component(controleur, "Contrôleur", "NestJS", "Valide et route")
        Component(service, "Service applicatif", "NestJS", "Orchestre le cas d'usage")
        Component(domaine, "Domaine", "TypeScript", "Règles métier")
        Component(repo, "Repository", "TypeORM", "Persistance")
    }
    Rel(controleur, service, "Appelle")
    Rel(service, domaine, "Utilise")
    Rel(service, repo, "Utilise")
```

## 4. Séquence — cas heureux
```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API NestJS
    participant DB as PostgreSQL
    Client->>API: POST /[ressources]
    API->>API: Valider et autoriser
    API->>DB: INSERT ...
    DB-->>API: OK
    API-->>Client: 201 Created
```

## 5. Séquence — cas d'erreur
```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as API NestJS
    participant DB as PostgreSQL
    Client->>API: POST /[ressources]
    API->>DB: INSERT ...
    DB-->>API: Erreur de contrainte
    API-->>Client: 409 Conflict + problem+json
```

## 6. Notes
- Décisions visibles :
- Points à surveiller :
````

Supprime les conteneurs dont tu n'as pas besoin (cache, broker) et ajoute ceux qui existent vraiment. Un diagramme doit rester vrai, même s'il est moins joli.

### Critère de passage

On peut répondre à « qui appelle qui, avec quelle technologie, et que se passe-t-il en cas d'erreur ? » sans lire le code.

---

## Étape 6 — Décisions d'architecture (ADR)

### But

Garder la trace des choix et de leurs raisons. Un ADR (Architecture Decision Record) est une fiche courte : une décision, son contexte, les alternatives et les conséquences.

### À faire

- Écrire un ADR par décision structurante : monolithe ou services, choix de base, cache, file de messages, authentification, style d'API.
- Rester court : une page suffit.
- Indiquer le statut : `proposé`, `accepté`, `remplacé`, `abandonné`.
- Lister les alternatives **et** pourquoi elles n'ont pas été choisies.
- Écrire les conséquences positives et négatives.
- Ne pas supprimer un ancien ADR : le remplacer par un nouveau qui le référence.

### Livrable

`docs/adr/0001-[titre-court].md` + `docs/adr/README.md` (index)

### Modèle vide à copier

```markdown
# ADR-0001 — [Titre court]

- **Statut** : proposé | accepté | remplacé | abandonné
- **Date** : AAAA-MM-JJ
- **Décideurs** : ...
- **Remplacé par** : ADR-XXXX (si applicable)

## Contexte
[Le problème, les contraintes, les faits. Pas d'opinion ici.]

## Décision
[Ce qu'on a choisi, en une ou deux phrases.]

## Alternatives considérées
1. [Alternative] — pourquoi elle n'a pas été retenue.
2. [Alternative] — pourquoi elle n'a pas été retenue.

## Conséquences
- **Positives** :
- **Négatives** :
- **Actions** :

## Références
- ...
```

### Exemple de décision

« Nous restons en **monolithe modulaire** pour le premier palier de charge : l'équipe est petite, les modules n'ont pas besoin d'être déployés séparément, et un découpage en services ajouterait des appels réseau et des transactions distribuées sans bénéfice mesuré. »

### Critère de passage

Une nouvelle personne comprend pourquoi le système est ainsi, et ce qu'on a **refusé** de faire.

---

## Étape 7 — Implémentation NestJS : modules et couches

### But

Construire par incréments, avec des frontières claires. Le code doit pouvoir grandir sans être réécrit à chaque nouvelle fonctionnalité.

### À faire

- Un **module NestJS par contexte métier** : `taches`, `projets`, `facturation`, `identite`.
- Un contrôleur mince : il valide, il route, il traduit les erreurs. Pas de règle métier.
- Un service applicatif : il orchestre le cas d'usage et la transaction.
- Un domaine : entités, value objects, invariants. Il ne dépend ni de NestJS ni de l'ORM.
- Un repository derrière une interface : l'infrastructure peut changer sans toucher au domaine.
- Des DTO validés à l'entrée.
- Une configuration validée au démarrage.
- Des migrations versionnées.
- Un filtre d'exception qui produit du `application/problem+json`.
- Des health checks.
- Un module ne lit pas les tables d'un autre module.

### Livrable

`src/` + `docs/07-realisation.md`

### Modèle vide à copier

````markdown
# Réalisation — [Nom]

## 1. Arborescence
```text
src/
  main.ts
  app.module.ts
  common/
    errors/
    auth/
    config/
  modules/
    [contexte]/
      [contexte].module.ts
      [contexte].controller.ts
      [contexte].service.ts
      dto/
      domain/
      infrastructure/
test/
  [contexte].e2e-spec.ts
migrations/
openapi.yaml
```

## 2. Modules
| Module | Responsabilité | Dépend de | Ne dépend pas de |
|---|---|---|---|
| ... | ... | ... | ... |

## 3. Couches
| Couche | Rôle | Exemple |
|---|---|---|
| Contrôleur | HTTP, validation, statut | `[Contexte]Controller` |
| Service applicatif | Cas d'usage, transaction | `[Contexte]Service` |
| Domaine | Règles, invariants | entités, value objects |
| Infrastructure | Base, cache, messages | repository, client |

## 4. Contrat interne
- Entrée :
- Sortie :
- Erreurs :

## 5. Configuration
| Variable | Rôle | Obligatoire | Valeur par défaut |
|---|---|---|---|
| `DATABASE_URL` | Connexion PostgreSQL | oui | — |
| `PORT` | Port HTTP | non | `3000` |

## 6. Ordre de construction
1. Module + route minimale.
2. Validation + format d'erreur.
3. Persistance + migration.
4. Tests e2e.
5. Authentification.
6. Observabilité.
````

### Critère de passage

Le contrôleur ne contient pas de règle métier. Le domaine est testable sans NestJS et sans base. Chaque route a un test e2e.

---

## Étape 8 — Tests unitaires et e2e des API

### But

Prouver que le contrat et les règles tiennent. Un test qui ne teste que des mocks ne prouve pas que la base, les contraintes et les routes fonctionnent ensemble.

### À faire

- **Tests unitaires** sur le domaine : invariants, calculs, transitions d'état.
- **Tests d'intégration** sur les repositories avec une vraie base (Testcontainers ou base de test dédiée).
- **Tests e2e** sur les routes : validation, codes HTTP, corps `problem+json`, auth.
- **Tests de contrat** : vérifier que l'implémentation respecte `openapi.yaml`.
- **Tests de charge** avec k6 ou autocannon.
- **Tests de sécurité** : accès sans token, token expiré, rôle insuffisant, injection.

### Livrable

`test/` + `docs/08-tests.md`

### Modèle vide à copier

```markdown
# Tests — [Nom]

## 1. Stratégie
| Niveau | Ce qu'on teste | Outil | Commande |
|---|---|---|---|
| Unitaire | règles du domaine | Jest ou Vitest | `npm test` |
| Intégration | repository + base | Testcontainers | `npm run test:integration` |
| E2E API | routes, validation, erreurs | supertest | `npm run test:e2e` |
| Contrat | conformité OpenAPI | linter OpenAPI | `npm run lint:api` |
| Charge | débit et latence | k6 | `k6 run k6/[scenario].js` |

## 2. Cas de test
| ID | Given | When | Then | Niveau |
|---|---|---|---|---|
| T1 | ... | ... | ... | unitaire |
| T2 | ... | ... | ... | e2e |

## 3. Tests e2e des API
| Route | Cas | Code attendu | Corps attendu |
|---|---|---|---|
| `POST /[ressources]` | corps valide | 201 | ressource créée |
| `POST /[ressources]` | champ manquant | 400 | problem+json |
| `POST /[ressources]` | doublon | 409 | problem+json |
| `GET /[ressources]/{id}` | id inconnu | 404 | problem+json |
| `GET /[ressources]` | sans token | 401 | problem+json |

## 4. Tests de charge
| Scénario | Durée | RPS visé | p95 max | Taux d'erreur max |
|---|---|---|---|---|
| lecture | 5 min | ... | ... | < 1 % |
| écriture | 5 min | ... | ... | < 1 % |

## 5. Critères de sortie
- ...
```

### Critère de passage

Chaque route a au moins **un test heureux** et **un test d'erreur**. Les tests passent en local et en CI. Les tests e2e utilisent une vraie base.

---

## Étape 9 — Observabilité : logs, métriques, traces

### But

Voir ce qui se passe en production sans deviner. Un système observable répond vite à : « quelle route a échoué, pour quel client, à quelle heure, avec quel identifiant de requête ? »

### Les trois piliers

- **Logs** : événements lisibles, en JSON, avec un identifiant de requête. Jamais de mot de passe, de token ou de donnée personnelle inutile.
- **Métriques** : nombres agrégés dans le temps. Les quatre signaux utiles : latence, trafic, erreurs, saturation.
- **Traces** : chemin d'une requête à travers les services, avec des spans et un `trace_id`.

### À faire

- Un middleware qui ajoute un `request_id`.
- Des logs structurés avec route, statut, durée.
- Des métriques HTTP et base de données.
- OpenTelemetry pour les traces.
- Des alertes simples : taux d'erreur, latence, file qui grossit.
- Un tableau de bord minimal.

### Livrable

`docs/09-observabilite.md`

### Modèle vide à copier

```markdown
# Observabilité — [Nom]

## 1. Logs
| Champ | Exemple | Rôle |
|---|---|---|
| `timestamp` | ... | date et heure |
| `level` | info | gravité |
| `request_id` | ... | corrélation |
| `route` | ... | route appelée |
| `status` | 200 | code HTTP |
| `duration_ms` | 42 | durée |

- Format : JSON.
- Interdit : mot de passe, token, numéro de carte, données personnelles inutiles.
- Niveaux utilisés :

## 2. Métriques
| Métrique | Type | Labels | Seuil d'alerte |
|---|---|---|---|
| `http_requests_total` | compteur | route, status | — |
| `http_request_duration_seconds` | histogramme | route | p95 > ... |
| `db_pool_connections` | jauge | — | > ... |
| `queue_messages_ready` | jauge | file | > ... |

## 3. Traces
- Outil : OpenTelemetry.
- Chaque requête a un `trace_id`.
- Les appels base, cache et broker sont des spans.
- Les erreurs sont marquées dans le span.

## 4. Alertes
| Alerte | Condition | Action |
|---|---|---|
| Erreurs élevées | 5xx > 2 % pendant 5 min | logs + traces |
| Latence élevée | p95 > ... pendant 10 min | ... |
| File qui grossit | messages > ... | ... |

## 5. Tableau de bord
- ...
```

### Critère de passage

Pour chaque incident, on peut répondre : quelle route, quel client, quelle erreur, à quelle heure, avec quel `trace_id`.

---

## Étape 10 — Montée en charge

### But

Faire évoluer le système **après** avoir mesuré. Chaque levier doit résoudre un problème identifié, pas répondre à une mode.

### L'ordre des leviers

1. **Mesurer** : test de charge, profilage, logs lents.
2. **Corriger les requêtes et les index** : N+1, index manquant, requête trop large.
3. **Ajouter un cache** : Redis pour les lectures répétées, avec une stratégie d'invalidation claire.
4. **Passer en asynchrone** : file de messages pour les tâches lentes (email, PDF, webhook).
5. **Ajouter des réplicas** : API sans état, sessions et cache partagés.
6. **Partitionner ou découper** : seulement si les données ou la charge ne tiennent plus.
7. **Extraire un service** : seulement si l'équipe, la charge ou le cycle de déploiement le justifient.

### À faire

- Mesurer avant et après chaque changement.
- Noter le goulot, la preuve, le levier et le gain.
- Prévoir un plan de retour arrière.
- Mettre à jour les ADR quand une décision change.
- Ne pas ajouter de cache sans stratégie d'invalidation.
- Ne pas ajouter de file sans consommateur idempotent.

### Livrable

`docs/10-montee-en-charge.md`

### Modèle vide à copier

```markdown
# Montée en charge — [Nom]

## 1. Mesures de départ
| Scénario | RPS | p50 | p95 | p99 | Erreurs | CPU | Mémoire | Connexions DB |
|---|---|---|---|---|---|---|---|---|
| lecture | ... | ... | ... | ... | ... | ... | ... | ... |
| écriture | ... | ... | ... | ... | ... | ... | ... | ... |

## 2. Goulots d'étranglement
| Goulot | Preuve | Impact | Priorité |
|---|---|---|---|
| ... | ... | ... | ... |

## 3. Leviers appliqués
| Levier | Changement | Gain mesuré | Coût / risque |
|---|---|---|---|
| Index | ... | ... | ... |
| Cache | ... | ... | ... |
| File | ... | ... | ... |
| Réplicas | ... | ... | ... |

## 4. Décision
- On garde :
- On refuse :
- On surveille :

## 5. Plan de retour arrière
- ...
```

### Critère de passage

Chaque optimisation a une **mesure avant/après**. On n'ajoute pas un composant sans savoir quel problème il résout.

---

## Check-list finale

- [ ] Exigences fonctionnelles et non fonctionnelles avec des cibles mesurables.
- [ ] Estimations de charge, stockage et débit avec leurs hypothèses.
- [ ] Contrat OpenAPI 3.1 valide.
- [ ] Format d'erreur RFC 9457.
- [ ] Diagramme ER, contraintes, index et migrations.
- [ ] Diagrammes C4 : contexte, conteneurs, composants.
- [ ] Diagrammes de séquence pour les flux critiques, avec les erreurs.
- [ ] Un ADR par décision structurante.
- [ ] Modules NestJS et couches respectées.
- [ ] Tests unitaires sur le domaine.
- [ ] Tests e2e sur toutes les routes.
- [ ] Logs, métriques et traces branchés.
- [ ] Test de charge et décision de montée en charge.

---

## Les erreurs classiques

- Coder avant d'écrire le contrat d'API.
- Mettre la logique métier dans le contrôleur.
- Ajouter un cache sans mesure et sans invalidation.
- Découper en microservices trop tôt.
- Oublier l'idempotence sur les paiements et les webhooks.
- Utiliser des logs non structurés.
- Tester les routes avec une base mockée.
- Ne pas versionner les migrations.
- Laisser les diagrammes mentir.
- Optimiser sans mesurer avant et après.

---

## Enchaînement conseillé

| Projet | But | Étapes |
|---|---|---|
| **1. API de tâches** | CRUD, validation, erreurs, tests, OpenAPI | 1 à 9 ; étape 10 allégée |
| **2. Réservation** | Modules, auth, concurrence, outbox, cache | 1 à 10 |
| **3. Plateforme** | Broker, sagas, traces distribuées, découpage | 1 à 10, avec plus de rigueur sur 5, 6, 9 et 10 |

Pour chaque projet, recopie les modèles dans `docs/`, remplis-les, puis code. Ne garde pas les crochets `[...]` : remplace-les par tes propres noms.
