# 09 — Organisation : agile, découpage, estimation, stratégie de tests, définition de « terminé »

<!-- parcours-nav:start -->
> **Tu es ici : étape 14 sur 47 du parcours.** Bloc : Conception, fiche 09.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 02, 07, 08 · **Livrable** : un plan de
> travail et une stratégie de tests, copiés depuis
> `modeles/09-organisation-tests.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] expliquer les valeurs et principes **agiles** sans les confondre avec une
      méthode ;
- [ ] choisir entre **Scrum**, **Kanban** et un simple flux tiré ;
- [ ] découper un besoin en **tranches verticales** livrables ;
- [ ] écrire une **user story** avec des critères d'acceptation ;
- [ ] **estimer** en relatif, avec une fourchette et des hypothèses ;
- [ ] construire une **stratégie de tests** proportionnée au risque ;
- [ ] écrire une **définition de « terminé »** vérifiable ;
- [ ] suivre le **flux** sans transformer les indicateurs en objectifs ;
- [ ] animer les rituels utiles et supprimer les autres.

**Pourquoi ce module existe.** Un backend qui tient techniquement peut échouer
parce qu'il est mal découpé, mal estimé, mal testé ou jamais vraiment terminé.
L'organisation n'est pas de la paperasse : c'est ce qui permet de livrer par
petits pas, de détecter tôt et de garder un rythme soutenable. Ce module donne
des outils simples, utilisables par une personne seule ou par une petite équipe.

**Ce que l'on ne fait pas encore.** On ne met pas en place un outil de gestion
de projet, on ne certifie personne, et on n'impose pas Scrum. On écrit un plan
de travail et une stratégie de tests **adaptés au projet**.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Agile** | Un ensemble de valeurs et de principes pour livrer par petits pas et s'adapter. |
| **Scrum** | Un cadre léger avec des rôles, des événements, des artefacts et des règles. |
| **Kanban** | Une méthode de flux : visualiser le travail et limiter ce qui est en cours. |
| **Backlog** | La liste ordonnée de ce qui pourrait être fait. |
| **Épopée (epic)** | Un gros besoin que l'on ne peut pas livrer d'un coup. |
| **User story** | Un besoin décrit du point de vue d'un utilisateur, avec une valeur. |
| **Critère d'acceptation** | Ce qui doit être vrai pour considérer la story acceptée. |
| **Tranche verticale** | Un morceau qui traverse toutes les couches et livre une valeur visible. |
| **INVEST** | Indépendante, négociable, utile, estimable, petite, testable. |
| **Story point** | Une unité relative d'effort, de complexité et d'incertitude. |
| **Vélocité** | La quantité de travail terminée par itération, utilisée pour planifier. |
| **Burnedown** | Un graphique du travail restant dans le temps. |
| **WIP** | *Work In Progress* : le travail commencé mais pas terminé. |
| **Lead time** | Le temps entre la demande et la livraison. |
| **Cycle time** | Le temps entre le début du travail et la fin. |
| **Débit (throughput)** | Le nombre d'éléments terminés par période. |
| **Spike** | Une exploration limitée pour réduire une incertitude. |
| **Definition of Done (DoD)** | La liste des conditions pour qu'un incrément soit vraiment terminé. |
| **Definition of Ready (DoR)** | Les conditions pour qu'une story soit prête à être prise. |
| **Test unitaire** | Un test rapide sur une petite unité de code, sans base ni réseau. |
| **Test d'intégration** | Un test qui vérifie plusieurs composants ensemble, souvent avec une vraie base. |
| **Test e2e** | Un test qui traverse l'application comme un utilisateur ou un client. |
| **Test de contrat** | Un test qui vérifie qu'un client et un serveur respectent le même contrat. |
| **Test de charge** | Un test qui mesure le comportement sous un volume donné. |
| **Test flaky** | Un test qui passe ou échoue sans changement de code. |
| **Pyramide des tests** | Un modèle qui recommande beaucoup de tests rapides et peu de tests lents. |
| **Rétrospective** | Une réunion pour améliorer la façon de travailler. |

---

## 3. Agile : les valeurs avant les rituels

### 3.1 Les quatre valeurs

Le *Manifeste pour le développement logiciel agile* (2001) propose quatre
préférences :

| On préfère | À |
|---|---|
| Les individus et leurs interactions | les processus et les outils |
| Un logiciel qui fonctionne | une documentation exhaustive |
| La collaboration avec le client | la négociation d'un contrat |
| L'adaptation au changement | le suivi rigide d'un plan |

**Attention.** « À droite » ne veut pas dire « inutile ». La documentation, le
contrat et le plan restent utiles. On leur préfère simplement les éléments de
gauche quand il faut choisir.

### 3.2 Les douze principes, en pratique

On retient surtout :

- livrer tôt et souvent ;
- accueillir le changement ;
- travailler ensemble au quotidien ;
- livrer du logiciel qui fonctionne comme mesure du progrès ;
- garder un rythme soutenable ;
- viser l'excellence technique ;
- faire simple ;
- réfléchir régulièrement et s'améliorer.

### 3.3 Scrum, Kanban, ou flux simple

| Approche | Idée | Quand elle aide | Quand elle gêne |
|---|---|---|---|
| **Scrum** | itérations courtes, rôles, événements, incrément | besoin évolutif, petite équipe (moins de dix personnes), retour régulier | très petite équipe, travail très interruptif, rituels vides |
| **Kanban** | visualiser le flux, limiter le WIP | support, maintenance, flux continu | besoin de rythme et d'objectif court |
| **Flux simple** | une liste, une limite, une revue | personne seule, projet court | plusieurs équipes, besoin de coordination |
| **Cycle en V** | phases séquentielles, validation finale | contraintes réglementaires fortes, besoin stable | besoin qui change vite |

**Règle.** Une méthode n'est pas un objectif. Si les rituels ne produisent pas
de décision ou de retour utile, on les supprime ou on les change.

**Anti-patterns.**

- la vélocité utilisée comme note de performance ;
- les story points comparés entre équipes ;
- le daily qui devient un rapport au chef ;
- la rétrospective sans action ;
- le « agile » sans livraison ;
- le backlog qui grossit sans priorisation ;
- le WIP illimité.

---

## 4. Découper le travail

### 4.1 La hiérarchie

```mermaid
flowchart TD
    V["Vision<br/>pourquoi le produit existe"] --> E["Épopée<br/>gros besoin"]
    E --> F["Fonctionnalité<br/>comportement attendu"]
    F --> S["User story<br/>valeur pour un acteur"]
    S --> T["Tâche<br/>travail technique"]
    S --> A["Critères<br/>d'acceptation"]
```

**Règle.** Une story doit pouvoir être **terminée dans une itération courte**.
Si elle ne tient pas, on la découpe.

### 4.2 La tranche verticale

Une tranche verticale traverse toutes les couches et livre une valeur visible.

```mermaid
flowchart LR
    subgraph H["Découpage horizontal (à éviter)"]
        H1["Toutes les tables"] --> H2["Tous les services"] --> H3["Toutes les routes"]
    end
    subgraph V["Tranche verticale (à préférer)"]
        V1["Une route"] --> V2["Un service"] --> V3["Une table"] --> V4["Un test"] --> V5["Valeur visible"]
    end
```

**Exemple.** « Créer un emprunt » est une tranche verticale : route, validation,
service, table, test e2e. « Créer toutes les tables » n'est pas une tranche
verticale : cela ne livre rien de visible.

### 4.3 Écrire une user story

Format simple :

```text
En tant que [acteur],
je veux [action],
afin de [valeur].
```

**Exemple.**

```text
En tant que membre,
je veux demander un matériel sur des dates précises,
afin de savoir s'il est disponible avant de me déplacer.
```

**Critères d'acceptation.**

```text
Étant donné un matériel disponible,
quand je demande un emprunt sur des dates libres,
alors l'emprunt est créé et le matériel n'est plus proposé sur ces dates.

Étant donné un matériel déjà emprunté sur ces dates,
quand je demande un emprunt,
alors la demande est refusée avec un conflit explicite.
```

### 4.4 INVEST

| Lettre | Critère | Question |
|---|---|---|
| **I** | Indépendante | Peut-on la livrer sans dépendre d'une autre story ? |
| **N** | Négociable | Les détails peuvent-ils être discutés ? |
| **V** | Utile | Apporte-t-elle une valeur à un acteur ? |
| **E** | Estimable | Peut-on en donner une fourchette ? |
| **S** | Petite | Tient-elle dans une itération ? |
| **T** | Testable | Peut-on écrire un test qui prouve qu'elle est finie ? |

### 4.5 Techniques de découpage

| Technique | Exemple |
|---|---|
| Par étape du flux | créer → consulter → modifier → annuler |
| Par règle métier | emprunt simple → emprunt avec conflit → emprunt avec extension |
| Par variation de données | un type de matériel → plusieurs types |
| Par critère d'acceptation | cas heureux → cas d'erreur → cas limite |
| Par acteur | membre → modérateur → administrateur |
| Par interface | API d'abord → notification ensuite |

**Piège.** Découper par couche technique (« la base », « les services », « les
routes ») crée des stories qui ne se voient pas et qui ne se terminent jamais.

---

## 5. Estimer

### 5.1 Estimer en relatif

On ne prédit pas des heures exactes sur un besoin flou. On compare des stories
entre elles.

**Méthodes.**

| Méthode | Comment | Quand |
|---|---|---|
| **Story points** | échelle relative (1, 2, 3, 5, 8, 13…) | équipe, backlog régulier |
| **Tailles de t-shirt** | XS, S, M, L, XL | estimation rapide |
| **Jours idéaux** | temps sans interruption | petite équipe, besoin concret |
| **Planning poker** | chacun propose, on discute les écarts | éviter l'ancrage |
| **Trois points** | optimiste, probable, pessimiste | besoin d'une fourchette |

**Règle.** Un story point n'est pas une heure. Il mélange effort, complexité,
incertitude et dépendances. On ne le compare pas entre équipes.

### 5.2 La fourchette, pas le chiffre unique

```mermaid
flowchart LR
    A["Besoin flou"] --> B["Fourchette large"]
    B --> C["Spike ou clarification"]
    C --> D["Fourchette plus étroite"]
    D --> E["Engagement de l'itération"]
```

**Formule simple à trois points.**

- Optimiste : `O`
- Probable : `P`
- Pessimiste : `Pe`
- Estimation : `(O + 4P + Pe) ÷ 6`

**Exemple.** O = 2, P = 4, Pe = 8 → (2 + 16 + 8) ÷ 6 = **4,3**. On arrondit à
une fourchette « 4 à 5 », pas à « 4,33 ».

### 5.3 Vélocité et capacité

- **Vélocité** = travail terminé par itération, mesuré après coup.
- **Capacité** = temps réellement disponible dans l'itération (congés,
  réunions, support).
- **Engagement** = ce que l'équipe pense pouvoir terminer, pas ce qu'on lui
  impose.

**Piège.** Utiliser la vélocité comme objectif pousse à gonfler les estimations.
Elle sert à **planifier**, pas à **juger**.

### 5.4 Les spikes

Un **spike** est une exploration limitée dans le temps pour réduire une
incertitude : vérifier une API, mesurer une latence, tester une bibliothèque.
Un spike produit une **réponse**, pas une fonctionnalité. On le time-boxe.

---

## 6. Suivre le flux

| Indicateur | Ce qu'il mesure | Ce qu'il ne faut pas en faire |
|---|---|---|
| **Lead time** | demande → livraison | un objectif individuel |
| **Cycle time** | début → fin | une comparaison entre personnes |
| **Débit** | éléments terminés par période | une pression à produire plus |
| **WIP** | travail en cours | un concours de colonnes |
| **Taux d'échec** | défauts après livraison | une chasse au coupable |
| **Temps de revue** | attente avant retour | un indicateur isolé |

**Règle.** Un indicateur sert à **poser une question**, pas à **fermer un
débat**. On regarde les tendances, pas un chiffre isolé.

### 6.1 Limiter le WIP

Trop de travail commencé = rien de terminé. Une limite simple :

- une personne : 1 à 2 sujets en cours ;
- petite équipe : 3 à 5 stories en cours ;
- une colonne « en revue » limitée aussi.

**Quand une colonne est pleine, on aide à la vider au lieu de commencer autre
chose.**

---

## 7. Stratégie de tests

### 7.1 La pyramide, et ses variantes

La pyramide des tests, popularisée par Mike Cohn et détaillée par Ham Vocke,
recommande :

- beaucoup de tests **unitaires**, rapides et précis ;
- quelques tests d'**intégration** ;
- très peu de tests **e2e**, lents et fragiles.

```mermaid
flowchart TD
    E2E["E2E<br/>peu, lents, fragiles"]
    INT["Intégration<br/>quelques-uns, vraie base"]
    UNIT["Unitaires<br/>beaucoup, rapides"]
    UNIT --> INT --> E2E
```

**Nuance.** La pyramide n'est pas une loi. Le *Testing Trophy* ou le *honeycomb*
conviennent mieux à certains systèmes. Ce qui compte :

1. tester à plusieurs niveaux ;
2. plus le niveau est haut, moins il y a de tests ;
3. pousser chaque vérification au niveau le plus bas possible.

### 7.2 Les niveaux et ce qu'ils prouvent

| Niveau | Ce qu'on teste | Ce que cela prouve | Coût |
|---|---|---|---|
| **Unitaire** | règle métier, calcul, invariant | la logique est correcte | faible |
| **Intégration** | repository + vraie base | la persistance et les contraintes tiennent | moyen |
| **Contrat** | client et serveur respectent le contrat | pas de rupture d'API | moyen |
| **E2E API** | route, validation, auth, erreurs | le parcours réel fonctionne | élevé |
| **E2E interface** | parcours utilisateur | l'expérience fonctionne | très élevé |
| **Charge** | débit, latence, saturation | le système tient la charge visée | élevé |
| **Sécurité** | accès, rôles, injections | les contrôles résistent | moyen |

**Règle.** Un test e2e qui échoue ne dit pas **où** est le bug. On ajoute un
test unitaire ou d'intégration pour isoler la cause.

### 7.3 Tester par le risque

Tous les chemins ne méritent pas le même effort. On priorise :

| Risque | Exemple | Effort de test |
|---|---|---|
| **Élevé** | paiement, droit d'accès, suppression | unitaire + intégration + e2e + revue |
| **Moyen** | création d'un emprunt | unitaire + e2e |
| **Faible** | liste de référence | unitaire ou intégration |

**Source.** L'ISO/IEC/IEEE 29119 décrit une approche de test fondée sur le
risque : on concentre l'effort sur ce qui compte.

### 7.4 Les tests à ne pas oublier

- **Cas d'erreur** : 400, 401, 403, 404, 409, 422, 500.
- **Cas limites** : vide, très long, caractères spéciaux, doublon.
- **Autorisation** : un membre ne lit pas l'objet d'un autre.
- **Idempotence** : un rejeu ne crée pas de doublon.
- **Concurrence** : deux demandes simultanées sur le même matériel.
- **Temps** : expiration, fuseaux, dates limites.
- **Fichiers** : type, taille, nom, contenu.
- **Secrets** : aucun secret dans les logs ni dans le dépôt.

### 7.5 Tests fragiles et CI

Un test **flaky** est un test qui échoue sans changement de code. Il détruit la
confiance. On le corrige ou on le retire, on ne l'ignore pas.

**Règles CI.**

- tests unitaires à chaque push ;
- tests d'intégration avec une vraie base ;
- tests e2e sur les parcours critiques ;
- analyse des dépendances ;
- build reproductible ;
- aucun test ignoré sans ticket et date.

```mermaid
flowchart LR
    A["Commit"] --> B["Lint"]
    B --> C["Tests unitaires"]
    C --> D["Tests integration"]
    D --> E["Tests e2e"]
    E --> F["Build"]
    F --> G["Artefact"]
```

---

## 8. Definition of Done

### 8.1 Ce que c'est

La *Definition of Done* est une description formelle de l'état d'un incrément
quand il atteint les critères de qualité du produit. Dans Scrum 2020, elle est
créée par l'équipe et s'applique à l'incrément. Une story qui ne la respecte pas
n'est pas terminée : elle retourne au backlog.

**DoD ≠ critères d'acceptation.**

- Les **critères d'acceptation** disent ce que **cette story** doit faire.
- La **DoD** dit ce que **tout** incrément doit respecter (qualité, tests,
  documentation, sécurité, déploiement).

### 8.2 Exemple de DoD

```markdown
# Definition of Done — [projet]

Une story est terminée quand :

## Code
- [ ] Le code est relu par une autre personne (ou auto-relu à froid si solo).
- [ ] Le code respecte le style du projet.
- [ ] Aucun secret n'est ajouté au dépôt.
- [ ] Aucune dépendance inutile n'est ajoutée.

## Tests
- [ ] Les tests unitaires couvrent la règle métier.
- [ ] Les tests d'intégration couvrent la base si nécessaire.
- [ ] Les tests e2e couvrent le cas heureux et au moins un cas d'erreur.
- [ ] Les tests passent en local et en CI.
- [ ] Aucun test ignoré sans ticket et date.

## Contrat et données
- [ ] Le contrat OpenAPI est à jour.
- [ ] La migration est versionnée et réversible.
- [ ] Les index nécessaires existent.

## Sécurité
- [ ] L'autorisation est vérifiée, y compris en négatif.
- [ ] Les entrées sont validées.
- [ ] Les erreurs ne révèlent pas de détail interne.
- [ ] Les dépendances ne présentent pas de vulnérabilité critique connue.

## Exploitation
- [ ] Les logs utiles sont ajoutés, sans donnée sensible.
- [ ] Les métriques ou alertes nécessaires existent.
- [ ] La configuration est documentée.
- [ ] La sauvegarde ou la reprise est vérifiée si la story la touche.

## Produit
- [ ] Les critères d'acceptation sont démontrés.
- [ ] La documentation utilisateur est mise à jour si nécessaire.
- [ ] La story est déployable sans travail manuel caché.
```

### 8.3 Definition of Ready

Une story est **prête** quand :

- [ ] l'acteur et la valeur sont clairs ;
- [ ] les critères d'acceptation existent ;
- [ ] les dépendances sont identifiées ;
- [ ] les questions bloquantes sont levées ;
- [ ] la story est assez petite ;
- [ ] la maquette ou le contrat est disponible si nécessaire.

**Piège.** Une DoD trop longue ne sera jamais respectée. Commence par cinq
lignes, ajoute seulement ce qui évite un vrai problème.

---

## 9. Les rituels utiles

| Rituel | Question | Durée | Sortie |
|---|---|---|---|
| **Raffinage** | Que faut-il clarifier ? | 30 à 60 min | stories prêtes |
| **Planification** | Que peut-on terminer ? | 30 à 60 min | objectif et engagement |
| **Daily** | Qu'est-ce qui bloque ? | 10 à 15 min | obstacles levés |
| **Revue** | Qu'est-ce qui est démontrable ? | 30 à 60 min | retour |
| **Rétrospective** | Qu'est-ce qu'on change ? | 30 à 45 min | 1 à 3 actions |
| **Revue de code** | Est-ce sûr et lisible ? | selon taille | merge ou corrections |

**Règle.** Chaque rituel doit produire une **décision** ou un **artefact**. Sinon,
il devient une réunion de plus.

### 9.1 Mesurer sans nuire

| Question | Indicateur | Usage |
|---|---|---|
| Livre-t-on ? | débit | tendance |
| Combien de temps attend-on ? | lead time | goulot |
| Les défauts arrivent-ils tard ? | défauts échappés | qualité |
| Les tests sont-ils fiables ? | taux de flaky | confiance |
| Les incidents se répètent-ils ? | actions de postmortem | apprentissage |

**Ne jamais** utiliser un indicateur pour classer des personnes.

---

## 10. Exemple complet — le fil rouge

### 10.1 Épopées

| Épopée | Valeur |
|---|---|
| Comptes | permettre à un voisin de s'inscrire et de se connecter |
| Matériel | publier et consulter du matériel à prêter |
| Emprunts | demander, accepter, rendre |
| Modération | signaler et traiter un abus |

### 10.2 Stories (extrait)

| ID | Story | Critères d'acceptation | Estimation |
|---|---|---|---|
| S-01 | En tant que visiteur, je veux créer un compte | email valide, mot de passe solide, doublon refusé | 3 |
| S-02 | En tant que membre, je veux me connecter | succès, échec, limitation de tentatives | 3 |
| S-03 | En tant que membre, je veux publier un matériel | titre, description, photo, propriétaire | 5 |
| S-04 | En tant que membre, je veux demander un emprunt | dates, disponibilité, conflit refusé | 5 |
| S-05 | En tant que modérateur, je veux masquer une annonce | droit vérifié, journalisé | 2 |

### 10.3 Plan de tests (extrait)

| Niveau | Ce qu'on teste | Exemple |
|---|---|---|
| Unitaire | règle de disponibilité | deux emprunts ne se chevauchent pas |
| Intégration | contrainte d'unicité | email en doublon refusé |
| Contrat | route d'emprunt | réponse conforme à OpenAPI |
| E2E | connexion | 200, 401, 429 |
| E2E | emprunt | 201, 409 |
| Sécurité | accès croisé | 403 |
| Charge | lecture des annonces | p95 cible |

### 10.4 DoD du projet

On reprend la DoD de la section 8.2, en ajoutant :

- [ ] la story est démontrée avec `curl` ou un test e2e ;
- [ ] le journal d'audit est présent si l'action est sensible ;
- [ ] la donnée personnelle ajoutée est justifiée dans le tableau 07.

### 10.5 Décision proposée

- Scrum allégé pour une petite équipe, avec des itérations d'une à deux
  semaines.
- Kanban si le travail est surtout de la maintenance et des interruptions.
- **Proposé, à valider par le décideur.**

---

## 11. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Stories qui ne finissent jamais | découpage horizontal | tranches verticales |
| Estimations toujours fausses | chiffres uniques, pas de fourchette | estimer en relatif, historiser |
| Vélocité qui gonfle | utilisée comme objectif | planifier, ne pas juger |
| Tests e2e lents et fragiles | trop de tests au sommet | pyramide, plus de tests bas |
| Bug découvert en production | pas de test d'erreur ni de limite | cas négatifs, revue |
| Personne ne sait ce qui est fini | pas de DoD | écrire une DoD courte |
| Rétro sans effet | pas d'action | 1 à 3 actions maximum |
| Daily interminable | statut au lieu de blocage | parler des obstacles |
| Backlog impossible à prioriser | tout est « Must » | MoSCoW, valeur |
| WIP illimité | tout commence, rien ne finit | limite de WIP |
| Tests ignorés | délai, flaky | corriger ou retirer avec ticket |
| Indicateurs utilisés contre les gens | mauvaise lecture | tendance, pas classement |

---

## 12. Exercice

### Énoncé

Reprends le fil rouge. Produis :

1. trois épopées et six stories ;
2. pour chaque story, des critères d'acceptation ;
3. une estimation en story points avec une justification ;
4. un découpage en tranches verticales ;
5. une stratégie de tests par niveau ;
6. cinq tests négatifs ;
7. une Definition of Done en dix lignes maximum ;
8. une Definition of Ready ;
9. trois indicateurs de flux et leur usage ;
10. une rétrospective avec deux actions.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Chaque story a une valeur pour un acteur.
- [ ] Chaque story est testable.
- [ ] Les estimations sont des fourchettes, pas des promesses.
- [ ] La DoD est courte et vérifiable.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».

### Indice

Commence par la story qui donne le plus vite un parcours complet : « créer un
compte puis publier un matériel ». Elle traverse l'authentification, la
validation, la base, les droits et les tests. C'est une bonne première tranche
verticale.

### Correction — extrait

````markdown
## Stories

| ID | Story | Critères | Estimation |
|---|---|---|---|
| S-01 | Créer un compte | email valide, doublon refusé, mot de passe solide | 3 |
| S-02 | Se connecter | succès, échec, limitation | 3 |
| S-03 | Publier un matériel | titre, description, photo, propriétaire | 5 |
| S-04 | Demander un emprunt | dates, disponibilité, conflit | 5 |
| S-05 | Accepter un emprunt | propriétaire seulement, statut | 3 |
| S-06 | Masquer une annonce | modérateur, journal | 2 |

## Tests négatifs

- email en doublon → 409 ;
- mot de passe trop court → 400 ;
- emprunt sur dates déjà prises → 409 ;
- membre qui modifie l'emprunt d'un autre → 403 ;
- fichier trop lourd → 413 ou 400 ;
- route sans jeton → 401.

## DoD (extrait)

- tests unitaires et e2e verts ;
- contrat OpenAPI à jour ;
- autorisation testée en négatif ;
- aucun secret dans le dépôt ;
- logs sans donnée sensible ;
- story démontrée.

## Indicateurs

| Indicateur | Usage |
|---|---|
| Lead time | trouver les attentes |
| Débit | tendance de livraison |
| Taux de flaky | confiance dans les tests |
````

### Ce que l'exercice apprend

Une organisation utile produit des **petites tranches livrables**, des
**estimations honnêtes** et des **preuves de qualité**. La DoD n'est pas une
case à cocher : c'est le contrat de qualité de l'équipe avec elle-même.

---

## 13. Checklist de sortie

- [ ] Les valeurs agiles sont comprises et appliquées sans dogme.
- [ ] La méthode (Scrum, Kanban, flux) est choisie et justifiée.
- [ ] Les épopées et stories sont écrites avec une valeur.
- [ ] Chaque story a des critères d'acceptation.
- [ ] Chaque story est une tranche verticale.
- [ ] Les stories respectent INVEST.
- [ ] Les estimations sont relatives et fournies en fourchette.
- [ ] La vélocité sert à planifier, pas à juger.
- [ ] La stratégie de tests couvre plusieurs niveaux.
- [ ] Les cas d'erreur et d'autorisation sont testés.
- [ ] Les tests fragiles sont traités.
- [ ] La CI exécute lint, tests et build.
- [ ] La Definition of Done est écrite et courte.
- [ ] La Definition of Ready est écrite.
- [ ] Les indicateurs ont un usage défini.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 14. Sources

- **Agile Alliance** — *Manifesto for Agile Software Development* (2001).
  <https://agilealliance.org/agile101/the-agile-manifesto/>. Les quatre valeurs.
- **Agile Alliance** — *12 Principles Behind the Agile Manifesto*.
  <https://agilealliance.org/agile101/12-principles-behind-the-agile-manifesto>.
  Les douze principes.
- **Ken Schwaber et Jeff Sutherland** — *The Scrum Guide*, novembre 2020.
  <https://scrumguides.org/scrum-guide.html>. Rôles, événements, artefacts,
  incrément et Definition of Done.
- **Mike Cohn** — *User Stories Applied: For Agile Software Development*,
  Addison-Wesley, 2004, ISBN 978-0-321-20568-1. Format et usage des stories.
- **Bill Wake** — « INVEST in Good Stories, and SMART Tasks », 17 août 2003.
  <https://xp123.com/invest-in-good-stories-and-smart-tasks/>. Les six critères
  INVEST.
- **Ron Jeffries** — « Essential XP: Card, Conversation, Confirmation ».
  <https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/>.
  Une story est une carte, une conversation et une confirmation.
- **Cucumber** — *Gherkin Reference*.
  <https://cucumber.io/docs/gherkin/reference/>. Syntaxe Given/When/Then et
  exemples exécutables.
- **Agile Business Consortium** — *MoSCoW Prioritization*.
  <https://www.agilebusiness.org/resource/what-is-moscow-prioritization/>.
  Must, Should, Could, Won't.
- **Martin Fowler** — « Test Pyramid », 1er mai 2012.
  <https://martinfowler.com/bliki/TestPyramid.html>. Pyramide et tests de
  service.
- **Ham Vocke / Martin Fowler** — « The Practical Test Pyramid »,
  26 février 2018. <https://martinfowler.com/articles/practical-test-pyramid.html>.
  Mise en pratique, niveaux, tests de contrat, anti-pattern glace.
- **Martin Fowler** — « On the Diverse And Fantastical Shapes of Testing »,
  2 juin 2021. <https://martinfowler.com/articles/2021-test-shapes.html>.
  Pyramide, honeycomb, trophy et limites des catégories.
- **ISO/IEC/IEEE 29119-1:2022** — *Software and systems engineering — Software
  testing — Part 1: General concepts*.
  <https://www.iso.org/standard/81291.html>. Concepts généraux du test.
- **ISO/IEC/IEEE 29119-2:2021** — *Software and systems engineering — Software
  testing — Part 2: Test processes*.
  <https://www.iso.org/standard/79428.html>. Processus de test, approche fondée
  sur le risque.
- **ISO/IEC/IEEE 29119-3:2021** — *Software and systems engineering — Software
  testing — Part 3: Test documentation*.
  <https://www.iso.org/standard/79429.html>. Modèles de documentation de test.
- **NIST** — *SP 800-218, Secure Software Development Framework (SSDF) 1.1*.
  <https://csrc.nist.gov/pubs/sp/800/218/final>. Pratiques de développement sûr
  à intégrer dans le cycle de vie.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [08 — Choisir son architecture et son hébergement : monolithe, modules, services, coûts](08-architecture-hebergement.md) · **Étape suivante :** [10 — Le dossier de conception complet (exemple « Prêt de matériel entre voisins »)](10-dossier-de-conception-complet.md)
<!-- parcours-nav-footer:end -->
