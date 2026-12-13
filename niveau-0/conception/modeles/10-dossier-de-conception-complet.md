# Dossier de conception complet — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [01 à 09]
>
> Ce document est une proposition, à valider par le décideur.
>
> Ce modèle regroupe tous les livrables de la phase « concevoir avant de coder ».
> Il se remplit dans l'ordre. Si une section ne s'applique pas, écris pourquoi
> au lieu de la supprimer.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : projet, étude, exigences, données, diagrammes, DDD,
  base, sécurité, architecture, organisation, observabilité, montée en charge.
- Supprime les crochets `[...]` : ils ne doivent pas rester dans un dossier fini.
- Garde les identifiants stables : `F-xx`, `RG-xx`, `NF-xx`, `T-xx`, `C-xx`,
  `US-xx`, `AC-xx`, `E-xx`, `R-xx`, `H-xx`, `Q-xx`, `ADR-xxxx`.
- Distingue toujours trois statuts : **mesuré**, **hypothèse**, **à décider**.
- N'invente aucun chiffre. Écris `[à mesurer]` ou `[à définir]`.
- Aucun nom de ville ni de pays dans les exemples.
- Ne présente jamais une décision comme prise : écris « proposé, à valider par
  toi ».
- Aucun secret : ni mot de passe, ni jeton, ni clé.

---

## 1. Fiche projet

| Élément | Contenu |
|---|---|
| Nom | [nom] |
| Palier | [0 / 1 / 2 / 3] |
| But | [résultat attendu en une phrase] |
| Durée prévue | [fourchette] |
| Périmètre inclus | [ce que le système fait] |
| Hors périmètre | [ce que le système ne fait pas] |
| Critères de réussite | [observables] |
| Étapes à approfondir | [1 à 10] |
| Risques connus | [liste courte] |

---

## 2. Étude préalable

### 2.1 Cadrage

| Élément | Contenu |
|---|---|
| Commanditaire | [qui porte le projet] |
| Problème | [sans nommer la technologie] |
| Résultat attendu | [ ] |
| Critère de succès | [ ] |
| Contraintes | [temps, budget, droit, hébergement] |

### 2.2 Acteurs et cas d'usage

| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| [acteur] | [ ] | [ ] | [ ] |
| [acteur] | [ ] | [ ] | [ ] |
| [acteur] | [ ] | [ ] | [ ] |

### 2.3 Existant

- Situation actuelle : [ ]
- Irritant principal : [ ]
- Preuve ou exemple anonymisé : [ ]

### 2.4 Alternatives

| Option | Force | Faiblesse | Verdict |
|---|---|---|---|
| Ne rien faire | [ ] | [ ] | [ ] |
| [option] | [ ] | [ ] | [ ] |
| Construire | [ ] | [ ] | [ ] |

### 2.5 Faisabilité

| Famille | Réponse | Preuve ou hypothèse |
|---|---|---|
| Technique | [ ] | [ ] |
| Économique | [ ] | [ ] |
| Légale | [ ] | [ ] |
| Opérationnelle | [ ] | [ ] |
| Planning | [ ] | [ ] |

### 2.6 Risques

| ID | Risque | Cause | Effet | Probabilité | Impact | Traitement |
|---|---|---|---|---|---|---|
| R-01 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| R-02 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| R-03 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 2.7 Recommandation

[POC, GO conditionnel, ou abandon. Écrire les conditions et ce qui ferait
changer d'avis. **Proposé, à valider par le décideur.**]

---

## 3. Cahier des charges

### 3.1 Contexte et périmètre

| Élément | Contenu |
|---|---|
| Problème | [ ] |
| Objectif | [ ] |
| Utilisateurs | [ ] |
| Périmètre inclus | [ ] |
| Hors périmètre | [ ] |
| Contraintes majeures | [ ] |

### 3.2 Acteurs et droits

| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] |

### 3.3 Exigences fonctionnelles

| ID | Exigence | Acteur | Règle | Priorité | Critère |
|---|---|---|---|---|---|
| F-01 | [ ] | [ ] | [ ] | [ ] | [AC-xx] |
| F-02 | [ ] | [ ] | [ ] | [ ] | [AC-xx] |
| F-03 | [ ] | [ ] | [ ] | [ ] | [AC-xx] |

### 3.4 Règles de gestion

| ID | Règle | Justification | Protection prévue | Test prévu |
|---|---|---|---|---|
| RG-01 | [ ] | [ ] | [contrainte / code / trigger] | [ ] |
| RG-02 | [ ] | [ ] | [ ] | [ ] |
| RG-03 | [ ] | [ ] | [ ] | [ ] |

### 3.5 Exigences non fonctionnelles

| ID | Exigence | Cible | Mesure | Priorité |
|---|---|---|---|---|
| NF-01 | [ ] | [à définir / à mesurer] | [ ] | [ ] |
| NF-02 | [ ] | [ ] | [ ] | [ ] |
| NF-03 | [ ] | [ ] | [ ] | [ ] |

### 3.6 Exigences techniques et contraintes

| ID | Élément | Critère de vérification |
|---|---|---|
| T-01 | [ ] | [ ] |
| T-02 | [ ] | [ ] |
| 01 | [contrainte] | [conséquence] |
| 02 | [contrainte] | [conséquence] |

### 3.7 User stories

| ID | Story | Acteur | Priorité |
|---|---|---|---|
| US-01 | En tant que [acteur], je veux [action], afin de [valeur]. | [ ] | [ ] |
| US-02 | [ ] | [ ] | [ ] |
| US-03 | [ ] | [ ] | [ ] |

### 3.8 Critères d'acceptation

```gherkin
Feature: [fonctionnalité]
  Scenario: [cas heureux]
    Given [contexte]
    When [action]
    Then [résultat observable]

  Scenario: [cas d'erreur]
    Given [contexte]
    When [action invalide]
    Then [refus attendu]
```

| ID | Story | Scénario | Résultat attendu | Niveau |
|---|---|---|---|---|
| AC-01 | [ ] | [ ] | [ ] | [ ] |
| AC-02 | [ ] | [ ] | [ ] | [ ] |

### 3.9 Priorisation MoSCoW

| Niveau | Éléments |
|---|---|
| Must | [ ] |
| Should | [ ] |
| Could | [ ] |
| Won't cette fois | [ ] |

### 3.10 Hypothèses et questions ouvertes

| ID | Hypothèse | Impact si fausse |
|---|---|---|
| H-01 | [ ] | [ ] |
| H-02 | [ ] | [ ] |

| ID | Question | À qui | Échéance |
|---|---|---|---|
| Q-01 | [ ] | [ ] | [ ] |
| Q-02 | [ ] | [ ] | [ ] |

---

## 4. Merise

### 4.1 Dictionnaire de données

| Donnée | Sens | Type | Longueur | Obligatoire | Contrainte | Exemple |
|---|---|---|---|---|---|---|
| `[table.champ]` | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| `[table.champ]` | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 4.2 MCD

```mermaid
erDiagram
    ENTITE_A ||--o{ ENTITE_B : "relation"
    ENTITE_B ||--o{ ENTITE_C : "relation"

    ENTITE_A {
        bigint id PK
        text nom
    }
    ENTITE_B {
        bigint id PK
        bigint entite_a_id FK
        text valeur
    }
```

### 4.3 MLD

```mermaid
erDiagram
    ENTITE_A ||--o{ ENTITE_B : "possede"

    ENTITE_A {
        bigint id PK
        text nom UK
    }
    ENTITE_B {
        bigint id PK
        bigint entite_a_id FK
        text valeur
    }
```

### 4.4 Normalisation

- 1NF : [ ]
- 2NF : [ ]
- 3NF : [ ]

### 4.5 MPD (PostgreSQL)

```sql
CREATE TABLE [nom] (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    [champ] TEXT NOT NULL,
    cree_le TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

### 4.6 Ce que la base protège

| Règle | Protection |
|---|---|
| [RG-xx] | [contrainte] |
| [RG-xx] | [contrôle applicatif + test] |

### 4.7 Index

| Table | Colonnes | Type | Requête visée |
|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] |

---

## 5. UML et C4

### 5.1 Cas d'utilisation

```mermaid
flowchart LR
    A["Acteur"] --> UC1["Cas d'usage 1"]
    A --> UC2["Cas d'usage 2"]
```

### 5.2 Diagramme de classes

```mermaid
classDiagram
    class EntiteA {
      +id
      +nom
    }
    class EntiteB {
      +id
      +valeur
    }
    EntiteA "1" --> "0..*" EntiteB : possède
```

### 5.3 Séquence — cas heureux

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant API as API
    participant DB as Base
    C->>API: [requête]
    API->>DB: [opération]
    DB-->>API: [résultat]
    API-->>C: [réponse]
```

### 5.4 Séquence — cas d'erreur

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant API as API
    participant DB as Base
    C->>API: [requête]
    API->>DB: [opération]
    DB-->>API: [erreur]
    API-->>C: [code + problem+json]
```

### 5.5 États

```mermaid
stateDiagram-v2
    [*] --> Etat1
    Etat1 --> Etat2: [transition]
    Etat2 --> [*]
```

### 5.6 Activité

```mermaid
flowchart TD
    A["Début"] --> B{"Décision"}
    B -->|oui| C["Action"]
    B -->|non| D["Erreur"]
```

### 5.7 C4 — contexte

```mermaid
C4Context
    title Contexte — [projet]
    Person(acteur, "[Acteur]", "[rôle]")
    System(app, "[Système]", "[but]")
    System_Ext(ext, "[Externe]", "[service]")
    Rel(acteur, app, "Utilise", "HTTPS")
    Rel(app, ext, "Appelle", "[protocole]")
```

### 5.8 C4 — conteneurs

```mermaid
C4Container
    title Conteneurs — [projet]
    Person(acteur, "[Acteur]", "[rôle]")
    Container(api, "API", "[techno]", "[rôle]")
    ContainerDb(db, "Base", "[techno]", "[rôle]")
    Rel(acteur, api, "Appelle", "HTTPS")
    Rel(api, db, "Lit et écrit", "SQL")
```

### 5.9 C4 — composants

```mermaid
C4Component
    title Composants — [conteneur]
    Container_Boundary(api, "[conteneur]") {
        Component(ctrl, "Contrôleur", "[techno]", "[rôle]")
        Component(svc, "Service", "[techno]", "[rôle]")
        Component(repo, "Repository", "[techno]", "[rôle]")
    }
    Rel(ctrl, svc, "Appelle")
    Rel(svc, repo, "Utilise")
```

### 5.10 Déploiement

```mermaid
flowchart LR
    U["Clients"] -->|"HTTPS"| P["Reverse proxy"]
    P --> API["API"]
    API --> DB[("Base")]
```

---

## 6. DDD et event storming

### 6.1 Langage ubiquitaire

| Terme | Définition | Contexte |
|---|---|---|
| [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

### 6.2 Sous-domaines

| Sous-domaine | Type (cœur / soutien / générique) | Pourquoi |
|---|---|---|
| [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

### 6.3 Agrégats et invariants

| Agrégat | Invariants | Protection |
|---|---|---|
| [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

### 6.4 Commandes et événements

| Commande | Acteur | Agrégat | Événement |
|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] |

### 6.5 Context map

```mermaid
flowchart LR
    A["Contexte A"] -->|"relation"| B["Contexte B"]
    B -->|"événement"| C["Contexte C"]
```

---

## 7. Choix de la base

### 7.1 Profils d'accès

| Donnée | Lecture | Écriture | Transaction | Volume | Rétention |
|---|---|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 7.2 Décision proposée

| Donnée | Famille | Justification | Statut |
|---|---|---|---|
| [ ] | [ ] | [ ] | proposé, à valider par le décideur |
| [ ] | [ ] | [ ] | proposé, à valider par le décideur |

### 7.3 Ce qu'on refuse

| Option refusée | Raison | Quand la réévaluer |
|---|---|---|
| [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

### 7.4 Exploitation

| Sujet | Question | Réponse |
|---|---|---|
| Sauvegarde | [ ] | [ ] |
| Restauration | [ ] | [ ] |
| Supervision | [ ] | [ ] |
| Migration | [ ] | [ ] |
| Chiffrement | [ ] | [ ] |

---

## 8. Sécurité dès la conception

### 8.1 Actifs

- [ ] [actif]
- [ ] [actif]

### 8.2 Frontières de confiance

1. [ ] → [ ]
2. [ ] → [ ]
3. [ ] → [ ]

### 8.3 Menaces STRIDE

| Élément | Usurpation | Altération | Répudiation | Divulgation | Déni | Élévation |
|---|---|---|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 8.4 Réponses proposées

- [ ] authentification : [ ]
- [ ] session : [ ]
- [ ] autorisation : [ ]
- [ ] validation des entrées : [ ]
- [ ] fichiers : [ ]
- [ ] journal d'audit : [ ]
- [ ] erreurs : [ ]
- [ ] secrets : [ ]

### 8.5 Correspondance OWASP

| Risque | Réponse dans le projet |
|---|---|
| A01 | [ ] |
| A02 | [ ] |
| A03 | [ ] |
| A05 | [ ] |
| A07 | [ ] |

### 8.6 Données personnelles

| Donnée | Finalité | Base | Conservation | Accès |
|---|---|---|---|---|
| [ ] | [ ] | [ ] | [à décider] | [ ] |
| [ ] | [ ] | [ ] | [à décider] | [ ] |

---

## 9. Architecture et hébergement

### 9.1 Caractéristiques qualité

| Caractéristique | Pourquoi | Cible |
|---|---|---|
| [ ] | [ ] | [à mesurer / à définir] |
| [ ] | [ ] | [ ] |

### 9.2 Style proposé

[Monolithe modulaire, services, autre. Justifier. **Proposé, à valider par
toi.**]

```mermaid
flowchart LR
    U["Clients"] -->|"HTTPS"| RP["Reverse proxy"]
    RP --> API["API"]
    API --> DB[("Base")]
    API --> OBJ[("Stockage objet")]
```

### 9.3 Ce qu'on refuse

| Option refusée | Raison | Quand la réévaluer |
|---|---|---|
| [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] |

### 9.4 Coûts

| Poste | Unité | Prix unitaire | Quantité | Total mensuel |
|---|---|---|---|---|
| [ ] | [ ] | [à remplir] | [ ] | [à calculer] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

### 9.5 ADR

```markdown
# ADR-0001 — [Titre]

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]

## Contexte
[ ]

## Décision
[ ]

## Alternatives considérées
1. [ ] — [pourquoi refusée]
2. [ ] — [pourquoi refusée]

## Conséquences
- **Positives** : [ ]
- **Négatives** : [ ]
- **Actions** : [ ]
```

---

## 10. Organisation et tests

### 10.1 Épopées et stories

| ID | Épopée | Valeur |
|---|---|---|
| E-01 | [ ] | [ ] |
| E-02 | [ ] | [ ] |

| ID | Story | Estimation (fourchette) | Tranche verticale ? |
|---|---|---|---|
| S-01 | [ ] | [ ] | [oui/non] |
| S-02 | [ ] | [ ] | [ ] |

### 10.2 Stratégie de tests

| Niveau | Ce qu'on teste | Outil | Commande |
|---|---|---|---|
| Unitaire | [ ] | [ ] | `npm test` |
| Intégration | [ ] | [ ] | [ ] |
| Contrat | [ ] | [ ] | `npm run lint:api` |
| E2E | [ ] | [ ] | `npm run test:e2e` |
| Sécurité | [ ] | [ ] | [ ] |
| Charge | [ ] | k6 | `k6 run ...` |

### 10.3 Cas négatifs

| ID | Cas | Attendu |
|---|---|---|
| N-01 | [ ] | [401 / 403 / 400 / 404 / 409] |
| N-02 | [ ] | [ ] |

### 10.4 Definition of Done

- [ ] Code relu, style respecté, aucun secret.
- [ ] Tests unitaires, intégration et e2e verts.
- [ ] Cas d'erreur couvert.
- [ ] Contrat OpenAPI à jour.
- [ ] Migration versionnée et réversible.
- [ ] Autorisation testée en négatif.
- [ ] Logs sans donnée sensible.
- [ ] Story démontrée.

---

## 11. Contrat d'API (OpenAPI 3.1)

```yaml
openapi: 3.1.0
info:
  title: "[Nom de l'API]"
  version: "0.1.0"
paths:
  /[ressources]:
    get:
      summary: "[Lister]"
      responses:
        "200":
          description: "Liste"
        "400":
          $ref: "#/components/responses/Problem"
    post:
      summary: "[Créer]"
      responses:
        "201":
          description: "Créé"
        "400":
          $ref: "#/components/responses/Problem"
        "409":
          $ref: "#/components/responses/Problem"
components:
  schemas:
    Problem:
      type: object
      required: ["type", "title", "status"]
      properties:
        type: { type: "string", format: "uri-reference" }
        title: { type: "string" }
        status: { type: "integer" }
        detail: { type: "string" }
        instance: { type: "string", format: "uri-reference" }
  responses:
    Problem:
      description: "Erreur RFC 9457"
      content:
        application/problem+json:
          schema:
            $ref: "#/components/schemas/Problem"
```

---

## 12. Observabilité

### 12.1 Logs

| Champ | Exemple | Rôle |
|---|---|---|
| timestamp | [ ] | date et heure |
| level | [ ] | gravité |
| request_id | [ ] | corrélation |
| route | [ ] | route |
| status | [ ] | code HTTP |
| duration_ms | [ ] | durée |

### 12.2 Métriques

| Métrique | Type | Labels | Alerte |
|---|---|---|---|
| [ ] | [ ] | [ ] | [à définir] |
| [ ] | [ ] | [ ] | [ ] |

### 12.3 Traces

- Outil : [OpenTelemetry]
- Un `trace_id` par requête : [oui/non]
- Données personnelles interdites dans les spans : [oui]

### 12.4 Alertes

| Alerte | Condition | Action |
|---|---|---|
| [ ] | [à définir] | [ ] |
| [ ] | [ ] | [ ] |

---

## 13. Montée en charge

### 13.1 Mesures de départ

| Scénario | RPS | p50 | p95 | p99 | Erreurs | CPU | Mémoire | Connexions DB |
|---|---|---|---|---|---|---|---|---|
| [ ] | [à mesurer] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 13.2 Goulots

| Goulot | Preuve | Impact | Priorité |
|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] |

### 13.3 Leviers

| Levier | Changement | Gain mesuré | Coût / risque |
|---|---|---|---|
| [ ] | [ ] | [ ] | [ ] |

### 13.4 Décision

- On garde : [ ]
- On refuse : [ ]
- On surveille : [ ]
- Plan de retour arrière : [ ]

---

## 14. Matrice de traçabilité

| Besoin | Exigence | Règle | Story | Critère | Test | Décision |
|---|---|---|---|---|---|---|
| [ ] | [F-xx] | [RG-xx] | [US-xx] | [AC-xx] | [test] | [ADR-xxxx] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

**Vérifie les trous** : besoin sans exigence, exigence sans test, test sans
besoin, règle sans protection.

---

## 15. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [ ] | [URL] | [section] |
| [ ] | [URL] | [section] |

Rappel : sources officielles ou reconnues, avec un lien vérifié. Voir
`SOURCES.md`.

---

## 16. Checklist de sortie

- [ ] La fiche projet tient en une page.
- [ ] Chaque acteur a des droits et des interdits.
- [ ] Chaque exigence a un identifiant, une priorité et un critère.
- [ ] Chaque règle a une protection ou un test.
- [ ] Chaque cible non mesurée est marquée « à définir ».
- [ ] Le dictionnaire, le MCD, le MLD et le MPD sont cohérents.
- [ ] Chaque relation ER a une clé étrangère réelle.
- [ ] Chaque diagramme répond à une question.
- [ ] Chaque flux critique a un cas d'erreur.
- [ ] Les sous-domaines, agrégats et événements sont nommés.
- [ ] Le choix de base est justifié par les profils d'accès.
- [ ] Le modèle de menaces couvre les actifs et les frontières.
- [ ] Les données personnelles ont une finalité et une durée (ou « à décider »).
- [ ] Chaque décision structurante a un ADR.
- [ ] Le backlog contient des tranches verticales.
- [ ] La stratégie de tests couvre les cas négatifs.
- [ ] La Definition of Done est courte et vérifiable.
- [ ] Chaque route a un cas heureux et un cas d'erreur.
- [ ] Les erreurs utilisent `application/problem+json`.
- [ ] Logs, métriques et traces sont prévus.
- [ ] La montée en charge commence par une mesure.
- [ ] La matrice de traçabilité ne contient pas de trou non justifié.
- [ ] Aucune décision n'est présentée comme déjà prise.
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Aucun secret n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.
