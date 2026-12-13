# 05 — Modélisation métier : DDD, event storming, contextes

<!-- parcours-nav:start -->
> **Tu es ici : étape 10 sur 47 du parcours.** Bloc : Conception, fiche 05.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 02, 03, 04 · **Livrable** : un dossier de
> modélisation métier rempli, copié depuis
> `modeles/05-ddd-event-storming.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] construire un **langage ubiquitaire** avec les mots du métier ;
- [ ] distinguer les **sous-domaines** importants, de soutien et génériques ;
- [ ] trouver des **bounded contexts** (contextes délimités) ;
- [ ] dessiner une **context map** et nommer les relations entre contextes ;
- [ ] mener un **event storming** simple et en tirer des événements, des
      commandes et des agrégats ;
- [ ] distinguer **entité**, **objet valeur** et **agrégat** ;
- [ ] placer les **invariants** au bon endroit ;
- [ ] relier un contexte délimité à un **module NestJS**, sans découper en
      microservices trop tôt.

**Pourquoi ce module existe.** 03 a modélisé les données, 04 a modélisé le
comportement et l'architecture. Les deux peuvent être justes et pourtant rater
le vrai métier : si le mot « emprunt » ne veut pas dire la même chose pour le
prêteur, l'emprunteur et le modérateur, le logiciel parlera une langue que
personne ne comprend. Le DDD relie le **langage du métier**, les **frontières**
et le **code**.

**Ce que l'on ne fait pas encore.** On ne code pas. On ne choisit pas la base
(06) ni la sécurité (07). On ne découpe pas encore en services (08). On
modélise le métier et ses frontières.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Domaine** | Le métier que l'on cherche à outiller : ici, le prêt de matériel entre voisins. |
| **Sous-domaine** | Une partie du domaine : catalogue, emprunt, identité, modération. |
| **Sous-domaine cœur** | Ce qui donne sa valeur au produit et mérite le plus d'attention. |
| **Sous-domaine de soutien** | Utile au métier mais sans avantage concurrentiel : facturation interne, par exemple. |
| **Sous-domaine générique** | Un problème déjà résolu ailleurs : authentification, envoi de courriel. |
| **Langage ubiquitaire** | Un vocabulaire commun, précis, utilisé par le métier **et** par le code. |
| **Bounded context** | Une frontière à l'intérieur de laquelle un modèle et un langage s'appliquent. |
| **Context map** | Le dessin des contextes et de leurs relations. |
| **Upstream / downstream** | Le contexte qui fournit est en amont ; celui qui dépend est en aval. |
| **Anti-corruption layer** | Une couche de traduction qui protège un modèle des mots d'un système externe. |
| **Open host service** | Une API stable qu'un contexte expose aux autres. |
| **Published language** | Un format documenté et partagé pour communiquer entre contextes. |
| **Entité** | Un objet dont l'identité compte, même si ses attributs changent. |
| **Objet valeur** | Un objet défini par ses valeurs, sans identité propre. |
| **Agrégat** | Un groupe d'objets modifiés ensemble, avec une racine unique. |
| **Racine d'agrégat** | L'objet par lequel on accède à l'agrégat et qui protège ses invariants. |
| **Invariant** | Une règle qui doit rester vraie après chaque opération. |
| **Événement de domaine** | Un fait passé, exprimé au passé : « EmpruntAccepté ». |
| **Commande** | Une intention : « AccepterEmprunt ». Elle peut échouer. |
| **Policy** | Une règle du type « quand ceci arrive, alors faire cela ». |
| **Read model** | Une vue préparée pour une lecture rapide. |
| **Hotspot** | Un point de désaccord, d'incertitude ou de douleur à discuter. |
| **Event storming** | Un atelier collaboratif à base de post-its pour explorer un domaine. |
| **Repository** | Une interface qui donne accès aux agrégats comme à une collection. |
| **Service de domaine** | Une opération métier qui ne rentre naturellement dans aucun agrégat. |

---

## 3. DDD stratégique et DDD tactique

Le DDD a deux étages. On commence toujours par le haut.

```mermaid
flowchart TD
    S["DDD stratégique<br/>comprendre le métier,<br/>trouver les frontieres"] --> T["DDD tactique<br/>modeliser les objets<br/>a l'interieur d'un contexte"]
    S --> S1["sous-domaines"]
    S --> S2["langage ubiquitaire"]
    S --> S3["bounded contexts"]
    S --> S4["context map"]
    T --> T1["entites et objets valeur"]
    T --> T2["agregats et invariants"]
    T --> T3["evenements de domaine"]
    T --> T4["repositories"]
```

| Étage | Question | Sortie |
|---|---|---|
| Stratégique | où sont les frontières, quels mots comptent ? | sous-domaines, contextes, context map |
| Tactique | comment modéliser un contexte ? | entités, valeurs, agrégats, événements |

**Erreur classique.** Commencer par les agrégats et les classes avant d'avoir
compris les frontières. On obtient un modèle techniquement propre qui mélange
des métiers différents.

---

## 4. Le langage ubiquitaire

### But

Créer un vocabulaire unique, compris par les experts du métier et utilisé
**tel quel** dans le code, les tests et la documentation. Martin Fowler
rappelle que ce langage doit être rigoureux, parce que le logiciel supporte mal
l'ambiguïté.

### Comment le construire

1. Écouter les experts et noter leurs mots exacts.
2. Repérer les synonymes et les faux amis : « prêt », « emprunt », « location ».
3. Choisir un mot par notion, et l'écrire dans un glossaire.
4. Utiliser ce mot dans le code : `Emprunt`, `emprunteur`, `retourPrevuLe`.
5. Corriger le glossaire dès que le métier change.

### Exemple pour le fil rouge

| Terme | Définition | Contexte | À ne pas confondre avec |
|---|---|---|---|
| Membre | personne inscrite qui peut prêter ou emprunter | Identité | Utilisateur (compte technique) |
| Prêteur | membre qui met un matériel à disposition | Catalogue | Propriétaire (notion juridique) |
| Emprunteur | membre qui reçoit un matériel | Emprunt | Prêteur |
| Matériel | objet concret prêté | Catalogue | Article (ligne de catalogue) |
| Emprunt | période pendant laquelle un matériel est prêté | Emprunt | Réservation (pas encore commencée) |
| Retour | fait de rendre le matériel | Emprunt | Annulation (l'emprunt n'a pas eu lieu) |
| Modération | décision de suspendre ou rétablir un membre | Modération | Administration technique |

### Règles

- Un mot = une notion = un sens par contexte.
- Le même mot peut avoir **deux sens** dans deux contextes : c'est normal.
- Un terme métier ne se traduit pas en anglais dans le code si le métier est
  francophone : on garde `Emprunt`, pas `Loan`.
- Les noms techniques du framework restent en anglais : `Controller`,
  `Service`, `Module`.

---

## 5. Event storming

### But

Explorer le domaine **collectivement**, avec des post-its, pour faire apparaître
les événements, les commandes, les acteurs, les règles et les points de douleur.
L'event storming a été formalisé par Alberto Brandolini.

### Les briques

| Couleur ou rôle | Élément | Exemple |
|---|---|---|
| orange | événement de domaine (au passé) | `EmpruntAccepté` |
| bleu | commande (au présent, intention) | `AccepterEmprunt` |
| jaune | acteur | `Prêteur` |
| jaune | agrégat | `Emprunt` |
| violet | policy (« quand… alors… ») | `Quand EmpruntAccepté, alors NotifierPrêteur` |
| vert | read model | `ListeDesEmpruntsEnCours` |
| rose | système externe | `ServiceDeCourriel` |
| rouge | hotspot | `Que faire si le retour est en retard ?` |

Les couleurs exactes varient selon les ateliers. Ce qui compte, c'est le
**rôle** de chaque brique, pas la marque des post-its.

### Déroulé d'un atelier « big picture »

```mermaid
flowchart TD
    A["1. Exploration chaotique<br/>tout le monde colle des evenements"] --> B["2. Ligne du temps<br/>remettre les evenements dans l'ordre"]
    B --> C["3. Acteurs et systemes<br/>qui declenche quoi ?"]
    C --> D["4. Commandes et politiques<br/>quelle intention, quelle regle ?"]
    D --> E["5. Hotspots<br/>desaccords et incertitudes"]
    E --> F["6. Frontieres<br/>regrouper en contextes"]
```

| Phase | Durée indicative | Ce qu'on produit |
|---|---|---|
| exploration | 20–30 min | un maximum d'événements au passé |
| ligne du temps | 20 min | l'ordre réel, les doublons, les trous |
| acteurs et systèmes | 15 min | qui déclenche, qui reçoit |
| commandes et policies | 20 min | intentions et règles |
| hotspots | 15 min | questions à trancher |
| frontières | 20 min | premiers contextes candidats |

### Exemple de ligne du temps — le fil rouge

```mermaid
flowchart LR
    C1["DemanderEmprunt"] --> E1["EmpruntDemande"]
    E1 --> P1{"MaterielDisponible ?"}
    P1 -- oui --> C2["AccepterEmprunt"]
    C2 --> E2["EmpruntAccepte"]
    E2 --> P2["NotifierPreteur"]
    P2 --> C3["RemettreMateriel"]
    C3 --> E3["EmpruntEnCours"]
    E3 --> C4["DeclarerRetour"]
    C4 --> E4["MaterielRetourne"]
    E4 --> E5["EmpruntTermine"]
```

### Ce que l'event storming révèle

- des mots que le métier utilise et que le code ignore ;
- des règles cachées : « un membre suspendu ne peut pas emprunter » ;
- des états oubliés : « en retard », « annulé », « refusé » ;
- des désaccords : le prêteur et le modérateur ne définissent pas « retard »
  de la même façon ;
- des frontières : les mots « membre » et « matériel » ne sont pas définis
  au même endroit que « emprunt ».

### Limites

- Un atelier a besoin d'**experts du métier** : seul, on invente.
- Un atelier n'est pas un document final : il produit des notes à retravailler.
- Toutes les entreprises ne peuvent pas réunir tout le monde : on adapte, mais
  on garde la conversation.

---

## 6. Les bounded contexts

### But

Trouver les **frontières** à l'intérieur desquelles un modèle et un langage sont
cohérents. Un contexte n'est pas un service ni une base : c'est une frontière de
**sens**.

### Comment les trouver

Regarde les groupes d'événements, de commandes et de mots :

- les événements qui parlent du même objet vont souvent ensemble ;
- un mot qui change de sens signale une frontière ;
- deux équipes qui se coordonnent mal signalent souvent deux contextes ;
- une règle qui ne concerne qu'une partie du domaine indique une frontière.

### Exemple pour le fil rouge

| Contexte | Responsabilité | Mots clés | Événements |
|---|---|---|---|
| Identité | membres, comptes, statut | Membre, Email, Statut | MembreInscrit, MembreSuspendu |
| Catalogue | matériels et disponibilité | Matériel, État, Propriétaire | MaterielPublie, MaterielRetire |
| Emprunt | demandes, prêts, retours | Emprunt, Période, Retour | EmpruntDemande, EmpruntAccepte, MaterielRetourne |
| Modération | signalements et sanctions | Signalement, Sanction | MembreSuspendu |
| Notifications | envoi de messages | Message, Destinataire | NotificationEnvoyee |

### Ce qu'un contexte n'est pas

- Ce n'est pas forcément un microservice.
- Ce n'est pas forcément une base de données.
- Ce n'est pas un dossier par table.
- Ce n'est pas une équipe : même si les deux se ressemblent souvent.

---

## 7. La context map

### But

Montrer comment les contextes **collaborent** : qui fournit, qui dépend, avec
quel contrat, et où placer une traduction.

### Exemple pour le fil rouge

```mermaid
flowchart LR
    ID["Identité"]
    CAT["Catalogue"]
    EMP["Emprunt"]
    MOD["Modération"]
    NOT["Notifications"]

    ID -->|"Membre (OHS)"| EMP
    CAT -->|"Disponibilité (OHS)"| EMP
    MOD -->|"Statut du membre (OHS)"| ID
    EMP -->|"EmpruntAccepté (Published Language)"| NOT
    EMP -->|"Signalement"| MOD
```

### Les relations classiques

| Relation | Sens | Quand l'utiliser |
|---|---|---|
| **Partnership** | deux équipes coordonnent leurs changements | les deux contextes évoluent ensemble |
| **Customer / Supplier** | l'aval dépend de l'amont, avec un contrat négocié | dépendance forte mais saine |
| **Open Host Service** | l'amont expose une API stable à plusieurs clients | plusieurs contextes consomment le même service |
| **Published Language** | un format documenté circule entre contextes | API ou événements partagés |
| **Anti-Corruption Layer** | l'aval traduit les mots de l'amont | l'amont est ancien ou hors de contrôle |
| **Conformist** | l'aval accepte le modèle de l'amont | l'amont impose son modèle |
| **Separate Ways** | aucun lien | les contextes évoluent séparément |

### Choisir une relation

```mermaid
flowchart TD
    A{"Les deux contextes<br/>dependent-ils l'un de l'autre ?"} -- non --> S["Separate Ways"]
    A -- oui --> B{"L'amont est-il sous<br/>notre controle ?"}
    B -- oui --> C{"Plusieurs clients<br/>consomment l'amont ?"}
    C -- oui --> OHS["Open Host Service<br/>+ Published Language"]
    C -- non --> CS["Customer / Supplier"]
    B -- non --> D{"Le modele de l'amont<br/>est-il acceptable ?"}
    D -- oui --> CONF["Conformist"]
    D -- non --> ACL["Anti-Corruption Layer"]
```

### Règles

- Chaque flèche a un **sens** et un **contrat**.
- Un contexte ne lit pas les tables d'un autre contexte.
- Si l'amont est ancien, on met une couche de traduction, pas de la logique
  métier dans l'adaptateur.
- Une context map se met à jour : une carte fausse est pire qu'une carte
  absente.

---

## 8. Le DDD tactique dans un contexte

### Entité ou objet valeur ?

| Critère | Entité | Objet valeur |
|---|---|---|
| Identité | compte | ne compte pas |
| Changement | les attributs peuvent changer sans changer l'identité | on remplace l'objet entier |
| Exemple | Membre, Matériel, Emprunt | Email, Période, Adresse |
| Égalité | par identifiant | par valeurs |
| Stockage | ligne avec clé | colonnes ou objet imbriqué |

**Règle.** Si deux objets identiques sont interchangeables, c'est un objet
valeur. Si leur histoire compte, c'est une entité.

### Agrégats et invariants

Un **agrégat** est une frontière de cohérence : tout ce qui doit rester vrai
ensemble est modifié dans une seule transaction, via une **racine**.

Exemple : `Emprunt` est la racine d'un agrégat qui contient sa `Période` et son
statut. Les invariants de l'emprunt sont protégés par la racine.

| Agrégat | Racine | Invariants | Ce qui est dehors |
|---|---|---|---|
| Emprunt | Emprunt | dates cohérentes, statut valide, pas de réouverture | Membre, Matériel (référencés par identifiant) |
| Materiel | Materiel | un propriétaire, un état valide | Emprunts (référencés par identifiant) |
| Membre | Membre | email unique, statut valide | Emprunts |

**Règles.**

- Un agrégat reste **petit** : on ne charge pas tout le système pour une
  opération.
- On référence les autres agrégats par **identifiant**, pas par objet imbriqué.
- Une transaction ne modifie qu'**un** agrégat à la fois, si possible.
- Si une règle traverse deux agrégats, on utilise une **policy** ou un
  **service de domaine**, pas une grosse transaction.

### Événements de domaine

- Au **passé** : `EmpruntAccepté`, `MaterielRetourné`.
- Ils décrivent un fait qui a eu lieu et ne peut plus échouer.
- Ils sont nommés avec le langage ubiquitaire.
- Ils servent à déclencher des policies et à notifier d'autres contextes.
- Un événement n'est pas une commande : `AccepterEmprunt` peut échouer,
  `EmpruntAccepté` est un fait.

### Repository et service de domaine

- Un **repository** donne l'impression d'une collection d'agrégats :
  `trouverParId`, `enregistrer`, `supprimer`.
- Un **service de domaine** porte une opération métier qui ne rentre dans aucun
  agrégat : par exemple, vérifier la disponibilité d'un matériel sur une
  période avant de créer un emprunt.
- Le repository est une **interface** ; l'implémentation (base, cache) est un
  détail d'infrastructure.

---

## 9. Du contexte au module NestJS

Un **bounded context** se traduit souvent par **un module NestJS**. Ce n'est pas
une obligation, mais c'est un bon point de départ.

```mermaid
flowchart LR
    BC1["Contexte Identité"] --> M1["IdentiteModule"]
    BC2["Contexte Catalogue"] --> M2["CatalogueModule"]
    BC3["Contexte Emprunt"] --> M3["EmpruntModule"]
    BC4["Contexte Modération"] --> M4["ModerationModule"]
    BC5["Contexte Notifications"] --> M5["NotificationsModule"]
```

| Contexte | Module NestJS | Dépend de | Ne dépend pas de |
|---|---|---|---|
| Identité | `IdentiteModule` | — | Emprunt |
| Catalogue | `CatalogueModule` | Identité (par API) | Emprunt |
| Emprunt | `EmpruntModule` | Identité, Catalogue | Modération (directement) |
| Modération | `ModerationModule` | Identité | Emprunt |
| Notifications | `NotificationsModule` | — | Emprunt (reçoit des événements) |

### Règles de frontière

- Un module ne lit pas les tables d'un autre module.
- Un module expose un **contrat** (service ou API), pas ses entrailles.
- Les échanges asynchrones passent par des **événements**, pas par des appels
  cachés.
- Un contexte peut devenir un service plus tard, **si une mesure le justifie**.
  Ce choix est **proposé, à valider par le décideur** ; il appartient à 08.

---

## 10. Exemple complet — le fil rouge

### 10.1 Sous-domaines

| Sous-domaine | Type | Pourquoi |
|---|---|---|
| Emprunt | cœur | c'est la valeur du produit : prêter sans double réservation |
| Catalogue | cœur | la qualité du catalogue fait la confiance |
| Identité | soutien | nécessaire mais standard |
| Modération | soutien | nécessaire à la confiance, mais secondaire |
| Notifications | générique | problème déjà résolu par un service de courriel |

### 10.2 Événements et commandes principales

| Commande | Acteur | Agrégat | Événement produit | Policy |
|---|---|---|---|---|
| `DemanderEmprunt` | Emprunteur | Emprunt | `EmpruntDemandé` | notifier le prêteur |
| `AccepterEmprunt` | Prêteur | Emprunt | `EmpruntAccepté` | réserver le matériel |
| `RefuserEmprunt` | Prêteur | Emprunt | `EmpruntRefusé` | notifier l'emprunteur |
| `DeclarerRetour` | Emprunteur | Emprunt | `MaterielRetourné` | libérer le matériel |
| `SuspendreMembre` | Modérateur | Membre | `MembreSuspendu` | bloquer les nouveaux emprunts |

### 10.3 Agrégats et invariants

| Agrégat | Invariants | Test |
|---|---|---|
| Emprunt | dates cohérentes ; pas deux emprunts en cours pour le même matériel ; un emprunt terminé ne se rouvre pas | unitaire + intégration |
| Materiel | un propriétaire ; état valide | intégration |
| Membre | email unique ; statut valide | intégration |

### 10.4 Context map

Voir le diagramme de la section 7. Les relations sont **proposées, à valider
par le décideur**.

---

## 11. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Un seul modèle pour toute l'application | on n'a pas cherché les frontières | découper en contextes |
| Le même mot a deux sens sans que personne ne le voie | pas de langage ubiquitaire | glossaire et atelier |
| Les agrégats sont énormes | on met tout dans une seule transaction | réduire l'agrégat, référencer par identifiant |
| Les événements s'appellent `CreateEmprunt` | on a écrit des commandes au passé | nommer les faits : `EmpruntCréé` |
| Un contexte = un microservice | on a sauté à la technique | un contexte est une frontière de sens |
| L'event storming est fait seul | pas d'experts du métier | inviter les bonnes personnes |
| La context map n'a pas de sens de flèche | on a dessiné des liens « génériques » | indiquer amont, aval et contrat |
| On fait du DDD partout | on applique un outil coûteux à un problème simple | DDD surtout sur le cœur |
| L'anti-corruption layer contient de la logique métier | on a mélangé traduction et décision | l'ACL traduit, elle ne décide pas |

---

## 12. Exercice

### Énoncé

Reprends le club de lecture de l'exercice 01/02 (des membres prêtent des
livres). Produis :

1. un glossaire de huit termes avec leur définition et leur contexte ;
2. trois sous-domaines classés cœur, soutien, générique ;
3. une ligne du temps d'event storming avec au moins six événements ;
4. deux bounded contexts et leurs relations dans une context map ;
5. un agrégat `Prêt` avec ses invariants ;
6. deux objets valeur ;
7. trois événements de domaine et deux commandes ;
8. le lien entre chaque contexte et un module NestJS.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Chaque événement est au passé.
- [ ] Chaque commande est à l'infinitif.
- [ ] Chaque agrégat a une racine et des invariants testables.
- [ ] Chaque relation de la context map a un sens et un contrat.
- [ ] Les choix de découpage sont marqués « proposé, à valider par le décideur ».

### Indice

Le mot « livre » peut avoir deux sens : l'exemplaire physique et l'œuvre. Si
les deux comptent, tu as peut-être deux contextes ou deux agrégats. Commence par
le glossaire : il révèle souvent la frontière.

### Correction — extrait

````markdown
## Glossaire

| Terme | Définition | Contexte |
|---|---|---|
| Membre | personne inscrite au club | Identité |
| Exemplaire | livre physique prêté | Catalogue |
| Œuvre | titre et auteur, indépendant de l'exemplaire | Catalogue |
| Prêt | période où un exemplaire est confié à un membre | Prêt |

## Sous-domaines

| Sous-domaine | Type |
|---|---|
| Prêt | cœur |
| Catalogue | cœur |
| Identité | soutien |
| Notifications | générique |

## Ligne du temps

```mermaid
flowchart LR
    C1["DemanderPret"] --> E1["PretDemande"]
    E1 --> C2["AccepterPret"]
    C2 --> E2["PretAccepte"]
    E2 --> C3["DeclarerRetour"]
    C3 --> E3["ExemplaireRetourne"]
    E3 --> E4["PretTermine"]
```

## Agrégat Prêt

| Élément | Valeur |
|---|---|
| Racine | Pret |
| Entités internes | aucune |
| Objets valeur | Periode, IdentifiantExemplaire |
| Invariants | dates cohérentes ; un exemplaire n'a qu'un prêt en cours ; un prêt terminé ne se rouvre pas |
| Références externes | membreId, exemplaireId |
````

### Ce que l'exercice apprend

Le DDD ne commence pas par les classes : il commence par les **mots** et les
**frontières**. Un agrégat bien choisi rend les règles faciles à protéger. Un
agrégat trop gros rend tout lent et fragile.

---

## 13. Checklist de sortie

- [ ] Le glossaire couvre les mots du périmètre, avec un sens par contexte.
- [ ] Les sous-domaines sont classés cœur, soutien, générique.
- [ ] La ligne du temps de l'event storming est ordonnée et lisible.
- [ ] Chaque événement est au passé et chaque commande à l'infinitif.
- [ ] Les bounded contexts sont nommés et justifiés.
- [ ] La context map indique le sens des relations et le contrat.
- [ ] Chaque agrégat a une racine, des invariants et un test prévu.
- [ ] Les objets valeur sont identifiés.
- [ ] Les événements de domaine sont nommés dans le langage ubiquitaire.
- [ ] Chaque contexte est relié à un module NestJS ou à une décision d'ADR.
- [ ] Le découpage en services n'est pas décidé sans mesure.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 14. Sources

- **Eric Evans** — *Domain-Driven Design: Tackling Complexity in the Heart of
  Software*, Addison-Wesley, 2003, ISBN 978-0-321-12521-7. L'ouvrage fondateur :
  langage ubiquitaire, entités, objets valeur, agrégats, contextes, context map.
- **Vaughn Vernon** — *Implementing Domain-Driven Design*, Addison-Wesley, 2013,
  ISBN 978-0-321-83457-7. Mise en pratique : sous-domaines, contextes, agrégats,
  événements, architectures hexagonales.
- **Vlad Khononov** — *Learning Domain-Driven Design*, O'Reilly Media, 2021,
  ISBN 978-1-0981-0013-1. Point d'entrée moderne, avec les cas où il ne faut
  **pas** faire du DDD.
- **Martin Fowler** — « Ubiquitous Language », 31 octobre 2006.
  <https://martinfowler.com/bliki/UbiquitousLanguage.html>. Définition courte du
  langage ubiquitaire.
- **Martin Fowler** — « Bounded Context », 15 janvier 2014.
  <https://martinfowler.com/bliki/BoundedContext.html>. Définition de la
  frontière la plus importante du DDD.
- **Alberto Brandolini** — *Introducing EventStorming: An act of Deliberate
  Collective Learning*, Leanpub, version du 26 août 2021.
  <https://leanpub.com/introducing_eventstorming>. Le livre de l'inventeur de
  l'event storming ; le site officiel est <https://www.eventstorming.com/>.
- **Microsoft Learn** — *Use Domain Analysis to Model Microservices*.
  <https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis>.
  Sous-domaines cœur, soutien, génériques ; contextes ; context map ; relations
  entre contextes.
- **Microsoft Learn** — *Tactical Domain-Driven Design*.
  <https://learn.microsoft.com/en-us/azure/architecture/microservices/model/tactical-domain-driven-design>.
  Entités, agrégats, services de domaine.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les concepts, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [04 — UML et C4 : dessiner le système avant de le coder](04-uml-c4.md) · **Étape suivante :** [06 — Choisir sa base : relationnelle, document, clé-valeur, colonnes, graphe, séries temporelles, vecteurs](06-choisir-sa-base.md)
<!-- parcours-nav-footer:end -->
