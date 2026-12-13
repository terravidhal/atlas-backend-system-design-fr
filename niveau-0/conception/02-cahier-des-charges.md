# 02 — Cahier des charges : fonctionnel, technique, contraintes, critères d'acceptation, user stories

<!-- parcours-nav:start -->
> **Tu es ici : étape 7 sur 47 du parcours.** Bloc : Conception, fiche 02.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 3 h · **Prérequis** : 01 (étude préalable) · **Livrable** : un cahier des
> charges rempli, copié depuis `modeles/02-cahier-des-charges.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] distinguer une **exigence fonctionnelle**, une **règle de gestion**, une **exigence
      non fonctionnelle** et une **contrainte** ;
- [ ] écrire une exigence **testable**, avec un identifiant stable ;
- [ ] rédiger des **user stories** utiles, au format « En tant que… je veux… afin de… » ;
- [ ] écrire des **critères d'acceptation** vérifiables ;
- [ ] prioriser avec **MoSCoW** ;
- [ ] construire une **matrice de traçabilité** entre le besoin, l'exigence, la story et le
      test.

**Pourquoi ce module existe.** L'étude préalable dit *pourquoi* faire le projet. Le cahier
des charges dit *quoi* faire, *dans quelles limites* et *comment on saura que c'est fait*.
Sans ce document, chacun imagine une version différente du produit, et les désaccords
apparaissent au moment du code, quand ils coûtent le plus cher.

**Ce que l'on ne fait pas encore.** On ne modélise pas les tables (03), on ne choisit pas
la base (06) et on n'écrit pas le contrat OpenAPI détaillé (méthode, étape 3). Ici, on
décrit le comportement attendu et les critères d'acceptation.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Cahier des charges** | Le document qui décrit ce que le système doit faire, ses limites et ses critères de réussite. |
| **Exigence fonctionnelle** | Une action ou un comportement attendu du système. Exemple : « un membre peut demander un prêt ». |
| **Règle de gestion** | Une règle métier qui s'applique toujours, même hors d'une action précise. Exemple : « un matériel appartient à un seul membre ». |
| **Exigence non fonctionnelle** | Une qualité attendue : performance, disponibilité, sécurité, maintenabilité, accessibilité. |
| **Contrainte** | Une limite imposée : technologie, budget, droit, délai, hébergement, compétence. |
| **User story** | Une phrase courte qui décrit un besoin du point de vue d'un utilisateur, et qui ouvre une conversation. |
| **Critère d'acceptation** | La preuve observable qu'une story est terminée. |
| **MoSCoW** | Une méthode de priorisation en quatre niveaux : Must, Should, Could, Won't. |
| **Traçabilité** | Le lien écrit entre un besoin, une exigence, une story, un critère et un test. |
| **MVP** | La plus petite version qui apporte une valeur réelle et utilisable. |
| **Definition of Done** | La définition commune de « terminé » pour une équipe. |

---

## 3. La chaîne des exigences

```mermaid
flowchart LR
    B["Besoin<br/>(01)"] --> F["Exigence<br/>fonctionnelle F-xx"]
    B --> N["Exigence non<br/>fonctionnelle NF-xx"]
    B --> R["Règle de gestion<br/>RG-xx"]
    F --> U["User story<br/>US-xx"]
    U --> A["Critère<br/>d'acceptation AC-xx"]
    A --> T["Test<br/>automatisé ou manuel"]
    N --> T
    R --> T
    T -.->|"prouve"| B
```

Cette chaîne est la colonne vertébrale du cahier des charges. Si un besoin n'a ni exigence
ni test, il n'est pas pris en charge. Si un test n'est relié à aucun besoin, il vérifie
peut-être quelque chose d'inutile.

---

## 4. La structure du document

Un cahier des charges lisible tient dans cet ordre. Le modèle vide reprend exactement ces
sections.

| Section | Contenu | Question à laquelle elle répond |
|---|---|---|
| 1. Contexte | projet, problème, objectif, périmètre | pourquoi et pour qui ? |
| 2. Acteurs | rôles, droits, interdits | qui fait quoi ? |
| 3. Exigences fonctionnelles | F-xx | que doit faire le système ? |
| 4. Règles de gestion | RG-xx | quelles règles s'appliquent toujours ? |
| 5. Exigences non fonctionnelles | NF-xx | avec quelle qualité ? |
| 6. Exigences techniques | T-xx | avec quelles règles techniques ? |
| 7. Contraintes | C-xx | dans quelles limites ? |
| 8. User stories | US-xx | comment les utilisateurs racontent le besoin ? |
| 9. Critères d'acceptation | AC-xx | comment sait-on que c'est terminé ? |
| 10. Priorisation | MoSCoW | que fait-on d'abord ? |
| 11. Traçabilité | matrice | quel besoin est couvert par quel test ? |
| 12. Hypothèses et questions | H-xx, Q-xx | qu'est-ce qui n'est pas encore prouvé ? |

---

## 5. Écrire une exigence fonctionnelle

### But

Décrire un comportement attendu de façon **testable**. Une exigence qui ne peut pas être
vérifiée est un souhait.

### Le format conseillé

Une exigence contient :

- un **identifiant stable** : `F-01`, `F-02`… ;
- un **acteur** ;
- une **action** ;
- une **condition** ou une **règle** ;
- une **priorité** ;
- un **critère d'acceptation** ou un renvoi vers `AC-xx`.

### Exemples

| ID | Exigence | Acteur | Règle | Priorité |
|---|---|---|---|---|
| F-01 | publier un matériel avec un nom, un état et une photo | prêteur | le matériel a un propriétaire unique | Must |
| F-02 | consulter la liste des matériels disponibles | emprunteur | seuls les matériels disponibles apparaissent | Must |
| F-03 | demander un prêt sur des dates précises | emprunteur | les dates sont obligatoires et cohérentes | Must |
| F-04 | accepter ou refuser une demande | prêteur | seul le propriétaire décide | Must |
| F-05 | marquer un matériel comme rendu | emprunteur | seul l'emprunteur en cours peut le faire | Must |
| F-06 | suspendre un compte | modérateur | un motif est obligatoire | Should |

### Les mots à éviter

- « rapidement » : combien de temps ? mesuré comment ?
- « facile » : pour qui ? selon quel test ?
- « etc. » : une liste ouverte ne se teste pas.
- « gérer » : gérer quoi exactement ? créer, modifier, supprimer, consulter ?

**Règle.** Si tu ne peux pas écrire un test pour vérifier l'exigence, réécris-la.

---

## 6. Écrire une règle de gestion

### But

Une règle de gestion est une vérité du métier qui s'applique quel que soit l'écran ou la
route appelée. Elle doit être écrite une seule fois, puis protégée par une contrainte ou
par un test.

### Exemples

| ID | Règle de gestion | Pourquoi elle existe |
|---|---|---|
| RG-01 | un matériel appartient à un seul membre | éviter les conflits de propriété |
| RG-02 | un membre ne peut pas emprunter son propre matériel | la règle n'a pas de sens métier |
| RG-03 | un matériel ne peut pas avoir deux emprunts en cours | éviter le double prêt |
| RG-04 | la date de retour prévue est postérieure à la date de début | éviter les dates impossibles |
| RG-05 | un emprunt terminé ne peut pas être rouvert | garder un historique fiable |
| RG-06 | un compte suspendu ne peut pas emprunter | appliquer la modération |

### Règle d'or

Chaque règle de gestion doit avoir **deux protections** :

1. une **protection dans les données** quand c'est possible : clé étrangère, contrainte
   d'unicité, contrainte de vérification, index unique partiel ;
2. un **test** qui prouve que la règle est appliquée.

La traduction en contraintes concrètes est le travail de 03. Ici, on écrit la règle en
français, sans jargon technique.

---

## 7. Écrire une exigence non fonctionnelle

### But

Décrire la **qualité** du service, avec une cible et une méthode de mesure. Une exigence
non fonctionnelle sans cible mesurable n'est pas une exigence.

La norme ISO/IEC 25010:2023 propose un modèle de qualité du produit avec neuf
caractéristiques. Pour ce cours, on retient cinq familles utiles :

| Famille | Question | Exemple de cible | Comment mesurer |
|---|---|---|---|
| Performance | le service répond-il assez vite ? | p95 < [valeur] ms | test de charge |
| Disponibilité | le service est-il accessible ? | [valeur] % du temps | supervision |
| Sécurité | les accès et les données sont-ils protégés ? | contrôle d'accès + validation | revue et tests |
| Maintenabilité | peut-on faire évoluer le code ? | modules séparés, tests verts | revue et CI |
| Compatibilité et accessibilité | le service fonctionne-t-il pour tous ? | navigateurs et lecteurs d'écran ciblés | tests manuels et outils |

### Le tableau à produire

| ID | Exigence | Cible | Mesure | Priorité |
|---|---|---|---|---|
| NF-01 | latence des lectures | p95 < [valeur] ms | test de charge | Must |
| NF-02 | disponibilité | [valeur] % | supervision | Should |
| NF-03 | sécurité des mots de passe | hachage adapté | revue de code | Must |
| NF-04 | données personnelles | minimisation | revue | Must |
| NF-05 | sauvegarde restaurable | restauration testée | exercice | Must |

**Piège.** Ne remplis pas `[valeur]` avec un chiffre inventé. La cible se fixe avec toi,
à partir du besoin et de la première mesure. Écris « à définir » tant que la mesure n'a pas
été faite. Une cible proposée doit être marquée « proposé, à valider par le décideur ».

---

## 8. Écrire les exigences techniques

### But

Décrire les règles techniques que la solution doit respecter, sans descendre dans le code.
Une exigence technique est vérifiable : on peut dire si elle est tenue ou non.

### Exigence technique ou contrainte ?

| Type | Sens | Exemple |
|---|---|---|
| **Exigence technique** | un comportement attendu de la solution | « les erreurs utilisent un format stable » |
| **Contrainte** | une limite imposée au projet | « la base doit être PostgreSQL » |

Une contrainte limite les choix. Une exigence technique décrit un résultat à vérifier.
Les deux se complètent, mais ne se mélangent pas.

### Le tableau à produire

| ID | Exigence technique | Critère de vérification | Priorité |
|---|---|---|---|
| T-01 | décrire l'API dans un contrat OpenAPI 3.1 | le fichier passe le linter OpenAPI | Must |
| T-02 | renvoyer les erreurs au format RFC 9457 | test e2e sur chaque cas d'erreur | Must |
| T-03 | valider toutes les entrées | tests sur les champs manquants et invalides | Must |
| T-04 | vérifier l'authentification et les droits | tests sans jeton et avec un rôle insuffisant | Must |
| T-05 | versionner les migrations de base | migration rejouée sur une base vide | Must |
| T-06 | produire des logs structurés avec un identifiant de requête | revue des logs, absence de secret | Should |
| T-07 | exposer une route de santé | la route répond avec un statut explicite | Should |
| T-08 | couvrir le domaine et les routes par des tests | tests unitaires et e2e verts | Must |

### Ce que ces exigences ne sont pas

- Ce ne sont pas des choix de bibliothèque. Sauf contrainte explicite, une exigence
  technique ne dit pas « utiliser tel paquet ».
- Ce ne sont pas des détails d'implémentation. Le contrat OpenAPI et le format d'erreur
  sont des promesses ; la façon de les produire appartient au code.
- Ce ne sont pas des chiffres inventés. Une exigence de performance appartient aux
  exigences non fonctionnelles, avec une cible et une mesure.

**Ces exigences techniques sont proposées, à valider par le décideur.** Le contrat d'API
détaillé est écrit à l'étape 3 de `METHODE.md`.

---

## 9. Écrire les contraintes

### But

Lister ce qui n'est pas négociable. Une contrainte n'est pas une exigence : elle limite
la façon dont on peut répondre au besoin.

| ID | Contrainte | Type | Conséquence |
|---|---|---|---|
| 01 | API HTTP en JSON | technique | le contrat sera décrit en OpenAPI |
| 02 | base relationnelle PostgreSQL | technique | le modèle de 03 devra être relationnel |
| 03 | aucune donnée personnelle inutile | légale | minimisation dès la conception |
| 04 | budget d'hébergement limité | économique | choisir une petite infrastructure |
| 05 | un modérateur bénévole | opérationnelle | prévoir des outils simples |
| 06 | première version en quelques semaines | planning | réduire le périmètre à un MVP |

**À retenir.** Une contrainte se subit, une exigence se discute. Si une contrainte bloque
le projet, il faut la remonter au commanditaire, pas la cacher dans le code.

---

## 10. Écrire des user stories

### Le format

```text
En tant que [acteur],
je veux [action],
afin de [bénéfice].
```

Exemple :

> En tant qu'emprunteur, je veux demander un matériel sur des dates précises, afin de
> réserver son usage sans bloquer le propriétaire.

### Les trois C

Ron Jeffries décrit une user story avec trois parties :

- **Card** : une phrase courte, pas un document complet ;
- **Conversation** : la discussion entre le produit et l'équipe ;
- **Confirmation** : les exemples ou tests qui prouvent que c'est fait.

### INVEST

Bill Wake propose six qualités d'une bonne story :

| Lettre | Mot | Question |
|---|---|---|
| I | Independent | peut-on la planifier sans dépendre d'une autre ? |
| N | Negotiable | les détails peuvent-ils se discuter ? |
| V | Valuable | apporte-t-elle de la valeur à l'utilisateur ? |
| E | Estimable | peut-on l'estimer ? |
| S | Small | tient-elle dans un petit lot de travail ? |
| T | Testable | peut-on écrire un test qui la vérifie ? |

### Exemples pour le fil rouge

| ID | User story | Priorité |
|---|---|---|
| US-01 | En tant que prêteur, je veux publier un matériel avec son état, afin que les voisins sachent ce qui est disponible. | Must |
| US-02 | En tant qu'emprunteur, je veux demander un matériel sur des dates précises, afin de réserver son usage. | Must |
| US-03 | En tant que prêteur, je veux accepter ou refuser une demande, afin de garder le contrôle. | Must |
| US-04 | En tant qu'emprunteur, je veux marquer un matériel comme rendu, afin de clôturer le prêt. | Must |
| US-05 | En tant que modérateur, je veux suspendre un compte, afin de gérer un litige. | Should |

### Vérifier une story avec INVEST

Prenons `US-02`.

| Critère | Vérification |
|---|---|
| Independent | oui, elle ne dépend pas de la modération |
| Negotiable | oui, les détails (dates, annulation) se discutent |
| Valuable | oui, elle permet de réserver |
| Estimable | oui, le périmètre est clair |
| Small | oui, une seule action principale |
| Testable | oui, un critère d'acceptation est possible |

---

## 11. Écrire les critères d'acceptation

### But

Un critère d'acceptation dit **comment on vérifie** qu'une story est terminée. Il décrit
un comportement observable, pas une intention.

### Le format Given / When / Then

```gherkin
Feature: Demande de prêt
  Scenario: Demande sur un matériel disponible
    Given un membre qui n'a pas d'emprunt en cours
    And un matériel disponible
    When le membre demande ce matériel sur des dates valides
    Then la demande est créée avec le statut "en attente"
    And le propriétaire peut la voir
```

```gherkin
Feature: Demande de prêt
  Scenario: Matériel déjà emprunté
    Given un matériel qui a un emprunt en cours
    When un autre membre demande ce matériel
    Then la demande est refusée
    And un message explique que le matériel n'est pas disponible
```

```gherkin
Feature: Demande de prêt
  Scenario: Dates incohérentes
    Given un membre connecté
    When il demande un prêt avec une date de retour avant la date de début
    Then la demande est refusée
    And le message indique les dates à corriger
```

Gherkin est le langage de spécification utilisé par Cucumber. Les mots-clés `Feature`,
`Scenario`, `Given`, `When`, `Then` peuvent être traduits ; on garde ici la forme anglaise
pour rester compatible avec la plupart des outils.

### Bon et mauvais critère

| Mauvais | Pourquoi | Bon |
|---|---|---|
| « la demande fonctionne » | on ne sait pas quoi observer | « la demande est créée avec le statut en attente » |
| « le système est rapide » | aucune cible | « la réponse arrive en moins de [valeur] ms au p95 » |
| « l'utilisateur est content » | non observable | « l'utilisateur voit un message de confirmation » |

**À retenir.** Un critère d'acceptation est la promesse de test. S'il n'est pas testable,
la story n'est pas prête.

---

## 12. Prioriser avec MoSCoW

### Les quatre niveaux

| Niveau | Sens | Question |
|---|---|---|
| **Must** | indispensable au MVP | que se passe-t-il si on ne le fait pas ? |
| **Should** | important, mais contournable | peut-on livrer sans, avec une gêne ? |
| **Could** | souhaitable, non vital | peut-on le reporter sans bloquer ? |
| **Won't** | exclu de cette version | pourquoi l'exclut-on maintenant ? |

### Exemple pour le fil rouge

| Priorité | Éléments |
|---|---|
| Must | catalogue, demande de prêt, acceptation, retour |
| Should | notifications, historique des prêts |
| Could | photos multiples, recherche avancée |
| Won't this time | paiement, livraison, assurance |

**Piège.** Tout mettre en « Must » revient à ne pas prioriser. Une version qui contient
tout est souvent une version qui ne sort jamais. La priorisation est une proposition, à
valider par le décideur.

---

## 13. Construire la matrice de traçabilité

### But

Prouver que chaque besoin est couvert, et repérer les trous. La matrice relie les
identifiants entre eux.

| Besoin (01) | Exigence | User story | Critère d'acceptation | Test |
|---|---|---|---|---|
| suivre les prêts | F-02, F-03 | US-02 | AC-01, AC-02 | test e2e « demande de prêt » |
| éviter le double prêt | RG-03 | US-02 | AC-02 | test de contrainte |
| garder le contrôle | F-04 | US-03 | AC-05 | test e2e « acceptation » |
| gérer un litige | F-06 | US-05 | AC-06 | test e2e « suspension » |

### Ce que la matrice révèle

- un besoin sans exigence : le besoin est oublié ;
- une exigence sans test : la promesse n'est pas vérifiée ;
- un test sans besoin : on teste peut-être quelque chose d'inutile ;
- une story trop grande : elle touche trop de lignes à la fois.

---

## 14. Exemple complet — le cahier des charges en une page

```mermaid
flowchart TD
    B["Besoin : suivre les prêts<br/>entre voisins"] --> F["Fonctionnel<br/>catalogue, demande, acceptation, retour"]
    B --> N["Non fonctionnel<br/>performance, sécurité, disponibilité"]
    B --> R["Règles<br/>propriétaire unique, pas de double prêt"]
    F --> U["Stories<br/>US-01 à US-05"]
    U --> A["Critères<br/>Given / When / Then"]
    A --> T["Tests<br/>unitaires, e2e, charge"]
```

| Section | Résumé |
|---|---|
| Contexte | les voisins se prêtent du matériel sans suivi fiable |
| Acteurs | prêteur, emprunteur, modérateur |
| Fonctionnel | publier, consulter, demander, accepter, rendre, suspendre |
| Règles | propriétaire unique, pas de double prêt, dates cohérentes, compte suspendu |
| Non fonctionnel | performance mesurée, données minimisées, accès contrôlés, sauvegarde testée |
| Contraintes | API JSON, PostgreSQL, budget limité, modération bénévole, MVP court |
| Priorités | Must : catalogue et prêt ; Should : notifications ; Could : recherche ; Won't : paiement |
| Traçabilité | chaque Must a une story et un critère d'acceptation |

---

## 15. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Les exigences sont des slogans | on a décrit une intention, pas un comportement | réécrire avec un acteur, une action et une condition |
| Toutes les exigences sont « Must » | on n'a pas osé choisir | appliquer MoSCoW et justifier chaque choix |
| Les critères d'acceptation sont imprécis | on n'a pas pensé au test | écrire un exemple Given / When / Then |
| Une story contient cinq fonctionnalités | elle est trop grande | découper en stories plus petites et testables |
| Les règles métier sont dans le code seulement | on a sauté 02 et 03 | écrire la règle, puis la protéger par une contrainte |
| Les cibles non fonctionnelles sont inventées | on a voulu faire sérieux | écrire « à définir », puis mesurer |
| Le document ne parle pas des erreurs | on a décrit seulement le cas heureux | ajouter les cas d'erreur et les refus attendus |
| Aucune traçabilité | les documents vivent séparément | remplir la matrice besoin → test |

---

## 16. Exercice

### Énoncé

Reprends l'étude préalable de l'exercice 01 (le club de lecture qui prête des livres).
Écris un cahier des charges court :

- trois exigences fonctionnelles `F-xx` ;
- trois règles de gestion `RG-xx` ;
- trois exigences non fonctionnelles `NF-xx` avec une cible et une mesure ;
- deux user stories `US-xx` ;
- un critère d'acceptation `AC-xx` par story, au format Given / When / Then ;
- une priorisation MoSCoW ;
- une matrice de traçabilité.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucun chiffre inventé : les cibles non mesurées restent `[à définir]`.
- [ ] Chaque exigence a un identifiant stable.
- [ ] Chaque story est testable.
- [ ] Les décisions de priorité sont marquées « proposé, à valider par le décideur ».

### Indice

Commence par les règles de gestion. Elles t'aident à écrire des critères d'acceptation
précis, surtout pour les cas de refus.

### Correction — extrait

```markdown
## Exigences fonctionnelles
| ID | Exigence | Acteur | Règle | Priorité |
|---|---|---|---|---|
| F-01 | publier un livre avec un titre et un état | membre | le livre a un propriétaire unique | Must |
| F-02 | demander un livre sur des dates précises | membre | les dates sont obligatoires | Must |
| F-03 | marquer un livre comme rendu | membre | seul l'emprunteur en cours peut le faire | Must |

## Règles de gestion
| ID | Règle |
|---|---|
| RG-01 | un livre appartient à un seul membre |
| RG-02 | un membre ne peut pas emprunter son propre livre |
| RG-03 | un livre ne peut pas avoir deux emprunts en cours |

## Exigences non fonctionnelles
| ID | Exigence | Cible | Mesure |
|---|---|---|---|
| NF-01 | latence des lectures | [à définir] ms au p95 | test de charge |
| NF-02 | sécurité des comptes | mot de passe haché | revue de code |
| NF-03 | sauvegarde | restauration testée | exercice de restauration |

## User stories
| ID | Story | Priorité |
|---|---|---|
| US-01 | En tant que membre, je veux demander un livre, afin de le lire. | Must |
| US-02 | En tant que membre, je veux rendre un livre, afin de clôturer le prêt. | Must |

## Critères d'acceptation
Feature: Prêt de livre
  Scenario: Demande sur un livre disponible
    Given un livre disponible
    When un membre le demande sur des dates valides
    Then la demande est créée avec le statut "en attente"

Feature: Prêt de livre
  Scenario: Livre déjà emprunté
    Given un livre avec un emprunt en cours
    When un autre membre le demande
    Then la demande est refusée avec un message clair

## Priorisation
| Niveau | Éléments |
|---|---|
| Must | catalogue, demande, retour |
| Should | historique |
| Could | recherche |
| Won't this time | paiement, livraison |
```

### Ce que l'exercice apprend

Un bon cahier des charges n'est pas long. Il est **précis** : chaque exigence a un
identifiant, chaque story a un test, et chaque règle a une protection prévue.

---

## 17. Checklist de sortie

- [ ] Le contexte et le périmètre sont écrits.
- [ ] Chaque acteur a des droits et des interdits.
- [ ] Chaque exigence fonctionnelle a un identifiant et une priorité.
- [ ] Chaque règle de gestion est écrite en français simple.
- [ ] Chaque exigence non fonctionnelle a une cible et une mesure.
- [ ] Les cibles non encore mesurées sont marquées `[à définir]`.
- [ ] Chaque exigence technique a un identifiant `T-xx` et un critère de vérification.
- [ ] Chaque contrainte est classée (technique, légale, économique, opérationnelle, planning).
- [ ] Chaque user story suit le format « En tant que… je veux… afin de… ».
- [ ] Chaque user story passe le contrôle INVEST.
- [ ] Chaque story a au moins un critère d'acceptation observable.
- [ ] La priorisation MoSCoW est remplie et justifiée.
- [ ] La matrice de traçabilité relie besoin, exigence, story, critère et test.
- [ ] Les décisions sont marquées « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 18. Sources

- **ISO/IEC/IEEE 29148:2018** — *Systems and software engineering — Life cycle processes
  — Requirements engineering*. Édition 2, novembre 2018. Page officielle :
  <https://www.iso.org/standard/72089.html>. Référence pour la structure des exigences,
  leurs caractéristiques et leur gestion.
- **IIBA** — *A Guide to the Business Analysis Body of Knowledge (BABOK Guide)*, version 3.
  Page officielle : <https://www.iiba.org/knowledgehub/business-analysis-body-of-knowledge-babok-guide/>.
  Techniques utiles : critères d'acceptation et d'évaluation, analyse des exigences non
  fonctionnelles, user stories, dictionnaire de données, matrice de rôles et de permissions.
- **ISO/IEC 25010:2023** — *Systems and software engineering — SQuaRE — Product quality
  model*. Édition 2, novembre 2023. Page officielle :
  <https://www.iso.org/standard/78176.html>. Modèle de référence pour les exigences de
  qualité.
- **Karl Wiegers et Joy Beatty** — *Software Requirements*, 3e édition, Microsoft Press,
  2013, ISBN 978-0-7356-7966-5. Page de l'éditeur :
  <https://www.microsoftpressstore.com/store/software-requirements-9780735679665>.
  Chapitres sur les exigences métier, la rédaction, la priorisation et la validation.
- **Mike Cohn** — *User Stories Applied: For Agile Software Development*, Addison-Wesley,
  2004, ISBN 978-0-321-20568-1. Page de l'éditeur :
  <https://www.pearson.com/en-us/subject-catalog/p/user-stories-applied-for-agile-software-development/P200000009116/9780321205681>.
  Référence pour le format et l'usage des user stories.
- **Bill Wake** — « INVEST in Good Stories, and SMART Tasks », XP123, 17 août 2003.
  <https://xp123.com/invest-in-good-stories-and-smart-tasks/>. Les six qualités d'une
  bonne story.
- **Ron Jeffries** — « Essential XP: Card, Conversation, Confirmation ».
  <https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/>. Les trois
  composantes d'une story.
- **Cucumber** — *Gherkin Reference*. <https://cucumber.io/docs/gherkin/reference/>.
  Syntaxe `Feature`, `Scenario`, `Given`, `When`, `Then` et exemples exécutables.
- **Agile Business Consortium** — « What is MoSCoW Prioritization? ».
  <https://www.agilebusiness.org/resource/what-is-moscow-prioritization/>. Définition des
  quatre niveaux et règles de priorisation.
- **Ken Schwaber et Jeff Sutherland** — *The Scrum Guide*, novembre 2020.
  <https://scrumguides.org/scrum-guide.html>. Définition de « terminé » (Definition of
  Done) et de l'incrément.
- **RFC 9457** — *Problem Details for HTTP APIs*, juillet 2023.
  <https://www.rfc-editor.org/rfc/rfc9457.html>. Format stable pour les erreurs d'API, à
  utiliser quand les critères d'acceptation touchent les réponses d'erreur.
- **OpenAPI Initiative** — *OpenAPI Specification v3.1.0*, 15 février 2021.
  <https://spec.openapis.org/oas/v3.1.0.html>. Standard de description d'une API HTTP,
  utilisé par l'exigence technique T-01.

Toutes les explications de ce module sont originales. Les sources servent à vérifier les
notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [01 — Étude préalable : besoin, existant, concurrents, faisabilité, risques](01-etude-prealable.md) · **Étape suivante :** [03 — Merise : MCD, MLD, MPD, règles de gestion, dictionnaire de données](03-merise.md)
<!-- parcours-nav-footer:end -->
