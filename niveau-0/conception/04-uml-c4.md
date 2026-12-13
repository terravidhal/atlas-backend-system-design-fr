# 04 — UML et C4 : dessiner le système avant de le coder

<!-- parcours-nav:start -->
> **Tu es ici : étape 9 sur 47 du parcours.** Bloc : Conception, fiche 04.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 02 et 03 · **Livrable** : un dossier de
> diagrammes rempli, copié depuis `modeles/04-uml-c4.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] choisir **le bon diagramme** pour la question que tu te poses ;
- [ ] dessiner des **cas d'utilisation** avec des acteurs et un périmètre clair ;
- [ ] dessiner un **diagramme de classes** avec des multiplicités justifiées ;
- [ ] dessiner une **séquence** pour un cas heureux **et** un cas d'erreur ;
- [ ] dessiner une **activité** pour un enchaînement de décisions ;
- [ ] dessiner un **diagramme d'états** pour un objet qui change de statut ;
- [ ] dessiner un **déploiement** avec des nœuds, des conteneurs et des protocoles ;
- [ ] expliquer l'architecture avec les **quatre niveaux du modèle C4** ;
- [ ] reconnaître un diagramme faux ou inutile et le corriger.

**Pourquoi ce module existe.** 03 a modélisé les **données**. 04 modélise le
**comportement** et l'**architecture** : qui fait quoi, dans quel ordre, avec
quels objets, sur quelles machines. Un diagramme bien fait remplace une longue
réunion. Un diagramme mal fait propage une erreur dans tout le projet.

**Ce que l'on ne fait pas encore.** On n'écrit pas de code. On ne choisit pas
encore la base définitive (06) ni la sécurité complète (07). On dessine pour
comprendre et pour discuter, pas pour impressionner.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **UML** | *Unified Modeling Language* : un langage normalisé de diagrammes pour décrire un logiciel. Il définit des symboles et leur sens. |
| **Diagramme** | Un dessin qui répond à **une** question précise. S'il répond à tout, il ne répond à rien. |
| **Acteur** | Une personne ou un système externe qui interagit avec le système étudié. |
| **Cas d'utilisation** | Une action utile vue de l'extérieur : « demander un emprunt », « modérer un membre ». |
| **Périmètre du système** | La frontière entre ce que l'on construit et ce qui existe déjà dehors. |
| **Classe** | Un type d'objet du domaine, avec des attributs et des opérations. |
| **Objet** | Une instance concrète d'une classe. |
| **Association** | Un lien durable entre deux classes. |
| **Multiplicité** | Combien d'objets peuvent participer au lien : `1`, `0..1`, `0..*`, `1..*`. |
| **Héritage** | Une classe fille reprend et spécialise une classe mère. |
| **Composition / agrégation** | Deux formes de « tout contient une partie », avec une durée de vie plus ou moins liée. |
| **Séquence** | L'ordre des messages échangés entre objets ou composants dans le temps. |
| **Message** | Un appel, une réponse, ou un événement envoyé d'un participant à un autre. |
| **Activité** | Un enchaînement d'actions avec des décisions et parfois des branches parallèles. |
| **État** | Une situation stable d'un objet : `en_cours`, `termine`, `annule`. |
| **Transition** | Le passage d'un état à un autre, déclenché par un événement. |
| **Déploiement** | La répartition des logiciels sur des machines ou des nœuds, avec les protocoles réseau. |
| **Nœud** | Une machine physique ou virtuelle, un conteneur d'exécution. |
| **Artefact** | Un fichier déployé sur un nœud : un binaire, un conteneur, un script. |
| **C4** | Un modèle de diagrammes d'architecture en quatre niveaux : contexte, conteneurs, composants, code. |
| **Système externe** | Un service que l'on n'écrit pas mais que l'on appelle. |
| **Vue** | Un point de vue sur le système, adapté à un public. |
| **Stéréotype** | Une étiquette UML qui précise le rôle d'un élément, par exemple `«Value Object»`. |

---

## 3. Quelle question, quel diagramme ?

On ne dessine pas « un UML ». On choisit un diagramme parce qu'on a une
question. Voici la carte.

```mermaid
flowchart TD
    Q1{"Qui utilise le système<br/>et pour quoi faire ?"} --> UC["Cas d'utilisation"]
    Q2{"Quels objets du métier<br/>et quels liens entre eux ?"} --> CL["Classes"]
    Q3{"Dans quel ordre les appels<br/>se déroulent-ils ?"} --> SQ["Séquence"]
    Q4{"Quelles décisions et quelles<br/>étapes dans un traitement ?"} --> AC["Activité"]
    Q5{"Quels statuts et quels<br/>passages autorisés ?"} --> ST["États"]
    Q6{"Sur quelles machines, avec<br/>quels protocoles ?"} --> DP["Déploiement"]
    Q7{"Quelle est l'architecture<br/>globale, à quel niveau ?"} --> C4["C4 : contexte,<br/>conteneurs, composants"]
```

| Diagramme | Question à laquelle il répond | Public |
|---|---|---|
| Cas d'utilisation | qui veut faire quoi ? | métier, chef de projet |
| Classes | quels objets, quels attributs, quels liens ? | développeurs |
| Séquence | qui appelle qui, dans quel ordre, avec quelles erreurs ? | développeurs, architectes |
| Activité | quelles étapes et quelles décisions ? | métier et développeurs |
| États | quels statuts et quelles transitions ? | métier et développeurs |
| Déploiement | quelles machines, quels conteneurs, quels protocoles ? | ops, architectes |
| C4 contexte | qui utilise le système, quels systèmes externes ? | tout le monde |
| C4 conteneurs | quelles briques déployables ? | architectes, ops |
| C4 composants | comment un conteneur est découpé ? | développeurs |

**Règle.** Un diagramme = une question = un public. Si tu ne peux pas dire en
une phrase à quelle question il répond, ne le dessine pas.

---

## 4. Les cas d'utilisation

### But

Montrer **qui** utilise le système et **quelles actions utiles** il peut
demander. On reste à l'extérieur : pas de classes, pas de base, pas de code.

### Les éléments

- **Acteur** : une personne (prêteur, emprunteur, modérateur) ou un système.
- **Cas d'utilisation** : une action utile, à l'infinitif.
- **Périmètre** : un cadre qui contient les cas d'utilisation du système.
- **Relations** : `«include»` (obligatoire), `«extend»` (optionnel).

### Exemple pour le fil rouge

```mermaid
flowchart LR
    P["Prêteur"]
    E["Emprunteur"]
    M["Modérateur"]

    subgraph SYS["Application de prêt de matériel"]
        UC1(["Demander un emprunt"])
        UC2(["Accepter ou refuser une demande"])
        UC3(["Déclarer un retour"])
        UC4(["Consulter le catalogue"])
        UC5(["Modérer un membre"])
    end

    P --- UC2
    P --- UC3
    P --- UC4
    P --- UC5
    E --- UC1
    E --- UC4
    M --- UC5
```

**Note sur le rendu.** Mermaid dessine des boîtes et des liens, pas les
bonhommes de la notation UML. Le contenu est le même : des acteurs à
l'extérieur, des cas d'utilisation à l'intérieur du périmètre. Pour la notation
officielle, on peut utiliser PlantUML (voir la section outils).

### À faire et à éviter

- Un acteur **humain** et un acteur **système** ne se dessinent pas pareil.
- Un cas d'utilisation commence par un **verbe** : « Demander un emprunt ».
- Ne mets pas « se connecter » partout : c'est souvent un prérequis, pas un but.
- Un cas d'utilisation ne décrit pas **comment** on l'implémente.
- Chaque cas d'utilisation doit renvoyer à une exigence du cahier des charges.

### Vérifier

- [ ] Chaque acteur a au moins un cas d'utilisation.
- [ ] Chaque cas d'utilisation a au moins un acteur.
- [ ] Le périmètre est clair : ce qui est dedans, ce qui est dehors.
- [ ] Chaque cas d'utilisation est tracé vers une exigence (`F1`, `F2`…).

---

## 5. Le diagramme de classes

### But

Décrire les objets du métier, leurs données, leurs opérations et leurs liens.
C'est le pont entre le MCD de 03 et le code.

### Les éléments

- **Classe** : nom, attributs, opérations.
- **Visibilité** : `+` public, `-` privé, `#` protégé.
- **Association** : un lien, avec un nom et des multiplicités.
- **Héritage** : `Enfant <|-- Parent`.
- **Composition** : `Tout *-- Partie` (la partie meurt avec le tout).
- **Agrégation** : `Tout o-- Partie` (la partie peut vivre ailleurs).
- **Dépendance** : `A ..> B` (A utilise B sans le posséder).

### Exemple pour le fil rouge

```mermaid
classDiagram
    class Membre {
        +id: Identifiant
        +nom: Texte
        +email: Email
        +statut: StatutMembre
        +peutEmprunter() bool
    }

    class Materiel {
        +id: Identifiant
        +nom: Texte
        +etat: EtatMateriel
        +disponible() bool
    }

    class Emprunt {
        +id: Identifiant
        +debutLe: Date
        +retourPrevuLe: Date
        +retourneLe: Date
        +statut: StatutEmprunt
        +estEnCours() bool
    }

    class Periode {
        <<Value Object>>
        +debut: Date
        +fin: Date
        +contient(date: Date) bool
    }

    Membre "1" --> "0..*" Materiel : possede
    Membre "1" --> "0..*" Emprunt : emprunte
    Materiel "1" --> "0..*" Emprunt : concerne
    Emprunt *-- "1" Periode : duree
```

### Multiplicités : les pièges

| Écriture | Sens |
|---|---|
| `1` | exactement un |
| `0..1` | zéro ou un |
| `0..*` | zéro ou plusieurs |
| `1..*` | un ou plusieurs |

Une multiplicité se lit **des deux côtés**. « Un membre possède zéro ou
plusieurs matériels » et « un matériel a exactement un propriétaire » ne
s'écrivent pas de la même façon.

### Classe, valeur ou agrégat ?

- Une **entité** a une identité qui compte : `Membre`, `Materiel`, `Emprunt`.
- Un **objet valeur** n'a pas d'identité propre : `Periode`, `Email`, `Adresse`.
  Deux périodes identiques sont interchangeables.
- Un **agrégat** est un groupe d'objets modifiés ensemble, avec une racine.
  05 approfondit cette notion ; ici, retiens qu'un `Emprunt` et sa `Periode`
  forment un tout cohérent.

### Vérifier

- [ ] Chaque classe a un rôle clair en une phrase.
- [ ] Chaque association a un nom et deux multiplicités.
- [ ] Chaque multiplicité est justifiée par une règle métier.
- [ ] Les objets valeur sont marqués `«Value Object»`.
- [ ] Aucune classe n'est ajoutée « pour faire joli ».

---

## 6. Le diagramme de séquence

### But

Montrer **l'ordre** des messages pour un scénario précis : qui appelle qui,
quand, et que se passe-t-il en cas d'erreur.

### Les éléments

- **Participant** : un acteur, un service, une base, un système externe.
- **Ligne de vie** : la durée de vie du participant.
- **Message synchrone** : `->>` (on attend la réponse).
- **Réponse** : `-->>`.
- **Bloc `alt`** : plusieurs cas possibles.
- **Bloc `opt`** : un cas optionnel.
- **Note** : une précision utile.

### Cas heureux — demander un emprunt

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant D as Base PostgreSQL

    E->>API: POST /emprunts
    API->>API: Valider la requête (DTO)
    API->>S: demanderEmprunt(materielId, periode)
    S->>D: SELECT materiel + emprunts en cours
    D-->>S: materiel disponible
    S->>D: INSERT emprunt (statut = en_cours)
    D-->>S: OK
    S-->>API: emprunt cree
    API-->>E: 201 Created
```

### Cas d'erreur — matériel déjà prêté

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant D as Base PostgreSQL

    E->>API: POST /emprunts
    API->>S: demanderEmprunt(...)
    S->>D: SELECT ... FOR UPDATE
    D-->>S: emprunt deja en cours
    S-->>API: Conflit (regle RG-03)
    API-->>E: 409 Conflict + problem+json
```

### Ce qu'un bon diagramme de séquence montre

- Le **cas heureux** et au moins un **cas d'erreur**.
- Les **frontières** : API, service, base, système externe.
- Les **transactions** : où commence et où finit l'écriture.
- Les **retries** ou timeouts si le système est distribué.

### À éviter

- Un diagramme avec quinze participants : découpe le scénario.
- Un diagramme sans retour de message : on ne sait pas ce qui se passe.
- Un diagramme qui montre du code au lieu d'appels.
- Un cas d'erreur absent : c'est souvent là que se cache le bug.

---

## 7. Le diagramme d'activité

### But

Décrire un **enchaînement d'actions** avec des décisions, des branches et des
traitements parallèles. C'est le diagramme du « comment ça se passe », pas du
« dans quel état est l'objet ».

### Exemple — traiter une demande d'emprunt

```mermaid
flowchart TD
    A(["Demande d'emprunt"]) --> B{"Materiel disponible ?"}
    B -- non --> R1["Refuser : 409"]
    B -- oui --> C{"Emprunteur autorise ?"}
    C -- non --> R2["Refuser : 403"]
    C -- oui --> D["Creer l'emprunt (en_cours)"]
    D --> E["Notifier le preteur"]
    E --> F(["Emprunt en cours"])
    R1 --> G(["Fin"])
    R2 --> G
    F --> G
```

### Activité ou séquence ?

| Question | Diagramme |
|---|---|
| qui appelle qui, dans quel ordre technique ? | séquence |
| quelles étapes métier, quelles décisions ? | activité |
| quels statuts et quelles transitions autorisées ? | états |

Les trois se complètent. Une activité peut être réalisée par plusieurs appels,
eux-mêmes décrits par une séquence.

---

## 8. Le diagramme d'états

### But

Décrire les **statuts** d'un objet et les **transitions autorisées** entre eux.
C'est indispensable dès qu'un objet a une machine à états : commande, emprunt,
compte, réservation.

### Exemple — cycle de vie d'un emprunt

```mermaid
stateDiagram-v2
    [*] --> Demande
    Demande --> Acceptee: accepter
    Demande --> Refusee: refuser
    Demande --> Annulee: annuler
    Acceptee --> EnCours: remettre le materiel
    Acceptee --> Annulee: annuler
    EnCours --> Terminee: retourner le materiel
    EnCours --> EnRetard: date de retour depassee
    EnRetard --> Terminee: retour tardif
    Refusee --> [*]
    Annulee --> [*]
    Terminee --> [*]
```

### Ce que le diagramme protège

- Une transition **non dessinée** doit être **refusée** par le code.
- Il donne directement les tests : chaque flèche est un cas de test.
- Il révèle les états oubliés : `EnRetard`, `Annulee`, `Refusee`.

### À éviter

- Confondre état et action : `EnvoyerEmail` est une action, pas un état.
- Oublier l'état initial `[*]` et l'état final.
- Dessiner une transition « magique » que rien ne déclenche.
- Laisser deux transitions contradictoires depuis le même état.

---

## 9. Le diagramme de déploiement

### But

Montrer **où** tournent les logiciels et **comment** ils communiquent. C'est le
diagramme qui relie l'application aux machines, aux réseaux et aux protocoles.

### Exemple pour le fil rouge

```mermaid
flowchart LR
    subgraph CLIENT["Poste utilisateur"]
        B["Navigateur ou client HTTP"]
    end

    subgraph SERVEUR["Serveur applicatif"]
        P["Reverse proxy (HTTPS)"]
        A["API NestJS (conteneur)"]
    end

    subgraph DONNEES["Zone donnees"]
        DB[("PostgreSQL")]
        R[("Redis (cache et sessions)")]
    end

    B -->|"HTTPS/JSON"| P
    P -->|"HTTP interne"| A
    A -->|"SQL/TLS"| DB
    A -->|"Redis/TLS"| R
```

### Ce que le diagramme doit dire

- Les **nœuds** : poste client, serveur, base, cache.
- Les **artefacts** : conteneur API, base, cache.
- Les **protocoles** : HTTPS, SQL, Redis, message broker.
- Les **zones** : public, privé, données.
- Les **points de défaillance** : que se passe-t-il si la base tombe ?

### Lien avec C4

Le diagramme de déploiement de C4 est une variante : il montre les mêmes
conteneurs, mais placés sur des nœuds d'infrastructure. On peut le dessiner au
niveau « conteneurs » plutôt que « classes ».

---

## 10. Le modèle C4 pour l'architecture

### But

Montrer l'architecture à **quatre niveaux de zoom**, chacun adapté à un public.
C4 vient de Simon Brown ; son site officiel est <https://c4model.com/>.

```mermaid
flowchart LR
    L1["Niveau 1<br/>Contexte"] --> L2["Niveau 2<br/>Conteneurs"]
    L2 --> L3["Niveau 3<br/>Composants"]
    L3 --> L4["Niveau 4<br/>Code"]
```

| Niveau | Question | Contenu | Public |
|---|---|---|---|
| 1 — Contexte | qui utilise le système, quels systèmes externes ? | personnes, système, systèmes externes | tout le monde |
| 2 — Conteneurs | quelles briques déployables ? | API, base, cache, file, worker | architectes, ops |
| 3 — Composants | comment un conteneur est découpé ? | contrôleurs, services, domaine, repositories | développeurs |
| 4 — Code | comment une classe est-elle écrite ? | classes, interfaces | développeurs |

**Attention.** Le niveau 4 est rarement utile : l'IDE le génère à la demande.
La plupart des projets s'arrêtent au niveau 3.

### Niveau 1 — contexte

```mermaid
C4Context
    title Contexte — Application de pret de materiel
    Person(preteur, "Preteur", "Prete du materiel")
    Person(emprunteur, "Emprunteur", "Emprunte du materiel")
    System(app, "Application de pret", "Gere le catalogue et les emprunts")
    System_Ext(mail, "Service de courriel", "Envoie les notifications")
    Rel(preteur, app, "Utilise", "HTTPS")
    Rel(emprunteur, app, "Utilise", "HTTPS")
    Rel(app, mail, "Envoie", "HTTPS")
```

### Niveau 2 — conteneurs

```mermaid
C4Container
    title Conteneurs — Application de pret de materiel
    Person(utilisateur, "Utilisateur", "Preteur ou emprunteur")
    Container(api, "API", "NestJS", "Expose les routes HTTP")
    ContainerDb(db, "Base", "PostgreSQL", "Stocke les donnees")
    Container(cache, "Cache", "Redis", "Sessions et lectures repetees")
    Rel(utilisateur, api, "Appelle", "HTTPS/JSON")
    Rel(api, db, "Lit et ecrit", "SQL")
    Rel(api, cache, "Lit et ecrit", "Redis")
```

### Niveau 3 — composants

```mermaid
C4Component
    title Composants — API NestJS
    Container_Boundary(api, "API NestJS") {
        Component(ctrl, "Controleur", "NestJS", "Valide et route")
        Component(svc, "Service applicatif", "NestJS", "Orchestre le cas d'usage")
        Component(dom, "Domaine", "TypeScript", "Regles metier")
        Component(repo, "Repository", "TypeORM", "Persistance")
    }
    Rel(ctrl, svc, "Appelle")
    Rel(svc, dom, "Utilise")
    Rel(svc, repo, "Utilise")
```

### Ce que C4 n'est pas

- Ce n'est pas une notation UML officielle : c'est une méthode de diagrammes.
- Ce n'est pas un outil : on peut le dessiner avec Mermaid, PlantUML, un
  tableau blanc ou un outil spécialisé.
- Ce n'est pas une obligation de tout dessiner : on choisit les niveaux utiles.

### Vérifier un jeu de diagrammes C4

- [ ] Le contexte nomme les personnes et les systèmes externes.
- [ ] Les conteneurs portent une technologie et un protocole.
- [ ] Les composants correspondent à de vrais dossiers ou modules du code.
- [ ] Chaque flèche a un sens et un protocole.
- [ ] Un chemin d'erreur est montré quelque part.
- [ ] Les diagrammes sont datés et versionnés avec le code.

---

## 11. Les outils : texte d'abord

On privilégie les diagrammes **écrits en texte**, pour trois raisons :

1. ils se versionnent avec Git et se relisent en différence ;
2. ils ne dépendent pas d'un logiciel propriétaire ;
3. ils peuvent être générés dans la documentation.

| Outil | Points forts | Limites |
|---|---|---|
| **Mermaid** | intégré à GitHub et à beaucoup d'éditeurs Markdown ; simple | certains diagrammes UML sont expérimentaux (cas d'utilisation, C4) |
| **PlantUML** | couverture UML très large ; notation officielle | nécessite un serveur ou une extension pour le rendu |
| **draw.io / diagrams.net** | libre, glisser-déposer, export | moins pratique à versionner en texte |
| **tableau blanc** | rapide pour réfléchir | à retranscrire ensuite |

**Conseil.** Utilise Mermaid pour les diagrammes fréquents (classes, séquence,
états) et PlantUML quand tu as besoin de la notation UML complète, par exemple
pour un cas d'utilisation formel.

---

## 12. La méthode de travail

On dessine dans un ordre qui va du **besoin** vers la **technique**.

```mermaid
flowchart TD
    A["1. Cas d'utilisation<br/>qui veut quoi ?"] --> B["2. Classes<br/>quels objets ?"]
    B --> C["3. Séquences<br/>quels appels ?"]
    C --> D["4. États<br/>quels statuts ?"]
    D --> E["5. Activité<br/>quelles étapes ?"]
    E --> F["6. Déploiement<br/>quelles machines ?"]
    F --> G["7. C4<br/>quelle architecture ?"]
    G -.->|"doute ou oubli"| A
```

| Étape | Livrable | Critère de sortie |
|---|---|---|
| 1 | cas d'utilisation | chaque acteur et chaque but sont couverts |
| 2 | classes | multiplicités et invariants lisibles |
| 3 | séquences | un cas heureux et un cas d'erreur par flux critique |
| 4 | états | chaque transition est déclenchée et testable |
| 5 | activité | chaque décision a deux sorties |
| 6 | déploiement | nœuds, protocoles et zones sont nommés |
| 7 | C4 | contexte, conteneurs et un composant au moins |

**Règle d'or.** Si un diagramme ne t'a rien appris, supprime-le. S'il t'a appris
quelque chose, écris ce qu'il t'a appris dans une phrase sous le diagramme.

---

## 13. Exemple complet — le fil rouge

Ce tableau relie les diagrammes du fil rouge aux questions du projet.

| Question | Diagramme | Réponse courte |
|---|---|---|
| qui utilise l'application ? | cas d'utilisation | prêteur, emprunteur, modérateur |
| quels objets ? | classes | Membre, Materiel, Emprunt, Periode |
| comment se passe une demande ? | séquence | API → service → base → 201 ou 409 |
| quels statuts ? | états | Demande → Acceptee → EnCours → Terminee |
| quelles décisions ? | activité | disponibilité, autorisation, création |
| où ça tourne ? | déploiement | client, API, PostgreSQL, Redis |
| quelle architecture ? | C4 | contexte, conteneurs, composants |

### Traçabilité

| Diagramme | Exigence liée | Test prévu |
|---|---|---|
| cas d'utilisation « Demander un emprunt » | F-01 | e2e `POST /emprunts` |
| classe `Emprunt` | RG-03, RG-04 | unitaire et intégration |
| séquence « matériel déjà prêté » | E-03 | e2e `409` |
| états `EnCours → Terminee` | RG-05 | unitaire de transition |
| déploiement | N-01 | revue d'exploitation |

**À retenir.** Un diagramme sans lien vers une exigence ou un test est une
décoration. On le garde seulement s'il aide à comprendre ou à décider.

---

## 14. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Le diagramme montre tout et rien | on a mélangé les questions | découper par question et par public |
| Aucune multiplicité sur les associations | on a oublié les règles | relire 03 et justifier chaque cardinalité |
| Une séquence sans cas d'erreur | on a dessiné le chemin heureux seulement | ajouter un bloc `alt` ou une seconde séquence |
| Le diagramme d'états contient des actions | on confond état et traitement | déplacer l'action dans l'activité |
| L'activité n'a qu'une sortie par décision | décision incomplète | ajouter le cas « non » |
| Le déploiement ne nomme aucun protocole | diagramme trop abstrait | ajouter HTTPS, SQL, Redis, etc. |
| C4 mélange contexte et composants | on a changé de niveau en cours de route | un diagramme = un niveau |
| Le diagramme contredit le code | personne ne le met à jour | le versionner et le relire à chaque changement |
| Les symboles ne veulent rien dire | notation inventée | utiliser UML ou une légende explicite |

---

## 15. Exercice

### Énoncé

Reprends le club de lecture de l'exercice 01/02 (des membres prêtent des
livres). Produis :

1. un diagramme de cas d'utilisation avec les acteurs et le périmètre ;
2. un diagramme de classes pour `Membre`, `Livre` et `Pret` ;
3. une séquence du cas heureux « emprunter un livre » ;
4. une séquence du cas d'erreur « livre déjà prêté » ;
5. un diagramme d'états de `Pret` ;
6. un diagramme de déploiement simple ;
7. un diagramme C4 de contexte et un de conteneurs.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Chaque multiplicité est justifiée.
- [ ] Chaque flux critique a un cas d'erreur.
- [ ] Chaque transition d'état est déclenchable.
- [ ] Chaque diagramme renvoie à une exigence ou à une règle.
- [ ] Les choix d'architecture sont marqués « proposé, à valider par le décideur ».

### Indice

Commence par les cas d'utilisation. Le diagramme de classes en découle : un
`Pret` relie un `Membre` et un `Livre`, et porte une période. La règle « un
livre ne peut pas avoir deux prêts en cours » se voit dans la séquence d'erreur
et dans l'état `EnCours`.

### Correction — extrait

````markdown
## Cas d'utilisation

```mermaid
flowchart LR
    M["Membre"]
    subgraph SYS["Club de lecture"]
        U1(["Emprunter un livre"])
        U2(["Rendre un livre"])
        U3(["Consulter le catalogue"])
    end
    M --- U1
    M --- U2
    M --- U3
```

## Classes

```mermaid
classDiagram
    class Membre {
        +id: Identifiant
        +nom: Texte
        +email: Email
    }
    class Livre {
        +id: Identifiant
        +titre: Texte
        +etat: EtatLivre
    }
    class Pret {
        +id: Identifiant
        +debutLe: Date
        +retourPrevuLe: Date
        +statut: StatutPret
    }
    Membre "1" --> "0..*" Pret : emprunte
    Livre "1" --> "0..*" Pret : concerne
```

## États de Pret

```mermaid
stateDiagram-v2
    [*] --> EnCours
    EnCours --> Termine: rendre
    EnCours --> EnRetard: date depassee
    EnRetard --> Termine: rendre en retard
    Termine --> [*]
```

## Séquence d'erreur

```mermaid
sequenceDiagram
    actor M as Membre
    participant API as API
    participant B as Base
    M->>API: POST /prets
    API->>B: verifier les prets en cours
    B-->>API: pret deja en cours
    API-->>M: 409 Conflict
```
````

### Ce que l'exercice apprend

Un même besoin se décrit avec plusieurs vues. Les cas d'utilisation disent
**qui** et **quoi**, les classes disent **avec quels objets**, la séquence dit
**dans quel ordre**, les états disent **ce qui est permis**. Si une vue
contredit une autre, le modèle n'est pas prêt.

---

## 16. Checklist de sortie

- [ ] Chaque diagramme répond à une question écrite en une phrase.
- [ ] Les acteurs et le périmètre sont explicites.
- [ ] Chaque cas d'utilisation est tracé vers une exigence.
- [ ] Chaque association de classes a un nom et deux multiplicités.
- [ ] Les objets valeur sont identifiés.
- [ ] Chaque flux critique a une séquence heureuse et une séquence d'erreur.
- [ ] Chaque décision d'activité a toutes ses sorties.
- [ ] Chaque transition d'état est déclenchée par un événement nommé.
- [ ] Le déploiement nomme les nœuds, les artefacts et les protocoles.
- [ ] Les niveaux C4 ne sont pas mélangés.
- [ ] Les diagrammes sont versionnés avec le projet.
- [ ] Les choix d'architecture sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 17. Sources

- **Object Management Group** — *Unified Modeling Language (UML), version
  2.5.1*, décembre 2017. <https://www.omg.org/spec/UML/2.5.1/>. Spécification
  officielle : types de diagrammes, acteurs, classes, séquences, états,
  activités, déploiement.
- **Martin Fowler** — *UML Distilled: A Brief Guide to the Standard Object
  Modeling Language*, 3e édition, Addison-Wesley, 2003,
  ISBN 978-0-321-19368-1. Page de l'auteur :
  <https://martinfowler.com/books/uml.html>. Vue courte et pratique des
  diagrammes UML.
- **Simon Brown** — *The C4 model for visualising software architecture*.
  <https://c4model.com/>. Site officiel du modèle C4 : contexte, conteneurs,
  composants, code, diagrammes de déploiement et dynamiques.
- **Simon Brown** — « The C4 Model for Software Architecture », InfoQ,
  25 juin 2018. <https://www.infoq.com/articles/C4-architecture-model/>.
  Présentation des quatre niveaux et de la notation.
- **Mermaid** — *Diagram syntax*. <https://mermaid.js.org/syntax/classDiagram.html>
  et pages voisines (séquence, états, flux, C4, ER). Documentation officielle
  des diagrammes rendus dans ce dossier.
- **PlantUML** — *PlantUML Language Reference Guide*. <https://plantuml.com/>.
  Référence pour la notation UML complète, notamment les cas d'utilisation et
  le déploiement.
- **Microsoft Learn** — *Use Domain Analysis to Model Microservices*.
  <https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis>.
  Exemple de découpage par domaine, utile pour relier C4 aux frontières métier.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notations et les définitions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [03 — Merise : MCD, MLD, MPD, règles de gestion, dictionnaire de données](03-merise.md) · **Étape suivante :** [05 — Modélisation métier : DDD, event storming, contextes](05-ddd-event-storming.md)
<!-- parcours-nav-footer:end -->
