# Dossier UML et C4 — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [02 et 03]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis les sections dans l'ordre : cas d'utilisation, classes, séquences,
  états, activité, déploiement, C4.
- Un diagramme = une question = un public. Écris la question sous chaque titre.
- Supprime les crochets `[...]` et les lignes d'aide.
- Aucun nom de ville ni de pays dans les exemples.
- Les choix d'architecture sont marqués « proposé, à valider par le décideur ».

---

## 1. Périmètre et conventions

| Élément | Contenu |
|---|---|
| Domaine modélisé | [ce que les diagrammes couvrent] |
| Hors périmètre | [ce qui n'est pas dessiné] |
| Public principal | [métier / développeurs / ops] |
| Outil de rendu | [Mermaid / PlantUML / autre] |
| Version | [0.1] |
| Date | [AAAA-MM-JJ] |

### Légende

| Symbole | Sens dans ce document |
|---|---|
| [acteur] | [personne ou système externe] |
| [rectangle] | [classe, composant ou conteneur] |
| [flèche] | [association, appel ou dépendance] |

---

## 2. Cas d'utilisation

**Question :** [qui utilise le système et pour quoi faire ?]

### 2.1 Acteurs

| Acteur | Type | Ce qu'il veut faire | Droits |
|---|---|---|---|
| [Acteur] | [humain / système] | [but] | [droits] |
| [Acteur] | [ ] | [ ] | [ ] |

### 2.2 Cas d'utilisation

| ID | Cas d'utilisation | Acteur(s) | Exigence liée | Priorité |
|---|---|---|---|---|
| UC-01 | [verbe + objet] | [acteur] | [F-xx] | [Must] |
| UC-02 | [ ] | [ ] | [ ] | [ ] |
| UC-03 | [ ] | [ ] | [ ] | [ ] |

### 2.3 Diagramme

```mermaid
flowchart LR
    A["[Acteur A]"]
    B["[Acteur B]"]
    subgraph SYS["[Nom du systeme]"]
        U1([" [Cas d'utilisation 1] "])
        U2([" [Cas d'utilisation 2] "])
    end
    A --- U1
    B --- U1
    A --- U2
```

### 2.4 Relations entre cas

| Cas source | Relation | Cas cible | Justification |
|---|---|---|---|
| [UC-xx] | [include / extend] | [UC-yy] | [raison] |

---

## 3. Diagramme de classes

**Question :** [quels objets du métier et quels liens entre eux ?]

### 3.1 Classes

| Classe | Genre | Rôle | Attributs principaux | Opérations |
|---|---|---|---|---|
| [Classe] | [entité / valeur / agrégat] | [rôle] | [attributs] | [opérations] |
| [Classe] | [ ] | [ ] | [ ] | [ ] |

### 3.2 Associations

| Association | Classe 1 | Multiplicité 1 | Classe 2 | Multiplicité 2 | Justification |
|---|---|---|---|---|---|
| [verbe] | [Classe] | [1 / 0..1 / 0..* / 1..*] | [Classe] | [ ] | [règle] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 3.3 Diagramme

```mermaid
classDiagram
    class [ClasseA] {
        +id: Identifiant
        +[attribut]: [Type]
        +[operation]() [Type]
    }
    class [ClasseB] {
        +id: Identifiant
        +[attribut]: [Type]
    }
    class [ValueObject] {
        <<Value Object>>
        +[attribut]: [Type]
    }
    [ClasseA] "1" --> "0..*" [ClasseB] : [verbe]
    [ClasseB] *-- "1" [ValueObject] : [verbe]
```

### 3.4 Invariants

| Invariant | Classes concernées | Règle de gestion | Protection prévue |
|---|---|---|---|
| [invariant] | [classes] | [RG-xx] | [contrainte / code / test] |
| [ ] | [ ] | [ ] | [ ] |

---

## 4. Diagrammes de séquence

**Question :** [dans quel ordre les appels se déroulent-ils ?]

### 4.1 Cas heureux — [nom du scénario]

```mermaid
sequenceDiagram
    autonumber
    actor U as [Acteur]
    participant API as [API]
    participant S as [Service]
    participant D as [Base]
    U->>API: [requete]
    API->>S: [appel]
    S->>D: [requete]
    D-->>S: [resultat]
    S-->>API: [resultat]
    API-->>U: [reponse]
```

| Étape | Responsable | Écriture ? | Transaction ? |
|---|---|---|---|
| [etape] | [composant] | [oui / non] | [oui / non] |

### 4.2 Cas d'erreur — [nom du scénario]

```mermaid
sequenceDiagram
    autonumber
    actor U as [Acteur]
    participant API as [API]
    participant S as [Service]
    participant D as [Base]
    U->>API: [requete]
    API->>S: [appel]
    S->>D: [requete]
    D-->>S: [erreur ou conflit]
    S-->>API: [erreur applicative]
    API-->>U: [code HTTP + problem+json]
```

### 4.3 Autres scénarios critiques

| Scénario | Type | Fichier ou diagramme | Test prévu |
|---|---|---|---|
| [scenario] | [heureux / erreur] | [section] | [test] |

---

## 5. Diagramme d'états

**Question :** [quels statuts et quels passages autorisés ?]

### 5.1 États

| État | Sens | Événement d'entrée | Événement de sortie |
|---|---|---|---|
| [Etat] | [sens] | [événement] | [événement] |
| [Etat] | [ ] | [ ] | [ ] |

### 5.2 Diagramme

```mermaid
stateDiagram-v2
    [*] --> [EtatInitial]
    [EtatInitial] --> [EtatA]: [evenement]
    [EtatA] --> [EtatB]: [evenement]
    [EtatA] --> [EtatC]: [evenement]
    [EtatB] --> [*]
    [EtatC] --> [*]
```

### 5.3 Transitions interdites

| État source | État cible | Pourquoi c'est interdit | Test prévu |
|---|---|---|---|
| [Etat] | [Etat] | [raison] | [test] |

---

## 6. Diagramme d'activité

**Question :** [quelles étapes et quelles décisions dans un traitement ?]

```mermaid
flowchart TD
    A([" [Debut] "]) --> B{" [Decision 1] ?"}
    B -- oui --> C[" [Action 1] "]
    B -- non --> D[" [Action 2] "]
    C --> E{" [Decision 2] ?"}
    D --> E
    E -- oui --> F[" [Action 3] "]
    E -- non --> G[" [Refus] "]
    F --> H([" [Fin] "])
    G --> H
```

| Décision | Condition vraie | Condition fausse | Règle liée |
|---|---|---|---|
| [decision] | [sortie] | [sortie] | [RG-xx] |

---

## 7. Diagramme de déploiement

**Question :** [sur quelles machines, avec quels protocoles ?]

### 7.1 Nœuds et artefacts

| Nœud | Type | Artefact | Rôle | Zone réseau |
|---|---|---|---|---|
| [noeud] | [physique / virtuel / conteneur] | [artefact] | [rôle] | [public / privé / données] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

### 7.2 Diagramme

```mermaid
flowchart LR
    subgraph CLIENT["[Zone client]"]
        B["[Client]"]
    end
    subgraph SERVEUR["[Zone serveur]"]
        P["[Proxy]"]
        A["[Application]"]
    end
    subgraph DONNEES["[Zone donnees]"]
        DB[(" [Base] ")]
    end
    B -->|"[HTTPS]"| P
    P -->|"[HTTP interne]"| A
    A -->|"[SQL/TLS]"| DB
```

### 7.3 Points de défaillance

| Panne simulée | Effet attendu | Protection |
|---|---|---|
| [panne] | [effet] | [timeout / retry / cache / file] |

---

## 8. Modèle C4

### 8.1 Niveau 1 — contexte

**Question :** [qui utilise le système, quels systèmes externes ?]

```mermaid
C4Context
    title Contexte — [Nom du systeme]
    Person(acteur, "[Acteur]", "[role]")
    System(sys, "[Nom du systeme]", "[role]")
    System_Ext(ext, "[Systeme externe]", "[role]")
    Rel(acteur, sys, "Utilise", "[protocole]")
    Rel(sys, ext, "Appelle", "[protocole]")
```

### 8.2 Niveau 2 — conteneurs

**Question :** [quelles briques déployables ?]

```mermaid
C4Container
    title Conteneurs — [Nom du systeme]
    Person(acteur, "[Acteur]", "[role]")
    Container(api, "[API]", "[technologie]", "[role]")
    ContainerDb(db, "[Base]", "[technologie]", "[role]")
    Rel(acteur, api, "Appelle", "[protocole]")
    Rel(api, db, "Lit et ecrit", "[protocole]")
```

### 8.3 Niveau 3 — composants

**Question :** [comment le conteneur principal est-il découpé ?]

```mermaid
C4Component
    title Composants — [Conteneur]
    Container_Boundary(api, "[Conteneur]") {
        Component(ctrl, "[Controleur]", "[technologie]", "[role]")
        Component(svc, "[Service]", "[technologie]", "[role]")
        Component(dom, "[Domaine]", "[technologie]", "[role]")
        Component(repo, "[Repository]", "[technologie]", "[role]")
    }
    Rel(ctrl, svc, "Appelle")
    Rel(svc, dom, "Utilise")
    Rel(svc, repo, "Utilise")
```

### 8.4 Niveau 4 — code (facultatif)

| Question | Diagramme | Pourquoi il est utile (ou non) |
|---|---|---|
| [question] | [oui / non] | [raison] |

---

## 9. Traçabilité

| Diagramme | Exigence ou règle | Test prévu | Statut |
|---|---|---|---|
| [diagramme] | [F-xx / RG-xx] | [test] | [à faire / fait] |
| [diagramme] | [ ] | [ ] | [ ] |

### Ce que chaque diagramme m'a appris

| Diagramme | Phrase à retenir |
|---|---|
| [diagramme] | [une phrase] |

---

## 10. Décisions et questions ouvertes

| ID | Décision ou question | Alternatives | Statut |
|---|---|---|---|
| D-01 | [décision] | [alternatives] | proposé, à valider par le décideur |
| Q-01 | [question] | [ ] | ouverte |

---

## 11. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 12. Checklist de sortie

- [ ] Chaque diagramme répond à une question écrite en une phrase.
- [ ] Chaque acteur a au moins un cas d'utilisation.
- [ ] Chaque association de classes a un nom et deux multiplicités.
- [ ] Les objets valeur sont marqués.
- [ ] Chaque flux critique a un cas heureux et un cas d'erreur.
- [ ] Chaque décision d'activité a toutes ses sorties.
- [ ] Chaque transition d'état est déclenchée par un événement nommé.
- [ ] Le déploiement nomme les nœuds, les artefacts et les protocoles.
- [ ] Les niveaux C4 ne sont pas mélangés.
- [ ] Chaque diagramme est tracé vers une exigence ou un test.
- [ ] Les diagrammes sont versionnés avec le projet.
- [ ] Les choix d'architecture sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
