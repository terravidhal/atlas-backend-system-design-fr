# 10 — Le dossier de conception complet (exemple « Prêt de matériel entre voisins »)

<!-- parcours-nav:start -->
> **Tu es ici : étape 15 sur 47 du parcours.** Bloc : Conception, fiche 10.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 6 à 8 h · **Prérequis** : 01 à 09 · **Livrable** : un dossier
> de conception complet, copié depuis
> `modeles/10-dossier-de-conception-complet.md`, puis rempli.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.
>
> **But de ce module** : assembler tout ce que tu as appris dans 01 à 09 en
> **un seul dossier cohérent**, du besoin jusqu'au plan de tests et
> d'exploitation. Ce dossier servira de base au chapitre **B01** du projet B
> « Prêt de matériel entre voisins ».

**Rôle de ce dossier.** Le projet « Prêt de matériel » est traité deux fois :
ici comme **modèle de conception complet**, dans
[`niveau-0/nestjs/B01-conception/`](../nestjs/B01-conception/README.md) comme
**application de ce modèle** et début de l'implémentation. Ce n'est pas un
doublon : le premier te montre à quoi ressemble un dossier fini, le second te
fait le produire et le transformer en code.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] ranger les livrables d'un projet dans un dossier de conception unique ;
- [ ] relier chaque besoin à une exigence, une story, un test et une décision ;
- [ ] repérer une incohérence entre deux documents (acteur, règle, table, route) ;
- [ ] produire un dossier complet **lisible sans le code** ;
- [ ] distinguer ce qui est **mesuré**, ce qui est **hypothèse** et ce qui reste
      **à décider** ;
- [ ] présenter les décisions structurantes sous forme d'ADR ;
- [ ] vérifier le dossier avec une check-list de sortie.

**Pourquoi ce module existe.** Les modules 01 à 09 expliquent chacun une
facette. En vrai, ces facettes doivent tenir ensemble : un acteur oublié dans le
cahier des charges devient une route sans test ; une règle métier non protégée
devient un conflit en production ; une décision non écrite est contredite six
mois plus tard. 10 montre le **résultat assemblé** sur un projet complet, pour
que tu puisses copier la méthode et non seulement les morceaux.

**Ce que l'on ne fait pas encore.** On n'écrit pas le code NestJS, on ne crée
pas la base, on ne déploie pas. On produit les documents qui rendent le code
possible. Le projet B (B01 à B12) reprendra ce dossier puis l'implémentera.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Dossier de conception** | L'ensemble des documents qui décrivent le problème, la solution et les décisions avant le code. |
| **Fiche projet** | Une page qui résume le but, le périmètre, les critères de réussite et les risques. |
| **Exigence** | Une capacité ou une qualité attendue, écrite de façon vérifiable. |
| **Règle de gestion** | Une vérité du métier qui s'applique partout, indépendamment de l'écran. |
| **Traçabilité** | Le lien explicite entre besoin, exigence, story, test et décision. |
| **ADR** | *Architecture Decision Record* : une fiche courte qui garde une décision et ses raisons. |
| **Hypothèse** | Une affirmation non encore prouvée, écrite comme telle. |
| **Cible** | La valeur mesurable qu'une exigence non fonctionnelle doit atteindre. |
| **Baseline** | La mesure de départ, avant toute optimisation. |
| **Définition de terminé (DoD)** | La liste des conditions pour qu'un incrément soit vraiment fini. |
| **Contrat d'API** | La promesse faite aux clients : routes, entrées, sorties, erreurs. |
| **Modèle de données** | La traduction du métier en tables, contraintes et index. |
| **Architecture** | La façon dont les composants sont découpés, reliés et déployés. |
| **Observabilité** | Ce qui permet de comprendre un système en production : logs, métriques, traces. |
| **Montée en charge** | L'ajout de la plus petite brique qui règle un goulot mesuré. |

---

## 3. Le dossier complet : arborescence et ordre

Un dossier de conception se range au même endroit pour tous les projets. On
reprend l'arborescence de `../../programme/METHODE.md`, enrichie des modules 01 à 09.

```text
projet/
  README.md
  docs/
    00-projet.md              fiche projet (01)
    01-etude-prealable.md     besoin, existant, alternatives, risques (01)
    02-cahier-des-charges.md  exigences, règles, stories, critères (02)
    03-merise.md              dictionnaire, MCD, MLD, MPD (03)
    04-uml-c4.md              cas d'usage, classes, séquences, états, C4 (04)
    05-ddd.md                 sous-domaines, agrégats, événements (05)
    06-base-de-donnees.md     choix et profils d'accès (06)
    07-securite.md            menaces, OWASP, ASVS, données personnelles (07)
    08-architecture.md        style, hébergement, coûts (08)
    09-organisation-tests.md  backlog, estimation, tests, DoD (09)
    10-observabilite.md       logs, métriques, traces, alertes
    11-montee-en-charge.md    mesures, goulots, leviers
    adr/
      README.md               index des décisions
      0001-....md
      0002-....md
  openapi.yaml                contrat d'API (étape 3 de METHODE.md)
  src/
  test/
  migrations/
  k6/
```

**Ordre de lecture conseillé.** Fiche projet → étude préalable → cahier des
charges → modèle de données → diagrammes → DDD → base → sécurité →
architecture → organisation et tests → observabilité → montée en charge.

Cet ordre suit le cycle de `METHODE.md` : on comprend, on écrit le contrat, on
modélise, on décide, puis on implémente.

```mermaid
flowchart TD
    P["00 Fiche projet"] --> E["01 Étude préalable"]
    E --> C["02 Cahier des charges"]
    C --> M["03 Merise"]
    M --> U["04 UML et C4"]
    U --> D["05 DDD"]
    D --> B["06 Choix de la base"]
    B --> S["07 Sécurité"]
    S --> A["08 Architecture et hébergement"]
    A --> O["09 Organisation et tests"]
    O --> V["10 Observabilité"]
    V --> L["11 Montée en charge"]
    L -.->|"mesures, incidents"| C
```

**Règle.** Un document ne contredit pas un autre. Si le cahier des charges dit
« seul le propriétaire accepte », alors le diagramme de séquence, la règle de
gestion, la contrainte de base et le test doivent dire la même chose.

---

## 4. Comment assembler les documents

### 4.1 Le fil conducteur

Chaque document répond à une question et alimente le suivant :

| Question | Document | Ce qu'il produit |
|---|---|---|
| Pourquoi ce projet existe-t-il ? | 00 et 01 | problème, acteurs, périmètre, risques |
| Que doit faire le système ? | 02 | exigences `F`, règles `RG`, stories `US`, critères `AC` |
| Quelles données ? | 03 | dictionnaire, MCD, MLD, MPD |
| Qui parle à qui, et dans quel ordre ? | 04 | cas d'usage, séquences, états, C4 |
| Où sont les frontières métier ? | 05 | sous-domaines, agrégats, événements |
| Avec quelle base ? | 06 | profils d'accès, décision, refus |
| Comment protéger ? | 07 | menaces, contrôles, données personnelles |
| Où et comment déployer ? | 08 | style, hébergement, coûts |
| Comment travailler et tester ? | 09 | backlog, DoD, stratégie de tests |
| Comment voir ce qui se passe ? | 10 | logs, métriques, traces, alertes |
| Que faire quand la charge augmente ? | 11 | mesures, goulots, leviers |

### 4.2 Les identifiants stables

On garde les mêmes préfixes dans tout le dossier :

| Préfixe | Sens | Exemple |
|---|---|---|
| `F-xx` | exigence fonctionnelle | `F-03` |
| `RG-xx` | règle de gestion | `RG-03` |
| `NF-xx` | exigence non fonctionnelle | `NF-01` |
| `T-xx` | exigence technique | `T-01` |
| `C-xx` | contrainte | `02` |
| `US-xx` | user story | `US-02` |
| `AC-xx` | critère d'acceptation | `AC-02` |
| `E-xx` | cas d'erreur | `E-03` |
| `R-xx` | risque | `R-01` |
| `H-xx` | hypothèse | `H-01` |
| `Q-xx` | question ouverte | `Q-01` |
| `ADR-xxxx` | décision d'architecture | `ADR-0001` |

**Règle.** Un identifiant ne change plus une fois publié. On ajoute, on ne
renumérote pas.

### 4.3 Les trois statuts d'une affirmation

Tout au long du dossier, on distingue :

| Statut | Comment l'écrire | Exemple |
|---|---|---|
| **Mesuré** | avec la méthode et la date | « p95 = 42 ms mesuré le 4 décembre 2026 avec k6 » |
| **Hypothèse** | avec l'impact si elle est fausse | « H-01 : quelques centaines de membres, à vérifier » |
| **À décider** | avec la question et l'échéance | « Q-01 : durée de conservation des emprunts ? » |

**Interdit.** Écrire un chiffre sans source ni mesure. Écrire une décision comme
si tu l'avais déjà prise.

---

## 5. Contrôles de cohérence

Avant de considérer le dossier terminé, on passe ces contrôles.

### 5.1 Chaîne de traçabilité

```mermaid
flowchart LR
    B["Besoin<br/>(00, 01)"] --> F["Exigence<br/>(02)"]
    F --> U["User story<br/>(02)"]
    U --> A["Critère<br/>(02)"]
    A --> T["Test<br/>(09)"]
    F --> D["Donnée / règle<br/>(03)"]
    D --> S["Contrôle sécurité<br/>(07)"]
    S --> T
```

Pour chaque ligne, on doit pouvoir remplir :

| Besoin | Exigence | Règle | Story | Critère | Test | Décision |
|---|---|---|---|---|---|---|
| suivre les prêts | F-03 | RG-03 | US-02 | AC-02 | e2e `POST /emprunts` | ADR-0002 |
| éviter le double prêt | F-03 | RG-03 | US-02 | AC-02 | intégration exclusion | ADR-0002 |
| garder le contrôle | F-04 | RG-02 | US-03 | AC-05 | e2e acceptation | ADR-0001 |

### 5.2 Les questions à se poser

- Chaque acteur du 01 apparaît-il dans le cahier des charges **et** dans les
  droits ?
- Chaque `F-xx` a-t-elle une story et un critère d'acceptation ?
- Chaque `RG-xx` est-elle protégée par une contrainte **ou** par un test ?
- Chaque entité du diagramme ER a-t-elle une table dans le MPD ?
- Chaque route de `openapi.yaml` a-t-elle un cas heureux **et** un cas d'erreur ?
- Chaque décision structurante a-t-elle un ADR ?
- Chaque exigence non fonctionnelle a-t-elle une cible et une mesure ?
- Aucune donnée personnelle n'est-elle collectée sans justification ?
- Aucun secret n'apparaît-il dans un document ?

### 5.3 Les incohérences classiques

| Incohérence | Où on la voit | Correction |
|---|---|---|
| Un acteur dans les cas d'usage mais absent des droits | 02 vs 04 | ajouter l'acteur ou retirer le cas d'usage |
| Une règle métier sans contrainte ni test | 02 vs 03/09 | ajouter une protection |
| Une relation ER sans clé étrangère | 03 | corriger le MLD/MPD |
| Une route sans erreur prévue | openapi vs 02 | ajouter `400`, `401`, `403`, `404`, `409` |
| Une décision sans ADR | 08 | écrire l'ADR |
| Une cible non fonctionnelle sans mesure | 02 | ajouter la méthode ou marquer « à définir » |
| Une donnée personnelle sans base légale | 07 | justifier ou supprimer |

---

## 6. Exemple rempli de bout en bout — « Prêt de matériel entre voisins »

Cette section est le **dossier complet**. Elle sert de modèle pour B01. Toutes
les décisions sont **proposées, à valider par le décideur**. Les chiffres de charge
sont des **hypothèses** et seront remplacés par des mesures.

### 6.0 Fiche projet

```markdown
# Projet — Prêt de matériel entre voisins

- **But** : permettre à des voisins de publier, réserver et suivre le prêt de
  matériel (outils, matériel de bricolage, de cuisine, de jardin).
- **Palier** : 1 (monolithe modulaire, une base, pas de cache au démarrage).
- **Périmètre inclus** : comptes, catalogue, demande de prêt, acceptation,
  retour, modération de base.
- **Hors périmètre** : paiement, assurance, livraison, application mobile
  native, messagerie temps réel.
- **Critères de réussite** :
  - un membre peut publier un matériel et le retrouver ;
  - un emprunteur peut réserver des dates sans double réservation ;
  - un prêteur peut accepter ou refuser ;
  - un retour clôture le prêt et libère le matériel ;
  - un modérateur peut suspendre un compte ;
  - les cas d'erreur renvoient un format stable.
- **Étapes à approfondir** : 1 à 9 complètes ; étape 10 avec un test de charge
  simple et une baseline.
- **Risques connus** : double réservation, données personnelles, modération
  absente, photos malveillantes.
```

### 6.1 Étude préalable (01)

| Section | Résumé |
|---|---|
| Problème | les prêts entre voisins se font par messages et se perdent |
| Acteurs | visiteur, membre (prêteur ou emprunteur), modérateur |
| Existant | messagerie, aucun catalogue commun, aucune trace des dates |
| Alternatives | ne rien faire, tableur partagé, plateforme existante, construire |
| Faisabilité technique | base relationnelle simple, API HTTP, stockage de photos |
| Faisabilité économique | à chiffrer avec le porteur du projet |
| Faisabilité légale | données personnelles à minimiser, durées à décider |
| Faisabilité opérationnelle | modération bénévole à organiser |
| Risques principaux | double prêt, données exposées, absence de modération |
| Recommandation | POC catalogue + dates, puis GO conditionnel |

**Alternative écartée** : la plateforme existante ne couvre pas les règles
locales de prêt et sort les données du groupe. **Ne rien faire** est gratuit
mais conserve le problème. **Construire** n'est retenu que si le POC prouve
l'usage. *Proposé, à valider par le décideur.*

### 6.2 Cahier des charges (02)

#### Acteurs et droits

| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| Visiteur | découvrir | consulter la page publique, créer un compte | publier, emprunter |
| Membre | prêter | publier, modifier, retirer son matériel, accepter/refuser | modifier le matériel d'un autre |
| Membre | emprunter | demander, annuler, déclarer le retour | emprunter son propre matériel |
| Modérateur | arbitrer | suspendre un compte, masquer une annonce, consulter le journal | modifier les emprunts |
| Administrateur | exploiter | gérer les rôles et la configuration | lire les données sans motif tracé |

#### Exigences fonctionnelles

| ID | Exigence | Acteur | Règle | Priorité |
|---|---|---|---|---|
| F-01 | créer un compte | visiteur | email unique, mot de passe solide | Must |
| F-02 | se connecter et se déconnecter | membre | session, limitation des tentatives | Must |
| F-03 | publier un matériel | prêteur | nom, état, photo facultative, propriétaire unique | Must |
| F-04 | consulter et filtrer les matériels | tous | seuls les matériels visibles apparaissent | Must |
| F-05 | demander un prêt sur des dates | emprunteur | dates obligatoires et cohérentes | Must |
| F-06 | accepter ou refuser une demande | prêteur | seul le propriétaire décide | Must |
| F-07 | déclarer le retour | emprunteur | seul l'emprunteur en cours | Must |
| F-08 | suspendre un compte | modérateur | motif obligatoire, action journalisée | Should |
| F-09 | signaler une annonce ou un compte | membre | motif obligatoire | Should |
| F-10 | consulter l'historique de ses prêts | membre | ses propres emprunts seulement | Should |

#### Règles de gestion

| ID | Règle | Pourquoi | Protection prévue |
|---|---|---|---|
| RG-01 | un matériel appartient à un seul membre | éviter les conflits de propriété | clé étrangère `NOT NULL` |
| RG-02 | un membre ne peut pas emprunter son propre matériel | la règle n'a pas de sens métier | contrôle applicatif + test |
| RG-03 | deux emprunts actifs (en attente, accepté ou en cours) ne peuvent pas se chevaucher sur un matériel | éviter le double prêt | contrainte d'exclusion PostgreSQL |
| RG-04 | la date de retour prévue est postérieure à la date de début | éviter les dates impossibles | `CHECK` |
| RG-05 | un emprunt terminé ou annulé ne se rouvre pas | garder un historique fiable | machine à états + test |
| RG-06 | un compte suspendu ne peut pas emprunter ni publier | appliquer la modération | contrôle applicatif + test |
| RG-07 | seul le propriétaire accepte ou refuse | garder le contrôle | autorisation + test |
| RG-08 | une action de modération est journalisée | pouvoir expliquer une décision | écriture dans `journal_audit` |

#### Exigences non fonctionnelles

| ID | Exigence | Cible | Mesure | Priorité |
|---|---|---|---|---|
| NF-01 | latence des lectures | `[à définir après baseline]` | k6, p95 | Must |
| NF-02 | débit au pic | `[à définir après baseline]` | k6, req/s | Must |
| NF-03 | disponibilité | `[à définir avec le porteur]` | supervision | Should |
| NF-04 | sécurité | ASVS niveau 2 visé | revue + tests | Must |
| NF-05 | confidentialité | minimisation, accès objet par objet | revue + tests | Must |
| NF-06 | sauvegarde | quotidienne, restauration testée | test de restauration | Must |
| NF-07 | maintenabilité | modules aux frontières explicites | revue | Should |
| NF-08 | coût | `[à chiffrer]` | facture mensuelle | Could |

**Aucune cible numérique n'est inventée.** Les valeurs seront fixées après la
première mesure (baseline) et validées par le décideur.

#### Exigences techniques et contraintes

| ID | Élément | Critère de vérification |
|---|---|---|
| T-01 | API HTTP décrite en OpenAPI 3.1 | linter OpenAPI |
| T-02 | erreurs au format RFC 9457 | tests e2e |
| T-03 | validation de toutes les entrées | tests `400` |
| T-04 | migrations versionnées | revue et rejeu |
| T-05 | logs JSON sans donnée sensible | revue |
| 01 | base PostgreSQL | contraintes et migrations |
| 02 | hébergement sur une machine au début | documenté dans ADR-0001 |
| 03 | budget à valider | facture et devis |
| 04 | modération bénévole | procédure écrite |
| 05 | aucun nom de ville ni de pays dans les exemples | revue |

#### User stories et critères d'acceptation

| ID | Story | Priorité |
|---|---|---|
| US-01 | En tant que visiteur, je veux créer un compte, afin de publier ou emprunter. | Must |
| US-02 | En tant que prêteur, je veux publier un matériel, afin que les voisins le trouvent. | Must |
| US-03 | En tant qu'emprunteur, je veux demander un matériel sur des dates, afin de réserver. | Must |
| US-04 | En tant que prêteur, je veux accepter ou refuser, afin de garder le contrôle. | Must |
| US-05 | En tant qu'emprunteur, je veux déclarer le retour, afin de clôturer le prêt. | Must |
| US-06 | En tant que modérateur, je veux suspendre un compte, afin de gérer un litige. | Should |
| US-07 | En tant que membre, je veux signaler une annonce, afin de prévenir un abus. | Should |
| US-08 | En tant que membre, je veux voir mes prêts, afin de savoir où j'en suis. | Should |

```gherkin
Feature: Demande de prêt
  Scenario: Demande sur un matériel disponible
    Given un membre actif qui n'est pas propriétaire du matériel
    And un matériel visible et libre sur les dates demandées
    When le membre demande un prêt sur des dates valides
    Then la demande est créée au statut "en_attente"
    And le propriétaire peut la voir

  Scenario: Matériel déjà réservé sur ces dates
    Given un matériel qui a un emprunt actif sur les mêmes dates
    When un autre membre demande un prêt
    Then la demande est refusée
    And la réponse est un 409 au format problem+json
```

| ID | Story | Scénario | Résultat attendu | Niveau |
|---|---|---|---|---|
| AC-01 | US-01 | email déjà utilisé | 409 `problem+json` | e2e |
| AC-02 | US-03 | dates valides et matériel libre | 201 + statut `en_attente` | e2e |
| AC-03 | US-03 | chevauchement de dates | 409 `problem+json` | intégration |
| AC-04 | US-03 | retour avant début | 400 `problem+json` | e2e |
| AC-05 | US-04 | propriétaire accepte | 200 + statut `accepte` | e2e |
| AC-06 | US-04 | non-propriétaire accepte | 403 `problem+json` | e2e |
| AC-07 | US-05 | emprunteur déclare le retour | 200 + statut `termine` | e2e |
| AC-08 | US-06 | modérateur suspend | 200 + journal d'audit | e2e |
| AC-09 | US-03 | compte suspendu | 403 `problem+json` | e2e |
| AC-10 | US-02 | fichier trop lourd | 413 ou 400 | e2e |

#### Priorisation MoSCoW

| Niveau | Éléments |
|---|---|
| Must | comptes, catalogue, demande, acceptation, retour, pas de double prêt |
| Should | signalement, suspension, historique, notifications |
| Could | recherche avancée, photos multiples, export |
| Won't cette fois | paiement, assurance, livraison, messagerie temps réel |

**La priorisation est une proposition, à valider par le décideur.**

#### Hypothèses et questions ouvertes

| ID | Hypothèse | Impact si fausse |
|---|---|---|
| H-01 | quelques dizaines à quelques centaines de membres | dimensionnement surdimensionné ou insuffisant |
| H-02 | pics d'usage le week-end | cible de charge mal placée |
| H-03 | photos de taille modérée | coût de stockage sous-estimé |
| H-04 | modération bénévole disponible | abus non traités |

| ID | Question | À qui | Échéance |
|---|---|---|---|
| Q-01 | durée de conservation des emprunts ? | porteur + conseil | avant mise en service |
| Q-02 | durée de conservation des journaux ? | porteur + conseil | avant mise en service |
| Q-03 | quel niveau de disponibilité ? | porteur | avant choix d'hébergement |
| Q-04 | faut-il vérifier l'identité des membres ? | porteur | après POC |
| Q-05 | au bout de combien de temps une demande en attente expire-t-elle ? | porteur | avant mise en service |
| Q-06 | le passage à « en cours » est-il automatique à la date de début ou déclenché par une route ? | équipe | avant B05 |

### 6.3 Merise (03)

#### Dictionnaire de données (extrait)

| Donnée | Sens | Type | Longueur | Obligatoire | Contrainte | Exemple |
|---|---|---|---|---|---|---|
| `membre.email` | identifiant de connexion | texte | 254 | oui | unique, format email | `voisin@exemple.test` |
| `membre.nom` | nom affiché | texte | 120 | oui | non vide | `Camille` |
| `membre.statut` | état du compte | texte | 20 | oui | `actif` ou `suspendu` | `actif` |
| `materiel.nom` | nom du matériel | texte | 120 | oui | non vide | `Perceuse` |
| `materiel.etat` | état déclaré | texte | 20 | oui | `neuf`, `bon`, `use` | `bon` |
| `emprunt.debut_le` | début du prêt | date | — | oui | avant le retour prévu | `2026-01-10` |
| `emprunt.retour_prevu_le` | retour prévu | date | — | oui | après le début | `2026-01-17` |
| `emprunt.statut` | état du prêt | texte | 20 | oui | liste fermée | `en_attente` |
| `photo.cle_objet` | référence du fichier | texte | 255 | oui | non vide | `photos/abc123` |
| `signalement.motif` | raison du signalement | texte | 500 | oui | non vide | `annonce trompeuse` |

#### MCD et diagramme ER

Le diagramme ci-dessous montre les entités, leurs attributs principaux et les
cardinalités. C'est volontairement une vue lisible pour un débutant, pas une
notation Merise stricte : les cardinalités se lisent dans les relations.

```mermaid
erDiagram
    MEMBRE ||--o{ MATERIEL : "possede"
    MEMBRE ||--o{ EMPRUNT : "emprunte"
    MATERIEL ||--o{ EMPRUNT : "concerne"
    MATERIEL ||--o{ PHOTO : "illustre"
    MEMBRE ||--o{ SIGNALEMENT : "redige"
    MEMBRE ||--o{ JOURNAL_AUDIT : "est acteur"

    MEMBRE {
        bigint id PK
        text email UK
        text nom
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

    PHOTO {
        bigint id PK
        bigint materiel_id FK
        text cle_objet
        timestamptz cree_le
    }

    SIGNALEMENT {
        bigint id PK
        bigint auteur_id FK
        text cible_type
        bigint cible_id
        text motif
        text statut
        timestamptz cree_le
    }

    JOURNAL_AUDIT {
        bigint id PK
        bigint acteur_id FK
        text action
        text cible_type
        bigint cible_id
        jsonb details
        timestamptz cree_le
    }
```

**Note.** `SIGNALEMENT.cible_id` et `JOURNAL_AUDIT.cible_id` sont des
références polymorphes : elles ne peuvent pas être une clé étrangère unique.
On les protège par un contrôle applicatif et un test.

#### MLD et normalisation

Le modèle est en 3NF : le nom du matériel et l'email du membre ne sont pas
répétés dans `emprunt`. On garde des clés de substitution `id`, avec des
contraintes d'unicité sur les données naturelles (`email`). *Proposé, à valider
par le décideur.*

#### MPD PostgreSQL (extrait)

Le MPD simplifié de 03 ne connaissait que trois statuts. Le dossier complet
ajoute le cycle « en attente → accepté/refusé ». C'est une évolution proposée,
à valider par le décideur. Une demande en attente **bloque les dates** ; elle doit
donc expirer au bout d'un délai à décider (Q-05), sinon elle gêne les autres
voisins.

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE membre (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nom        TEXT   NOT NULL CHECK (length(trim(nom)) > 0),
    email      TEXT   NOT NULL UNIQUE,
    statut     TEXT   NOT NULL DEFAULT 'actif'
                      CHECK (statut IN ('actif', 'suspendu')),
    cree_le    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE materiel (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    proprietaire_id  BIGINT NOT NULL REFERENCES membre (id),
    nom              TEXT   NOT NULL CHECK (length(trim(nom)) > 0),
    etat             TEXT   NOT NULL CHECK (etat IN ('neuf', 'bon', 'use')),
    cree_le          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE emprunt (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    materiel_id       BIGINT NOT NULL REFERENCES materiel (id),
    emprunteur_id     BIGINT NOT NULL REFERENCES membre (id),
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

CREATE INDEX idx_emprunt_emprunteur ON emprunt (emprunteur_id);
CREATE INDEX idx_emprunt_materiel   ON emprunt (materiel_id);
CREATE INDEX idx_materiel_proprio   ON materiel (proprietaire_id);
```

Le MPD complet ajoute les tables `photo`, `signalement` et `journal_audit`.
L'extrait se concentre sur les tables qui portent les règles de prêt.

**Pourquoi cette contrainte d'exclusion ?** Un `UNIQUE` simple sur
`materiel_id` interdirait tout nouvel emprunt, même passé. L'exclusion dit :
« pour le même matériel, deux périodes actives ne peuvent pas se chevaucher ».
Une demande en attente compte comme active : elle réserve les dates le temps
que le prêteur réponde. Elle est plus juste pour un calendrier de prêt que le
simple index partiel de 03. Elle nécessite l'extension `btree_gist`. *Proposé,
à valider par le décideur.* Voir la documentation PostgreSQL sur les contraintes et
les contraintes d'exclusion.

#### Ce que la base protège (et ce qu'elle ne protège pas)

| Règle | Protection |
|---|---|
| RG-01 propriétaire unique | `proprietaire_id NOT NULL REFERENCES membre` |
| RG-03 pas de chevauchement | contrainte `EXCLUDE` |
| RG-04 dates cohérentes | `CHECK (retour_prevu_le > debut_le)` |
| RG-02 pas son propre matériel | contrôle applicatif + test (un `CHECK` ne lit pas une autre table) |
| RG-05 pas de réouverture | contrôle applicatif (machine à états) |
| RG-06 compte suspendu | contrôle applicatif + test |
| RG-07 seul le propriétaire décide | autorisation applicative + test |
| RG-08 action tracée | écriture dans `journal_audit` dans la même transaction |

### 6.4 UML et C4 (04)

#### Cas d'utilisation

```mermaid
flowchart LR
    V["Visiteur"] --> UC1["Créer un compte"]
    M["Membre"] --> UC2["Publier un matériel"]
    M --> UC3["Demander un prêt"]
    M --> UC4["Accepter ou refuser"]
    M --> UC5["Déclarer le retour"]
    M --> UC6["Signaler un abus"]
    MOD["Modérateur"] --> UC7["Suspendre un compte"]
    MOD --> UC8["Masquer une annonce"]
    UC3 -.->|"include"| UC9["Vérifier la disponibilité"]
    UC4 -.->|"include"| UC10["Vérifier le propriétaire"]
```

#### Diagramme de classes (domaine)

```mermaid
classDiagram
    class Membre {
      +id
      +email
      +nom
      +statut
      +peutEmprunter()
    }
    class Materiel {
      +id
      +nom
      +etat
      +proprietaireId
    }
    class Emprunt {
      +id
      +debutLe
      +retourPrevuLe
      +retourneLe
      +statut
      +accepter(membreId)
      +refuser(membreId)
      +declarerRetour(membreId)
      +chevauche(autre)
    }
    Membre "1" --> "0..*" Materiel : possède
    Membre "1" --> "0..*" Emprunt : emprunte
    Materiel "1" --> "0..*" Emprunt : concerne
```

#### Séquence — cas heureux

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant DB as PostgreSQL
    E->>API: POST /emprunts {materiel_id, debut, retour}
    API->>API: valider le corps et le jeton
    API->>S: demanderEmprunt(...)
    S->>DB: SELECT matériel + emprunts actifs
    DB-->>S: matériel libre
    S->>DB: INSERT emprunt (en_attente)
    DB-->>S: ok
    S-->>API: emprunt créé
    API-->>E: 201 Created
```

#### Séquence — cas d'erreur (chevauchement)

```mermaid
sequenceDiagram
    autonumber
    actor E as Emprunteur
    participant API as API NestJS
    participant S as Service Emprunt
    participant DB as PostgreSQL
    E->>API: POST /emprunts {dates déjà prises}
    API->>S: demanderEmprunt(...)
    S->>DB: INSERT emprunt
    DB-->>S: violation pas_de_chevauchement
    S-->>API: conflit de dates
    API-->>E: 409 Conflict + problem+json
```

#### États d'un emprunt

```mermaid
stateDiagram-v2
    [*] --> en_attente
    en_attente --> accepte: prêteur accepte
    en_attente --> refuse: prêteur refuse
    en_attente --> annule: emprunteur annule
    accepte --> en_cours: début du prêt
    accepte --> annule: annulation avant début
    en_cours --> termine: retour déclaré
    en_cours --> litige: signalement
    litige --> termine: résolution
    refuse --> [*]
    annule --> [*]
    termine --> [*]
```

**Règle.** Une transition non dessinée est interdite. Par exemple, `termine` ne
revient jamais à `en_cours`.

#### Activité — traiter une demande

```mermaid
flowchart TD
    A["Demande reçue"] --> B{"Corps valide ?"}
    B -->|non| E1["400"]
    B -->|oui| C{"Compte actif ?"}
    C -->|non| E2["403"]
    C -->|oui| D{"Propriétaire du matériel ?"}
    D -->|oui| E3["409 : on n'emprunte pas son bien"]
    D -->|non| F{"Dates libres ?"}
    F -->|non| E4["409 : conflit"]
    F -->|oui| G["Créer en_attente"]
    G --> H["201"]
```

#### C4 — contexte

```mermaid
C4Context
    title Contexte — Prêt de matériel entre voisins
    Person(visiteur, "Visiteur", "Consulte et crée un compte")
    Person(membre, "Membre", "Prête et emprunte")
    Person(moderateur, "Modérateur", "Traite les abus")
    System(app, "Prêt de matériel", "Catalogue, demandes, prêts")
    System_Ext(mail, "Service email", "Envoie les notifications")
    System_Ext(obj, "Stockage objet", "Stocke les photos")
    Rel(visiteur, app, "Utilise", "HTTPS")
    Rel(membre, app, "Utilise", "HTTPS")
    Rel(moderateur, app, "Administre", "HTTPS")
    Rel(app, mail, "Envoie", "SMTP ou API")
    Rel(app, obj, "Stocke et lit", "HTTPS")
```

#### C4 — conteneurs

```mermaid
C4Container
    title Conteneurs — Prêt de matériel entre voisins
    Person(membre, "Membre", "Prêteur ou emprunteur")
    Container(proxy, "Reverse proxy", "TLS", "Terminaison TLS")
    Container(api, "API", "NestJS", "Expose les routes HTTP")
    ContainerDb(db, "Base", "PostgreSQL", "Données métier")
    Container(obj, "Stockage objet", "S3 compatible", "Photos")
    Container(mail, "Email", "Service externe", "Notifications")
    Rel(membre, proxy, "Appelle", "HTTPS")
    Rel(proxy, api, "Transmet", "HTTP")
    Rel(api, db, "Lit et écrit", "SQL")
    Rel(api, obj, "Lit et écrit", "HTTPS")
    Rel(api, mail, "Envoie", "SMTP ou API")
```

#### C4 — composants de l'API

```mermaid
C4Component
    title Composants — API NestJS
    Container_Boundary(api, "API NestJS") {
        Component(ctrl, "Contrôleurs", "NestJS", "HTTP, validation, statut")
        Component(app, "Services applicatifs", "NestJS", "Cas d'usage, transactions")
        Component(dom, "Domaine", "TypeScript", "Règles et invariants")
        Component(repo, "Repositories", "TypeORM", "Persistance")
        Component(sec, "Auth et autorisation", "NestJS", "Session, rôles, objets")
        Component(obs, "Observabilité", "OpenTelemetry", "Logs, métriques, traces")
    }
    Rel(ctrl, app, "Appelle")
    Rel(app, dom, "Utilise")
    Rel(app, repo, "Utilise")
    Rel(ctrl, sec, "Vérifie")
    Rel(app, obs, "Trace")
    Rel(repo, obs, "Mesure")
```

#### Déploiement

```mermaid
flowchart LR
    U["Clients"] -->|"HTTPS"| P["Reverse proxy<br/>TLS"]
    P --> API["API NestJS<br/>(conteneur)"]
    API --> DB[("PostgreSQL")]
    API --> OBJ[("Stockage objet<br/>photos")]
    API --> MAIL["Service email"]
    DB -->|"sauvegarde"| BKP[("Sauvegarde<br/>hors machine")]
```

### 6.5 DDD et event storming (05)

#### Langage ubiquitaire

| Terme | Définition | Contexte |
|---|---|---|
| Membre | Personne inscrite, propriétaire ou emprunteur | Identité |
| Matériel | Objet publié par un membre | Catalogue |
| Emprunt | Réservation d'un matériel sur une période | Emprunt |
| Demande | Emprunt au statut `en_attente` | Emprunt |
| Retour | Déclaration qui clôture un emprunt | Emprunt |
| Signalement | Plainte d'un membre | Modération |
| Suspension | Blocage temporaire d'un compte | Modération |
| Notification | Message envoyé à un membre | Notifications |

#### Sous-domaines

| Sous-domaine | Type | Pourquoi |
|---|---|---|
| Emprunt | cœur | la valeur du produit : prêter sans double réservation |
| Catalogue | cœur | la qualité du catalogue fait la confiance |
| Identité | soutien | nécessaire mais standard |
| Modération | soutien | nécessaire à la confiance |
| Notifications | générique | problème déjà résolu par un service de courriel |

#### Agrégats et invariants

| Agrégat | Invariants | Protection |
|---|---|---|
| Emprunt | dates cohérentes ; pas de chevauchement actif ; transitions valides | `CHECK`, `EXCLUDE`, domaine |
| Matériel | un propriétaire ; état valide ; nom non vide | `NOT NULL`, `CHECK` |
| Membre | email unique ; statut valide | `UNIQUE`, `CHECK` |
| Signalement | motif non vide ; statut valide | `CHECK` |

#### Commandes et événements

| Commande | Acteur | Agrégat | Événement |
|---|---|---|---|
| `CreerCompte` | Visiteur | Membre | `CompteCree` |
| `PublierMateriel` | Membre | Materiel | `MaterielPublie` |
| `DemanderEmprunt` | Emprunteur | Emprunt | `EmpruntDemande` |
| `AccepterEmprunt` | Prêteur | Emprunt | `EmpruntAccepte` |
| `RefuserEmprunt` | Prêteur | Emprunt | `EmpruntRefuse` |
| `DeclarerRetour` | Emprunteur | Emprunt | `MaterielRetourne` |
| `Signaler` | Membre | Signalement | `AbusSignale` |
| `SuspendreMembre` | Modérateur | Membre | `MembreSuspendu` |

#### Context map

```mermaid
flowchart LR
    ID["Identité"] -->|"client confirmé"| CAT["Catalogue"]
    ID -->|"client confirmé"| EMP["Emprunt"]
    CAT -->|"matériel et propriétaire"| EMP
    EMP -->|"événements"| NOT["Notifications"]
    MOD["Modération"] -->|"suspension"| ID
    MOD -->|"masquage"| CAT
    EMP -.->|"signalement"| MOD
```

**Règle.** Un contexte ne lit pas les tables d'un autre contexte. Il appelle
son interface ou réagit à un événement. *Proposé, à valider par le décideur.*

### 6.6 Choix de la base (06)

| Donnée | Lecture | Écriture | Transaction | Volume | Rétention |
|---|---|---|---|---|---|
| Membre | par id, par email | création, mise à jour | oui (unicité) | faible | tant que le compte existe |
| Matériel | par id, par propriétaire, recherche | création, mise à jour | oui | moyen | tant que publié |
| Emprunt | par id, par membre, par matériel, par dates | création, transition | oui (pas de chevauchement) | moyen | `[à décider]` |
| Photo | par matériel | ajout, suppression | non | moyen | tant que l'annonce existe |
| Signalement | par statut | création, traitement | oui | faible | `[à décider]` |
| Journal d'audit | par date, par cible | ajout seul | non | élevé | `[à décider]` |

**Décision proposée.**

| Donnée | Famille | Justification | Statut |
|---|---|---|---|
| Membre, Matériel, Emprunt | relationnelle (PostgreSQL) | contraintes fortes, transactions, jointures | proposé, à valider par le décideur |
| Photos | stockage objet | fichiers, pas de requête relationnelle | proposé, à valider par le décideur |
| Sessions / cache | clé-valeur (Redis) plus tard | seulement après mesure | proposé, à valider par le décideur |
| Audit | relationnelle d'abord | volume faible au début | proposé, à valider par le décideur |
| Recherche sémantique | aucune au démarrage | le besoin n'est pas prouvé | proposé, à valider par le décideur |

**Ce qu'on refuse au démarrage** : base document (données reliées et
transactionnelles), base graphe (pas de parcours profond), base colonnes (volume
non mesuré), base vectorielle (pas de besoin prouvé). Ces refus sont révisables
après mesure.

### 6.7 Sécurité dès la conception (07)

#### Actifs

- comptes, mots de passe hachés, sessions ;
- nom, email, téléphone éventuel des membres ;
- photos et descriptions du matériel ;
- historique des emprunts ;
- signalements et journal d'audit ;
- secrets (clé de session, accès base, accès stockage, accès email).

#### Frontières de confiance

1. Internet → reverse proxy.
2. Reverse proxy → API.
3. API → PostgreSQL.
4. API → stockage objet.
5. API → service email.
6. Espace membre → espace modérateur.

#### Menaces STRIDE (extrait)

| Élément | Usurpation | Altération | Répudiation | Divulgation | Déni | Élévation |
|---|---|---|---|---|---|---|
| Connexion | vol de mot de passe | formulaire modifié | « ce n'est pas moi » | message trop bavard | bourrage d'identifiants | compte membre utilisé comme modérateur |
| Emprunt | faux membre | dates modifiées | retour contesté | lecture des emprunts d'un autre | réservation abusive | changement de propriétaire |
| Photos | téléversement anonyme | image remplacée | — | photo privée exposée | fichier géant | exécution via un fichier |
| Modération | vol de session | rôle changé | action non tracée | export massif | saturation | accès à toutes les données |

#### Réponses proposées

- mots de passe hachés avec Argon2id, paramètres revus ;
- session côté serveur, cookie `HttpOnly`, `Secure`, `SameSite` ;
- limitation des tentatives de connexion ;
- autorisation **objet par objet** : un membre ne lit que ses emprunts ;
- validation de la taille et du type des fichiers, stockage hors du code ;
- noms de fichiers non contrôlés par l'utilisateur ;
- journal d'audit horodaté pour les actions sensibles ;
- messages d'erreur génériques côté client, détail dans les logs internes ;
- en-têtes de sécurité et TLS ;
- secrets hors du dépôt, dans des variables d'environnement ou un coffre.

*Proposé, à valider par le décideur.*

#### Correspondance OWASP

| Risque (Top 10:2025) | Réponse dans ce projet |
|---|---|
| A01 Broken Access Control | autorisation objet par objet, tests 403 |
| A02 Security Misconfiguration | configuration par défaut sûre, revue de production |
| A03 Software Supply Chain Failures | versions verrouillées, audit des dépendances |
| A04 Cryptographic Failures | TLS, Argon2id, pas de crypto maison |
| A05 Injection | requêtes paramétrées, validation, pas de SQL concaténé |
| A06 Insecure Design | ce dossier : menaces, règles, scénarios d'abus |
| A07 Authentication Failures | Argon2id, limitation, session sûre |
| A08 Integrity Failures | dépendances et artefacts vérifiés |
| A09 Logging and Alerting Failures | journal d'audit, métriques, alertes |
| A10 Mishandling of Exceptional Conditions | erreurs propres, tests négatifs |

#### API Security Top 10:2023 (extrait)

| Risque | Réponse |
|---|---|
| API1 Broken Object Level Authorization | vérifier l'appartenance à chaque `GET/PATCH/DELETE` |
| API2 Broken Authentication | session, limitation, pas de jeton dans l'URL |
| API3 Broken Object Property Level Authorization | DTO de sortie explicites, pas d'objet brut |
| API4 Unrestricted Resource Consumption | limites de taille, pagination, quotas |
| API5 Broken Function Level Authorization | rôle vérifié sur les routes de modération |
| API6 Sensitive Business Flows | limiter les créations et les demandes |
| API9 Improper Inventory Management | `openapi.yaml` à jour, pas de route cachée |
| API10 Unsafe Consumption of APIs | valider les réponses du service email et du stockage |

#### Données personnelles

| Donnée | Finalité | Base | Conservation | Accès |
|---|---|---|---|---|
| email | compte et contact | exécution du service | tant que le compte existe | membre, modérateur sur motif |
| nom affiché | identifier le prêteur | exécution du service | tant que le compte existe | membres |
| téléphone (facultatif) | organiser le prêt | consentement | `[à décider]` | propriétaire et emprunteur |
| historique d'emprunt | preuve du prêt | exécution du service | `[à décider]` | membres concernés |
| journal d'audit | sécurité | intérêt légitime | `[à décider]` | modérateur, administrateur |
| logs techniques | exploitation | intérêt légitime | `[à décider]` | exploitation |

**Règles.** Minimiser, limiter la durée, permettre l'export et la suppression,
ne pas logger de donnée sensible. Les durées exactes seront décidées avec le
porteur du projet et le conseil compétent. *Proposé, à valider par le décideur.*

### 6.8 Architecture et hébergement (08)

#### Caractéristiques qualité dominantes

| Caractéristique | Pourquoi | Cible |
|---|---|---|
| Sécurité | données personnelles et confiance | ASVS niveau 2 |
| Fiabilité des règles | pas de double prêt | contrainte + tests |
| Simplicité d'exploitation | petite équipe | un déploiement |
| Coût maîtrisé | budget limité | `[à chiffrer]` |
| Évolutivité | croissance inconnue | mesurer avant d'ajouter |

#### Décision d'architecture

```mermaid
flowchart LR
    U["Clients"] -->|"HTTPS"| RP["Reverse proxy TLS"]
    RP --> API["Monolithe modulaire NestJS"]
    API --> PG[("PostgreSQL")]
    API --> S3[("Stockage objet")]
    API --> MAIL["Email"]
    PG --> BK[("Sauvegarde externe")]
```

- **Monolithe modulaire** NestJS, modules `identite`, `catalogue`, `emprunt`,
  `moderation`, `notifications`.
- **PostgreSQL** sur la même machine au démarrage, ou base managée si le budget
  le permet.
- **Stockage objet** pour les photos, pas le disque de l'API.
- **Sauvegarde quotidienne** hors machine, restauration testée.
- **TLS** via un reverse proxy.
- **Supervision simple** : disponibilité, erreurs, latence, espace disque.

**Ce qu'on refuse pour l'instant** : microservices, Kubernetes, multi-région,
base graphe ou vectorielle, engagement long. Chaque refus a une condition de
réévaluation.

#### Coûts (méthode, pas chiffres)

On ne recopie pas un prix d'appel. On construit un tableau :

| Poste | Unité | Prix unitaire | Quantité | Total mensuel |
|---|---|---|---|---|
| machine | mois | `[à remplir]` | 1 | `[à calculer]` |
| sauvegarde | Go/mois | `[à remplir]` | `[à mesurer]` | `[à calculer]` |
| trafic sortant | Go | `[à remplir]` | `[à mesurer]` | `[à calculer]` |
| domaine | an | `[à remplir]` | 1 | `[à calculer]` |
| email | mois | `[à remplir]` | 1 | `[à calculer]` |

**Règle.** On utilise le prix de renouvellement, pas le prix de la première
année. On ajoute le coût humain d'exploitation.

#### ADR proposés

```markdown
# ADR-0001 — Monolithe modulaire sur une machine, sauvegarde externe

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]

## Contexte
Petite équipe, charge faible, plusieurs modules métier, budget limité.

## Décision
Un seul déploiement NestJS, modules aux frontières explicites, PostgreSQL,
photos en stockage objet, sauvegarde quotidienne hors machine.

## Alternatives considérées
1. Microservices — coût d'exploitation et transactions distribuées non justifiés.
2. PaaS complet — plus simple mais plus cher au démarrage.
3. Kubernetes — surdimensionné pour un seul service.

## Conséquences
- **Positives** : simplicité, transactions locales, coût faible.
- **Négatives** : point unique, scaling manuel, un déploiement pour tous.
- **Actions** : tester la restauration, surveiller la charge, réévaluer après mesure.
```

```markdown
# ADR-0002 — PostgreSQL pour les données métier

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]

## Contexte
Données reliées (membre, matériel, emprunt), contraintes fortes, besoin de
transactions et de jointures.

## Décision
PostgreSQL, avec clés étrangères, `CHECK` et contrainte d'exclusion pour le
chevauchement des emprunts.

## Alternatives considérées
1. Base document — pas de contraintes relationnelles fortes.
2. Base clé-valeur — pas de requêtes relationnelles.
3. Base graphe — aucun parcours profond dans le besoin.

## Conséquences
- **Positives** : intégrité, transactions, écosystème mature.
- **Négatives** : migrations à gérer, schéma à faire évoluer.
- **Actions** : versionner les migrations, tester le rejeu.
```

```markdown
# ADR-0003 — Session serveur et cookie sûr

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]

## Contexte
API HTTP, besoin d'authentification simple, pas d'application mobile native au
démarrage.

## Décision
Session côté serveur, identifiant aléatoire, cookie `HttpOnly`, `Secure`,
`SameSite`, expiration et rotation après connexion.

## Alternatives considérées
1. JWT sans état — pratique mais révocation et rotation plus délicates.
2. Basic auth — inadapté à une session utilisateur.
3. Clé d'API — pas adaptée à des membres.

## Conséquences
- **Positives** : révocation simple, pas de jeton lisible côté client.
- **Négatives** : stockage de session à prévoir, scaling à traiter plus tard.
- **Actions** : limiter les tentatives, journaliser les connexions échouées.
```

```markdown
# ADR-0004 — Photos dans un stockage objet

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]

## Contexte
Photos facultatives, taille variable, besoin de servir des fichiers sans bloquer
l'API.

## Décision
Stockage objet compatible S3, clé générée côté serveur, types et tailles
validés, suppression à la suppression de l'annonce.

## Alternatives considérées
1. Disque de l'API — sauvegarde et montée en charge plus difficiles.
2. Base de données — coût et mauvaise usage pour des fichiers.
3. Service tiers propriétaire — dépendance et coût à évaluer.

## Conséquences
- **Positives** : séparation des fichiers et des données, sauvegarde dédiée.
- **Négatives** : un service de plus à configurer et à surveiller.
- **Actions** : politique de rétention, contrôle des types, test de suppression.
```

#### Index des ADR

| ADR | Décision | Statut |
|---|---|---|
| ADR-0001 | monolithe modulaire sur une machine, sauvegarde externe | proposé, à valider par le décideur |
| ADR-0002 | PostgreSQL pour les données métier | proposé, à valider par le décideur |
| ADR-0003 | session serveur et cookie sûr | proposé, à valider par le décideur |
| ADR-0004 | photos dans un stockage objet | proposé, à valider par le décideur |

**Règle.** Un ADR remplacé n'est jamais supprimé : on écrit un nouvel ADR qui
référence l'ancien.

### 6.9 Organisation et tests (09)

#### Épopées

| Épopée | Valeur |
|---|---|
| Comptes | permettre à un voisin de s'inscrire et de se connecter |
| Catalogue | publier et consulter le matériel |
| Emprunts | demander, accepter, rendre |
| Modération | signaler et traiter un abus |

#### Stories (extrait)

| ID | Story | Estimation (fourchette) |
|---|---|---|
| S-01 | Créer un compte | 3 à 5 |
| S-02 | Se connecter | 3 à 5 |
| S-03 | Publier un matériel | 5 à 8 |
| S-04 | Demander un emprunt | 5 à 8 |
| S-05 | Accepter un emprunt | 3 à 5 |
| S-06 | Déclarer le retour | 2 à 3 |
| S-07 | Suspendre un compte | 2 à 3 |

**Note.** Ce sont des ordres de grandeur relatifs, pas des heures promises. La
vélocité réelle sera mesurée après les premières itérations.

#### Tranches verticales

| Story | Route | Service | Donnée | Test | Valeur visible |
|---|---|---|---|---|---|
| S-01 | `POST /membres` | Identité | `membre` | e2e | compte créé |
| S-03 | `POST /materiels` | Catalogue | `materiel`, `photo` | e2e | annonce publiée |
| S-04 | `POST /emprunts` | Emprunt | `emprunt` | e2e + intégration | dates réservées |
| S-05 | `POST /emprunts/{id}/acceptation` | Emprunt | `emprunt` | e2e | prêt accepté |
| S-06 | `POST /emprunts/{id}/retour` | Emprunt | `emprunt` | e2e | prêt clôturé |
| S-07 | `POST /moderation/membres/{id}/suspension` | Modération | `membre`, `journal_audit` | e2e | compte suspendu |

#### Stratégie de tests

| Niveau | Ce qu'on teste | Outil | Commande |
|---|---|---|---|
| Unitaire | invariants d'emprunt, transitions | Vitest | `npm test` |
| Intégration | repositories, contraintes SQL | base de test | `npm run test:integration` |
| Contrat | conformité OpenAPI | linter | `npm run lint:api` |
| E2E API | routes, validation, auth, erreurs | supertest | `npm run test:e2e` |
| Sécurité | accès croisé, rôle, entrées | tests | `npm run test:security` |
| Charge | lecture et écriture | k6 | `k6 run k6/...` |

#### Cas négatifs obligatoires

| ID | Cas | Attendu |
|---|---|---|
| N-01 | sans session | 401 |
| N-02 | rôle insuffisant | 403 |
| N-03 | emprunt d'un autre membre | 403 ou 404 |
| N-04 | corps invalide | 400 |
| N-05 | email en doublon | 409 |
| N-06 | chevauchement de dates | 409 |
| N-07 | fichier trop lourd | 413 ou 400 |
| N-08 | compte suspendu | 403 |
| N-09 | erreur interne | 500 sans détail |
| N-10 | rejeu d'une création avec la même clé | même réponse, pas de doublon |

#### Definition of Done

```markdown
# Definition of Done — Prêt de matériel

Une story est terminée quand :

## Code
- [ ] Le code est relu.
- [ ] Aucun secret n'est ajouté au dépôt.
- [ ] Aucune dépendance inutile n'est ajoutée.

## Tests
- [ ] Les tests unitaires couvrent la règle métier.
- [ ] Les tests d'intégration couvrent la base si nécessaire.
- [ ] Les tests e2e couvrent le cas heureux et un cas d'erreur.
- [ ] Les tests passent en local et en CI.

## Contrat et données
- [ ] `openapi.yaml` est à jour.
- [ ] La migration est versionnée et réversible.
- [ ] Les index nécessaires existent.

## Sécurité
- [ ] L'autorisation est testée, y compris en négatif.
- [ ] Les entrées sont validées.
- [ ] Les erreurs ne révèlent pas de détail interne.
- [ ] Aucune vulnérabilité critique connue dans les dépendances.

## Exploitation
- [ ] Les logs utiles sont ajoutés, sans donnée sensible.
- [ ] Les métriques ou alertes nécessaires existent.
- [ ] La configuration est documentée.
- [ ] La sauvegarde ou la reprise est vérifiée si nécessaire.

## Produit
- [ ] Les critères d'acceptation sont démontrés.
- [ ] La documentation est mise à jour si nécessaire.
- [ ] La story est déployable sans travail manuel caché.
```

### 6.10 Contrat d'API (extrait OpenAPI 3.1)

L'extrait ci-dessous montre les routes structurantes. Le contrat complet ajoute
les routes de session (`POST /sessions`, `DELETE /sessions`), la lecture d'un
matériel (`GET /materiels/{id}`), le refus, le retour, le signalement et la
modération. Chaque route doit avoir au moins un cas heureux et un cas d'erreur.

```yaml
openapi: 3.1.0
info:
  title: "Prêt de matériel entre voisins"
  version: "0.1.0"
  description: "API de catalogue et de prêt de matériel entre voisins."
servers:
  - url: "http://localhost:3000"
    description: "Développement"

paths:
  /sante:
    get:
      summary: "Vérifier que l'API répond"
      responses:
        "200":
          description: "OK"
          content:
            application/json:
              schema:
                type: object
                required: ["statut"]
                properties:
                  statut:
                    type: string
                    const: "ok"

  /membres:
    post:
      summary: "Créer un compte"
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/MembreInput"
      responses:
        "201":
          description: "Compte créé"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Membre"
        "400":
          $ref: "#/components/responses/Problem"
        "409":
          $ref: "#/components/responses/Problem"

  /materiels:
    get:
      summary: "Lister les matériels"
      parameters:
        - name: "page"
          in: "query"
          schema: { type: "integer", minimum: 1, default: 1 }
        - name: "limit"
          in: "query"
          schema: { type: "integer", minimum: 1, maximum: 100, default: 20 }
        - name: "disponible_de"
          in: "query"
          schema: { type: "string", format: "date" }
        - name: "disponible_jusqua"
          in: "query"
          schema: { type: "string", format: "date" }
      responses:
        "200":
          description: "Liste paginée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/MaterielPage"
        "400":
          $ref: "#/components/responses/Problem"
    post:
      summary: "Publier un matériel"
      security:
        - sessionAuth: []
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/MaterielInput"
      responses:
        "201":
          description: "Matériel publié"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Materiel"
        "400":
          $ref: "#/components/responses/Problem"
        "401":
          $ref: "#/components/responses/Problem"

  /emprunts:
    post:
      summary: "Demander un prêt"
      security:
        - sessionAuth: []
      parameters:
        - name: "Idempotency-Key"
          in: "header"
          required: false
          schema: { type: "string" }
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: "#/components/schemas/EmpruntInput"
      responses:
        "201":
          description: "Demande créée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Emprunt"
        "400":
          $ref: "#/components/responses/Problem"
        "401":
          $ref: "#/components/responses/Problem"
        "403":
          $ref: "#/components/responses/Problem"
        "409":
          $ref: "#/components/responses/Problem"

  /emprunts/{id}/acceptation:
    post:
      summary: "Accepter une demande"
      security:
        - sessionAuth: []
      parameters:
        - name: "id"
          in: "path"
          required: true
          schema: { type: "integer" }
      responses:
        "200":
          description: "Demande acceptée"
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/Emprunt"
        "401":
          $ref: "#/components/responses/Problem"
        "403":
          $ref: "#/components/responses/Problem"
        "404":
          $ref: "#/components/responses/Problem"
        "409":
          $ref: "#/components/responses/Problem"

components:
  securitySchemes:
    sessionAuth:
      type: "apiKey"
      in: "cookie"
      name: "session"

  schemas:
    Membre:
      type: object
      required: ["id", "email", "nom", "statut", "cree_le"]
      properties:
        id: { type: "integer" }
        email: { type: "string", format: "email" }
        nom: { type: "string" }
        statut: { type: "string", enum: ["actif", "suspendu"] }
        cree_le: { type: "string", format: "date-time" }

    MembreInput:
      type: object
      required: ["email", "nom", "mot_de_passe"]
      properties:
        email: { type: "string", format: "email", maxLength: 254 }
        nom: { type: "string", minLength: 1, maxLength: 120 }
        mot_de_passe: { type: "string", minLength: 12, maxLength: 200 }

    Materiel:
      type: object
      required: ["id", "nom", "etat", "proprietaire_id", "cree_le"]
      properties:
        id: { type: "integer" }
        nom: { type: "string" }
        etat: { type: "string", enum: ["neuf", "bon", "use"] }
        proprietaire_id: { type: "integer" }
        cree_le: { type: "string", format: "date-time" }

    MaterielInput:
      type: object
      required: ["nom", "etat"]
      properties:
        nom: { type: "string", minLength: 1, maxLength: 120 }
        etat: { type: "string", enum: ["neuf", "bon", "use"] }

    MaterielPage:
      type: object
      required: ["items", "page", "limit", "total"]
      properties:
        items:
          type: array
          items: { $ref: "#/components/schemas/Materiel" }
        page: { type: "integer" }
        limit: { type: "integer" }
        total: { type: "integer" }

    Emprunt:
      type: object
      required: ["id", "materiel_id", "emprunteur_id", "debut_le", "retour_prevu_le", "statut"]
      properties:
        id: { type: "integer" }
        materiel_id: { type: "integer" }
        emprunteur_id: { type: "integer" }
        debut_le: { type: "string", format: "date" }
        retour_prevu_le: { type: "string", format: "date" }
        retourne_le: { type: ["string", "null"], format: "date" }
        statut:
          type: "string"
          enum: ["en_attente", "accepte", "refuse", "annule", "en_cours", "termine", "litige"]

    EmpruntInput:
      type: object
      required: ["materiel_id", "debut_le", "retour_prevu_le"]
      properties:
        materiel_id: { type: "integer" }
        debut_le: { type: "string", format: "date" }
        retour_prevu_le: { type: "string", format: "date" }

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
      description: "Erreur au format RFC 9457"
      content:
        application/problem+json:
          schema:
            $ref: "#/components/schemas/Problem"
```

**Règle.** Chaque route a au moins un cas heureux et un cas d'erreur. Les
erreurs utilisent toujours `application/problem+json`. Les dates d'API suivent
le format `date` (jour) ou `date-time` (RFC 3339) selon le besoin.

### 6.11 Observabilité (étape 9 de METHODE.md)

#### Logs

| Champ | Exemple | Rôle |
|---|---|---|
| `timestamp` | `2026-01-10T09:15:00Z` | date et heure |
| `level` | `info` | gravité |
| `request_id` | `req_...` | corrélation |
| `route` | `POST /emprunts` | route appelée |
| `status` | `201` | code HTTP |
| `duration_ms` | `[mesuré]` | durée |
| `acteur_id` | `[id]` | acteur, si autorisé |

**Interdit dans les logs** : mot de passe, jeton de session, contenu de photo,
données personnelles inutiles.

#### Métriques

| Métrique | Type | Labels | Alerte |
|---|---|---|---|
| `http_requests_total` | compteur | route, status | taux 5xx `[à définir]` |
| `http_request_duration_seconds` | histogramme | route | p95 `[à définir]` |
| `db_pool_connections` | jauge | — | `[à définir]` |
| `emprunts_crees_total` | compteur | statut | — |
| `journal_audit_retard_secondes` | jauge | — | `[à définir]` |

**Aucun seuil n'est inventé.** On fixe les seuils après la baseline, pendant
l'étape 10.

#### Traces

- OpenTelemetry pour les traces.
- Un `trace_id` par requête, propagé aux appels base et stockage.
- Les erreurs sont marquées dans le span.
- On ne met jamais de donnée personnelle dans un attribut de span.

#### Alertes minimales

| Alerte | Condition | Action |
|---|---|---|
| Erreurs élevées | taux 5xx au-dessus du seuil | logs + traces |
| Latence élevée | p95 au-dessus du seuil | profil + requêtes lentes |
| Sauvegarde échouée | aucune sauvegarde récente | vérifier et relancer |
| Espace disque | seuil bas | nettoyer ou agrandir |
| File d'audit en retard | écriture bloquée | vérifier la transaction |

### 6.12 Montée en charge (étape 10 de METHODE.md)

#### Mesures de départ

| Scénario | RPS | p50 | p95 | p99 | Erreurs | CPU | Mémoire | Connexions DB |
|---|---|---|---|---|---|---|---|---|
| lecture catalogue | `[à mesurer]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |
| création d'emprunt | `[à mesurer]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` | `[ ]` |

**Règle.** On ne remplit pas ce tableau avec des chiffres supposés. On le
remplit après le premier test de charge, avec la machine réelle.

#### Ordre des leviers

1. mesurer ;
2. corriger requêtes et index ;
3. ajouter un cache seulement si une lecture répétée le justifie ;
4. passer en asynchrone les tâches lentes (email) ;
5. ajouter des réplicas si l'API est sans état ;
6. partitionner ou découper seulement si les données ou la charge l'exigent.

#### Décision actuelle

- **On garde** : un seul déploiement, PostgreSQL, stockage objet.
- **On refuse** : microservices, Kubernetes, multi-région, cache au démarrage.
- **On surveille** : latence de création d'emprunt, taille des photos, coût de
  sauvegarde.
- **On réévalue** : après la baseline et après chaque incident.

### 6.13 Matrice de traçabilité finale

| Besoin | Exigence | Règle | Story | Critère | Test | Décision |
|---|---|---|---|---|---|---|
| suivre les prêts | F-05 | RG-03, RG-04 | US-03 | AC-02, AC-03, AC-04 | e2e + intégration | ADR-0002 |
| garder le contrôle | F-06 | RG-07 | US-04 | AC-05, AC-06 | e2e | ADR-0001 |
| clôturer un prêt | F-07 | RG-05 | US-05 | AC-07 | e2e | ADR-0002 |
| gérer un abus | F-08, F-09 | RG-08 | US-06, US-07 | AC-08 | e2e | ADR-0001 |
| protéger les comptes | F-01, F-02 | RG-06 | US-01 | AC-01, AC-09 | e2e + sécurité | ADR-0003 |
| protéger les photos | F-03 | — | US-02 | AC-10 | e2e + sécurité | ADR-0004 |

**Trous à surveiller** : toute ligne sans test ou sans décision doit être
justifiée.

### 6.14 Lecture du dossier sans le code

Une personne qui n'a jamais vu le projet doit pouvoir répondre à ces questions
en lisant seulement le dossier :

1. Qui utilise le système, et qu'a-t-il le droit de faire ?
2. Que se passe-t-il quand deux membres veulent le même matériel aux mêmes
   dates ?
3. Où sont stockées les données, et quelles contraintes les protègent ?
4. Quelles sont les routes, et quel format d'erreur revient ?
5. Quelles décisions ont été prises, et lesquelles ont été refusées ?
6. Quelles données personnelles sont conservées, et pourquoi ?
7. Comment sait-on que le système fonctionne en production ?
8. Que fait-on si la charge augmente ?

Si une réponse manque, le dossier n'est pas complet.

### 6.15 Ce que le chapitre B01 reprend

Le chapitre **B01** n'a pas à réinventer la conception : il reprend ce dossier
et le transforme en plan de réalisation. Il garde en priorité :

| Élément du dossier | Usage en B01 |
|---|---|
| Fiche projet et périmètre | annoncer ce que le projet B fait et ne fait pas |
| `F-xx`, `RG-xx`, `US-xx`, `AC-xx` | découper les premières tranches verticales |
| MCD, MLD, MPD | écrire les migrations et les entités |
| Séquences et états | guider les services et les tests |
| ADR-0001 à ADR-0004 | justifier les choix dans le code |
| `openapi.yaml` | servir de contrat aux tests e2e |
| Stratégie de tests et DoD | définir ce qui est « terminé » |
| `SOURCES.md` | retrouver les références sans les inventer |

**Règle.** Si B01 doit s'écarter d'une décision de ce dossier, il écrit un
nouvel ADR qui explique pourquoi. Il ne modifie pas silencieusement le dossier.

---

## 7. Erreurs fréquentes dans un dossier de conception

| Symptôme | Cause probable | Correction |
|---|---|---|
| Le dossier est une liste de documents sans lien | pas d'identifiants communs | utiliser `F`, `RG`, `US`, `AC` partout |
| Deux documents se contredisent | pas de contrôle de cohérence | passer la matrice de traçabilité |
| Des chiffres apparaissent sans source | on a voulu rassurer | marquer « hypothèse » ou « à mesurer » |
| Une décision est présentée comme acquise | on a oublié le statut | écrire « proposé, à valider par le décideur » |
| Le modèle de données ignore une règle | on a codé la règle seulement dans la tête | ajouter une contrainte ou un test |
| L'API n'a pas de cas d'erreur | on a décrit le chemin heureux | ajouter `400`, `401`, `403`, `404`, `409` |
| La sécurité arrive à la fin | on l'a traitée comme une annexe | appliquer STRIDE et ASVS dès 07 |
| Les données personnelles s'accumulent | pas de finalité ni de durée | tableau de minimisation et rétention |
| L'architecture est choisie par mode | pas de mesure ni de contrainte | revenir au monolithe, mesurer |
| Les tests sont abstraits | pas de Given/When/Then | écrire des critères observables |
| Le dossier ne tient pas sans le code | il manque des décisions | compléter les ADR et les règles |
| Aucun nom de ville ni de pays | règle non respectée | anonymiser les exemples |

---

## 8. Exercice

### Énoncé

Reprends le fil rouge, mais change un acteur et une règle. Par exemple :
ajoute un **responsable d'atelier** qui peut réserver un matériel pour un
groupe, ou impose qu'un emprunt dure au maximum une durée à décider. Puis
produis un dossier complet qui reste cohérent :

1. fiche projet ;
2. étude préalable courte ;
3. cahier des charges avec au moins huit exigences, six règles et six stories ;
4. modèle de données avec MCD, MLD et MPD ;
5. cas d'usage, deux séquences (heureuse et erreur), états d'un emprunt ;
6. sous-domaines, agrégats et événements ;
7. choix de base justifié ;
8. modèle de menaces et tableau de données personnelles ;
9. architecture et deux ADR ;
10. backlog, DoD et matrice de tests ;
11. contrat OpenAPI avec un cas d'erreur par route ;
12. plan d'observabilité et de montée en charge.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucun chiffre inventé : « hypothèse » ou « à mesurer ».
- [ ] Chaque décision est « proposée, à valider par le décideur ».
- [ ] Chaque règle a une protection (contrainte ou test).
- [ ] Chaque route a un cas heureux et un cas d'erreur.
- [ ] Chaque besoin a une story et un test.

### Indice

Commence par la règle nouvelle. Si tu ajoutes une durée maximale, tu dois
modifier : le cahier des charges (`RG-xx`), le `CHECK` ou le test, le critère
d'acceptation, le diagramme d'états et la matrice de traçabilité. C'est ce
travail de propagation qui rend un dossier cohérent.

### Correction — extrait

```markdown
## Règle ajoutée
- RG-09 : un emprunt ne peut pas dépasser la durée maximale fixée par la
  configuration. Protection : contrôle applicatif + test, car la valeur peut
  changer sans migration.

## Impacts
- F-05 : la demande vérifie la durée.
- US-03 : critère AC-11 « durée trop longue → 400 ».
- Emprunt (domaine) : invariant `duree <= dureeMax`.
- Test : unitaire sur l'invariant, e2e sur la route.
- Documentation : question ouverte Q-05 « quelle durée maximale ? ».
```

### Ce que l'exercice apprend

Un dossier de conception n'est pas une collection de fichiers : c'est un
**réseau de décisions qui se répondent**. Changer une règle oblige à toucher
plusieurs documents. La matrice de traçabilité est ce qui rend ces impacts
visibles avant le code.

---

## 9. Checklist de sortie

- [ ] La fiche projet tient en une page.
- [ ] L'étude préalable cite au moins trois alternatives, dont « ne rien faire ».
- [ ] Chaque acteur a des droits et des interdits.
- [ ] Chaque exigence a un identifiant, une priorité et un critère.
- [ ] Chaque règle de gestion a une protection ou un test.
- [ ] Chaque exigence non fonctionnelle a une cible et une mesure.
- [ ] Les cibles non mesurées sont marquées « à définir ».
- [ ] Le dictionnaire de données, le MCD, le MLD et le MPD sont cohérents.
- [ ] Chaque relation du diagramme ER a une clé étrangère réelle.
- [ ] Les diagrammes UML et C4 répondent chacun à une question.
- [ ] Chaque flux critique a un cas d'erreur.
- [ ] Les sous-domaines, agrégats et événements sont nommés.
- [ ] Le choix de base est justifié par les profils d'accès.
- [ ] Le modèle de menaces couvre les actifs et les frontières.
- [ ] Les données personnelles ont une finalité et une durée (ou « à décider »).
- [ ] L'architecture et l'hébergement sont justifiés, avec des refus écrits.
- [ ] Chaque décision structurante a un ADR.
- [ ] Le backlog contient des tranches verticales.
- [ ] Les estimations sont des fourchettes.
- [ ] La stratégie de tests couvre plusieurs niveaux et les cas négatifs.
- [ ] La Definition of Done est courte et vérifiable.
- [ ] Le contrat OpenAPI a un cas heureux et un cas d'erreur par route.
- [ ] Les erreurs utilisent `application/problem+json`.
- [ ] Les logs, métriques et traces sont prévus, sans donnée sensible.
- [ ] La montée en charge commence par une mesure.
- [ ] La matrice de traçabilité ne contient pas de trou non justifié.
- [ ] Aucune décision n'est présentée comme déjà prise.
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 10. Sources

Les liens complets et les dates de vérification sont dans
[`SOURCES.md`](SOURCES.md). Sources principales utilisées par ce module :

- **ISO/IEC/IEEE 29148:2018** — ingénierie des exigences.
  <https://www.iso.org/standard/72089.html>. Structure et qualité des exigences.
- **ISO/IEC 25010:2023** — modèle de qualité du produit.
  <https://www.iso.org/standard/78176.html>. Exigences non fonctionnelles.
- **ISO 31000:2018** — management du risque.
  <https://www.iso.org/standard/31000>. Registre et traitement des risques.
- **ISO 8601-1:2019** — représentation des dates et heures.
  <https://www.iso.org/standard/70907.html>. Format des dates.
- **RFC 3339** — *Date and Time on the Internet: Timestamps*, juillet 2002.
  <https://www.rfc-editor.org/rfc/rfc3339.html>. Format `date-time` des API.
- **RFC 9110** — *HTTP Semantics*, juin 2022.
  <https://www.rfc-editor.org/rfc/rfc9110.html>. Méthodes et codes HTTP.
- **RFC 9457** — *Problem Details for HTTP APIs*, juillet 2023.
  <https://www.rfc-editor.org/rfc/rfc9457.html>. Format stable des erreurs.
- **OpenAPI Specification v3.1.0** — <https://spec.openapis.org/oas/v3.1.0.html>.
  Contrat d'API.
- **PostgreSQL 19 — Constraints** —
  <https://www.postgresql.org/docs/current/ddl-constraints.html>. `CHECK`,
  `UNIQUE`, clés étrangères, contraintes d'exclusion.
- **OWASP ASVS 5.0.0** — <https://asvs.owasp.org/>. Vérifications de sécurité.
- **OWASP Top 10:2025** — <https://owasp.org/Top10/>. Risques web.
- **OWASP API Security Top 10:2023** —
  <https://owasp.org/API-Security/editions/2023/en/0x11-t10>. Risques propres
  aux API.
- **OWASP Cheat Sheet Series** — <https://cheatsheetseries.owasp.org/>.
  Stockage des mots de passe, sessions, gestion des secrets.
- **NIST SP 800-63B-4** — authentification et gestion des authentificateurs.
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>. Politique de mots de passe
  et d'authentification.
- **Règlement (UE) 2016/679 (RGPD)** —
  <https://eur-lex.europa.eu/eli/reg/2016/679/oj>. Données personnelles.
- **CNIL — principes et durées de conservation** —
  <https://www.cnil.fr/fr/comprendre-le-rgpd/les-six-grands-principes-du-rgpd> et
  <https://www.cnil.fr/fr/les-durees-de-conservation-des-donnees>. Méthode de
  minimisation et de rétention.
- **Eric Evans** — *Domain-Driven Design*, Addison-Wesley, 2003.
  <https://openlibrary.org/isbn/9780321125217>. Langage ubiquitaire, agrégats,
  contextes.
- **Vlad Khononov** — *Learning Domain-Driven Design*, O'Reilly, 2021.
  <https://openlibrary.org/isbn/9781098100131>. Sous-domaines et frontières.
- **Alberto Brandolini** — *Introducing EventStorming*.
  <https://www.eventstorming.com/book/>. Atelier et ligne du temps.
- **Simon Brown** — *The C4 model for visualising software architecture*.
  <https://c4model.com/>. Contexte, conteneurs, composants.
- **Martin Fowler** — *Monolith First*.
  <https://martinfowler.com/bliki/MonolithFirst.html>. Pourquoi commencer
  simple.
- **Martin Fowler** — *Test Pyramid*.
  <https://martinfowler.com/bliki/TestPyramid.html>. Niveaux de test.
- **The Twelve-Factor App** — <https://12factor.net/>. Configuration,
  processus, logs, parité dev/prod.
- **Google SRE Book** — <https://sre.google/sre-book/table-of-contents/>.
  SLI/SLO, alerting, incidents.
- **Grafana k6** — <https://grafana.com/docs/k6/latest/>. Tests de charge.
- **OpenTelemetry** — <https://opentelemetry.io/docs/>. Traces, métriques,
  logs.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [09 — Organisation : agile, découpage, estimation, stratégie de tests, définition de « terminé »](09-organisation-tests.md) · **Étape suivante :** [Guide du bloc Exercices](../exercices/GUIDE.md)
<!-- parcours-nav-footer:end -->
