# 01 — Étude préalable : besoin, existant, concurrents, faisabilité, risques

<!-- parcours-nav:start -->
> **Tu es ici : étape 6 sur 47 du parcours.** Bloc : Conception, fiche 01.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 2 h 30 · **Prérequis** : avoir lu `README.md` · **Livrable** : une étude
> préalable remplie, copiée depuis `modeles/01-etude-prealable.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] expliquer la différence entre un **besoin** et une **solution** ;
- [ ] décrire l'**existant** sans le confondre avec ce que tu veux construire ;
- [ ] comparer des **concurrents** et des **alternatives** avec des critères écrits ;
- [ ] évaluer une **faisabilité** technique, économique, légale et opérationnelle ;
- [ ] remplir un **registre des risques** simple ;
- [ ] conclure par une recommandation **GO**, **NO GO** ou **POC**, marquée comme une
      proposition à valider.

**Pourquoi ce module existe.** Une étude préalable évite de construire un système
complet pour découvrir, trois semaines plus tard, que le besoin était différent, qu'une
solution existait déjà, ou qu'une contrainte légale rendait le projet impossible. Elle
coûte quelques heures. Elle évite des semaines perdues.

**Ce que l'on ne fait pas encore.** On n'écrit pas le cahier des charges détaillé (02),
on ne modélise pas les données (03), on ne choisit pas la base (06) et on ne code pas.
On décide seulement si le projet mérite d'être poursuivi, et dans quelles conditions.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Étude préalable** | Le travail qui précède la décision de lancer un projet. On y décrit le besoin, l'existant, les options, les risques et on recommande une suite. |
| **Besoin** | Le problème à résoudre ou le résultat attendu par les utilisateurs. Un besoin ne dit pas *comment* on va le résoudre. |
| **Solution** | Une manière concrète de répondre au besoin : une application, un tableur, un processus manuel, un service existant, etc. |
| **Partie prenante** | Toute personne ou organisation concernée par le projet : utilisateur, commanditaire, modérateur, financeur, hébergeur, autorité de contrôle. |
| **Existant** | Ce qui est déjà en place : outils, documents, habitudes, coûts, problèmes. |
| **Alternative** | Une autre façon de répondre au besoin, y compris « ne rien faire » ou « garder l'outil actuel ». |
| **Concurrent** | Une solution proche, proposée par un autre acteur, qui répond au même besoin. |
| **Faisabilité** | La capacité de réaliser le projet dans les contraintes réelles : technique, argent, droit, organisation, temps. |
| **Risque** | Un événement incertain qui, s'il arrive, gêne le projet. On décrit sa cause, son effet, sa probabilité et son impact. |
| **Hypothèse** | Une affirmation que l'on n'a pas encore prouvée. On l'écrit pour pouvoir la vérifier plus tard. |
| **Périmètre** | Ce qui est inclus dans le projet. |
| **Hors périmètre** | Ce qui est explicitement exclu. C'est aussi important que le périmètre. |
| **GO / NO GO** | La décision de continuer ou d'arrêter. Une troisième option existe souvent : continuer avec un **POC** (prototype limité) pour vérifier une hypothèse. |

---

## 3. La démarche en sept étapes

```mermaid
flowchart TD
    A["1. Cadrer la demande<br/>problème, commanditaire, critères de succès"]
    B["2. Décrire le besoin<br/>acteurs, cas d'usage, règles, volumes"]
    C["3. Étudier l'existant<br/>outils, processus, coûts, irritants"]
    D["4. Comparer concurrents et alternatives<br/>acheter, adapter, construire, ne rien faire"]
    E["5. Évaluer la faisabilité<br/>technique, économique, légale, opérationnelle"]
    F["6. Évaluer les risques<br/>identifier, analyser, traiter, suivre"]
    G["7. Recommander<br/>GO, NO GO ou POC, avec conditions"]

    A --> B --> C --> D --> E --> F --> G
    G -.->|"nouvelle information"| B
```

| # | Étape | Question principale | Livrable | Critère de sortie |
|---|---|---|---|---|
| 1 | Cadrer | Quel problème, pour qui, avec quel critère de succès ? | fiche de cadrage | le problème tient en trois phrases |
| 2 | Décrire le besoin | Que doivent faire les acteurs, et dans quelles règles ? | liste d'acteurs et de cas d'usage | chaque acteur a au moins un cas d'usage |
| 3 | Étudier l'existant | Que fait-on aujourd'hui, et qu'est-ce qui pose problème ? | tableau de l'existant | chaque irritant a une preuve |
| 4 | Comparer | Que font les autres, et quelles alternatives avons-nous ? | tableau comparatif | chaque option a des critères communs |
| 5 | Faisabilité | Peut-on le faire dans nos contraintes ? | tableau de faisabilité | chaque « oui » a une preuve ou une hypothèse |
| 6 | Risques | Que peut-il mal se passer, et que fait-on ? | registre des risques | chaque risque a un responsable et un traitement |
| 7 | Recommander | Que propose-t-on, et à quelle condition ? | fiche de décision | la recommandation est datée et signée |

---

## 4. Étape 1 — Cadrer la demande

### But

Écrire le problème en trois phrases, sans parler de technologie. Si tu écris « il faut une
application mobile », tu as déjà choisi une solution. Ce n'est pas encore le moment.

### À faire

- Nommer le **commanditaire** : qui demande le projet, et qui décidera à la fin ?
- Décrire le **problème** : ce qui se passe aujourd'hui et qui pose difficulté.
- Décrire le **résultat attendu** : qu'est-ce qui sera différent si le projet réussit ?
- Donner un **critère de succès** vérifiable. Exemple : « un emprunt peut être créé et
  retrouvé sans passer par un message privé ». Ce critère n'est pas un chiffre inventé :
  c'est un comportement observable.
- Lister les **contraintes connues** : temps, budget, matériel, compétences, droit.
- Délimiter le **périmètre** et le **hors périmètre**.

### Exemple — Prêt de matériel entre voisins

| Élément | Exemple |
|---|---|
| Commanditaire | un groupe de voisins qui se prêtent déjà du matériel |
| Problème | les demandes se perdent dans les conversations, personne ne sait qui a quel matériel, et les dates sont oubliées |
| Résultat attendu | chacun voit le matériel disponible, demande un prêt et suit les dates |
| Critère de succès | un prêt peut être créé, consulté et clôturé sans message privé |
| Contraintes | peu de temps, budget très limité, aucune donnée sensible inutile |
| Périmètre | catalogue, demande de prêt, suivi des dates, historique simple |
| Hors périmètre | paiement en ligne, livraison, assurance, application mobile native |

**Piège.** Un commanditaire propose souvent une solution (« il nous faut une application »).
Reformule derrière : « quel problème cette application doit-elle résoudre ? ». La solution
viendra plus tard, après comparaison des alternatives.

---

## 5. Étape 2 — Décrire le besoin

### But

Passer du problème aux **acteurs** et aux **cas d'usage**. Un cas d'usage est une action
utile qu'un acteur veut accomplir.

```mermaid
flowchart LR
    P["Prêteur<br/>propose du matériel"]
    E["Emprunteur<br/>demande et rend"]
    M["Modérateur<br/>gère les litiges"]
    S["Système de prêt<br/>catalogue et suivi"]

    P --> S
    E --> S
    M --> S
```

### À faire

Pour chaque acteur, écris :

- ce qu'il veut faire ;
- ce qu'il doit pouvoir voir ;
- ce qu'il n'a pas le droit de faire ;
- à quelle fréquence il agit (tous les jours, rarement, en cas de litige).

Puis écris les **règles métier** en langage simple, sans les traduire encore en tables.
Exemple de règle : « un matériel appartient à un seul membre ». La traduction en
contrainte de base de données viendra en 03.

### Tableau à produire

| Acteur | Cas d'usage | Fréquence | Droits | Interdits |
|---|---|---|---|---|
| Prêteur | publier un matériel | occasionnelle | créer, modifier, retirer son matériel | modifier le matériel d'un autre |
| Emprunteur | demander un prêt | occasionnelle | demander, annuler sa demande, rendre | emprunter son propre matériel |
| Modérateur | traiter un litige | rare | suspendre un compte, clôturer un prêt | lire les messages privés sans motif |

**À retenir.** Un acteur n'est pas forcément une personne : cela peut être un service
externe ou un rôle administratif. Ce qui compte, c'est ce que l'acteur a le droit de faire.

---

## 6. Étape 3 — Étudier l'existant

### But

Comprendre ce qui marche déjà, ce qui coûte cher et ce qui irrite les utilisateurs. On ne
remplace pas un existant sans savoir ce qu'on perd.

### À faire

- Décrire le **processus actuel**, étape par étape.
- Lister les **outils** utilisés : messagerie, tableur, papier, affichage, mémoire.
- Lister les **données** déjà présentes : noms, contacts, photos, dates.
- Noter les **irritants** avec une preuve : un exemple réel, une citation, un document.
- Estimer les **coûts** actuels : temps perdu, erreurs, doublons, matériel acheté deux fois.
- Repérer les **contournements** : ce que les gens font déjà pour compenser.

### Exemple — Prêt de matériel entre voisins

| Élément | Constat | Preuve |
|---|---|---|
| Processus | demande dans une conversation de groupe, puis accord oral | capture d'une conversation anonymisée |
| Outils | messagerie, aucun tableur commun | capture |
| Données | noms et adresses dispersés | constat lors de l'entretien |
| Irritant 1 | personne ne sait si l'outil est déjà prêté | deux demandes simultanées pour le même matériel |
| Irritant 2 | les dates sont oubliées | un matériel rendu en retard sans rappel |
| Coût | achats en double et temps perdu à relancer | à mesurer, pas à inventer |

**Piège.** Ne pas écrire « les utilisateurs sont perdus » sans exemple. Un irritant sans
preuve est une opinion. Une opinion peut être utile, mais elle ne remplace pas un fait.

---

## 7. Étape 4 — Comparer les concurrents et les alternatives

### But

Répondre à la question : « existe-t-il déjà une solution, et vaut-il mieux l'utiliser que
construire la nôtre ? ».

### Les quatre familles d'options

1. **Ne rien faire** : garder l'existant. C'est une vraie option, à évaluer.
2. **Utiliser un service existant** : une plateforme de troc, une messagerie organisée,
   un tableur partagé.
3. **Adapter un outil existant** : un logiciel libre, un modèle de tableur, un service
   avec des réglages.
4. **Construire** : développer notre propre système.

```mermaid
flowchart TD
    Q["Le besoin est-il couvert<br/>par une solution existante ?"]
    Q -->|"oui, et le coût est acceptable"| USE["Utiliser ou adapter"]
    Q -->|"non, ou trop cher"| BUILD["Construire"]
    Q -->|"pas sûr"| POC["Faire un POC<br/>pour vérifier"]
    USE --> D["Décision proposée<br/>à valider"]
    BUILD --> D
    POC --> D
```

### À faire

Choisis des **critères communs**, puis compare les options sur ces critères :

| Critère | Question à poser |
|---|---|
| Couverture du besoin | quels cas d'usage sont couverts, lesquels manquent ? |
| Coût | abonnement, hébergement, temps de mise en place, temps de maintenance |
| Données | où vont les données, qui les héberge, peut-on les exporter ? |
| Contrôle | peut-on modifier le comportement, les règles, l'interface ? |
| Dépendance | que se passe-t-il si le fournisseur ferme ou change ses prix ? |
| Complexité | combien de temps faut-il pour apprendre et maintenir ? |
| Conformité | le service respecte-t-il les règles de données personnelles ? |

**Règle.** On ne copie pas un concurrent. On observe ses fonctions, ses forces et ses
faiblesses, puis on décide. On ne reprend ni son texte, ni ses écrans, ni son code sans
autorisation.

### Exemple — Prêt de matériel entre voisins

| Option | Forces | Faiblesses | Verdict provisoire |
|---|---|---|---|
| Ne rien faire | aucun coût, aucune maintenance | les irritants restent | ne règle pas le problème |
| Messagerie organisée | gratuite, déjà utilisée | pas de catalogue, pas de suivi des dates | améliore un peu, insuffisant |
| Tableur partagé | simple, gratuit | pas de règles, erreurs de saisie, accès difficile | possible pour un POC |
| Plateforme de troc existante | fonctions déjà là | règles imposées, données chez un tiers, fonctions inutiles | à étudier |
| Construire | adapté au besoin | coût de développement et de maintenance | à justifier par le besoin |

**À retenir.** « Construire » n'est pas la bonne réponse par défaut. C'est une réponse
possible, qui doit être justifiée par un besoin non couvert ou par un coût maîtrisé.

---

## 8. Étape 5 — Évaluer la faisabilité

### But

Vérifier que le projet est réalisable dans les contraintes réelles. Une faisabilité n'est
pas un slogan : chaque « oui » a une preuve ou une hypothèse clairement écrite.

### Les cinq familles de faisabilité

| Famille | Questions | Preuves possibles |
|---|---|---|
| **Technique** | a-t-on les compétences, les outils, le matériel ? | prototype, documentation, essai court |
| **Économique** | peut-on payer l'hébergement, les outils, le temps ? | devis, comparaison d'offres, budget écrit |
| **Légale et réglementaire** | quelles données personnelles, quelles obligations, quels contrats ? | texte applicable, avis, politique de données |
| **Opérationnelle** | qui modère, qui répond aux litiges, qui maintient ? | rôle nommé, temps estimé, procédure |
| **Planning** | peut-on livrer une première version utile à temps ? | découpage en petites étapes |

### Tableau à produire

| Famille | Question | Réponse | Preuve ou hypothèse | Statut |
|---|---|---|---|---|
| Technique | peut-on stocker et retrouver les prêts ? | oui, une base relationnelle suffit | documentation PostgreSQL | vérifié |
| Économique | quel est le coût mensuel ? | inconnu | à chiffrer avec un devis | hypothèse |
| Légale | quelles données personnelles ? | nom, contact, historique de prêt | à confronter aux règles applicables | à vérifier |
| Opérationnelle | qui traite les litiges ? | un modérateur bénévole | rôle à confirmer | hypothèse |
| Planning | une première version en quelques semaines ? | oui, si le périmètre reste petit | découpage du projet | hypothèse |

**Piège.** Ne jamais écrire un budget ou une durée « au hasard ». Écris « à chiffrer »,
« à mesurer », « hypothèse à valider ». Un chiffre inventé donne une fausse confiance.

---

## 9. Étape 6 — Évaluer les risques

### But

Identifier ce qui peut mal se passer, puis décider quoi faire. La norme ISO 31000 décrit
un processus simple : établir le contexte, identifier, analyser, évaluer, traiter,
surveiller et communiquer.

```mermaid
flowchart LR
    A["Contexte"] --> B["Identifier"]
    B --> C["Analyser"]
    C --> D["Évaluer"]
    D --> E["Traiter"]
    E --> F["Surveiller"]
    F -.->|"nouveau risque"| B
```

### Registre des risques

| ID | Risque | Cause | Effet | Probabilité | Impact | Traitement | Responsable |
|---|---|---|---|---|---|---|---|
| R1 | personne ne modère | rôle non attribué | litiges non traités | moyenne | fort | nommer un modérateur avant l'ouverture | à décider |
| R2 | données personnelles exposées | accès mal contrôlé | perte de confiance, obligation légale | faible | très fort | revue de sécurité, droits d'accès | à décider |
| R3 | matériel prêté deux fois | pas de règle de disponibilité | conflit entre voisins | moyenne | moyen | règle métier + contrainte en base | à décider |

### Échelles qualitatives

On peut utiliser une échelle simple, par exemple :

- **Probabilité** : faible, moyenne, forte.
- **Impact** : faible, moyen, fort, très fort.
- **Priorité** : calculée à partir des deux, puis relue par l'équipe.

Ces échelles sont des choix de projet, pas des vérités scientifiques. Écris-les dans le
document pour que tout le monde les comprenne de la même façon.

### Traitements possibles

- **Éviter** : changer le projet pour supprimer le risque.
- **Réduire** : ajouter une règle, un contrôle, une sauvegarde.
- **Transférer** : passer par un service ou un contrat qui prend le risque (assurance,
  hébergeur, fournisseur).
- **Accepter** : garder le risque, en le documentant et en le surveillant.

**À retenir.** Un risque sans responsable et sans date de suivi est un vœu. Un registre
des risques se relit à chaque étape du projet.

---

## 10. Étape 7 — Recommander

### But

Écrire une recommandation claire : **GO**, **NO GO** ou **POC**. Une recommandation
n'est pas une décision déjà prise : c'est une proposition, à valider par le décideur.

### Fiche de décision

| Élément | Contenu |
|---|---|
| Date | la date de la proposition |
| Auteur | la personne qui rédige |
| Recommandation | GO / NO GO / POC |
| Justification | trois à cinq phrases, liées aux étapes précédentes |
| Conditions | ce qui doit être vrai pour continuer |
| Prochaine étape | rédiger le cahier des charges, ou arrêter, ou faire un POC |
| Statut | proposé, à valider par le décideur |

### Exemple de recommandation

> **POC, puis GO conditionnel.** Le besoin est réel et l'existant ne suit pas les prêts.
> Une première version limitée au catalogue et au suivi des dates suffit à prouver la
> valeur. Avant d'ouvrir le service, il faut nommer un modérateur, écrire la politique de
> données personnelles et vérifier la responsabilité en cas de matériel abîmé.
>
> *Proposition, à valider par le décideur.*

### Pourquoi un POC plutôt qu'un GO complet ?

Le POC réduit l'incertitude sans engager tout le projet. Il répond à une question précise :
« les voisins utilisent-ils vraiment un catalogue partagé ? ». Si la réponse est non, on
arrête avant d'avoir construit tout le reste.

---

## 11. Exemple complet — la fiche en une page

Voici à quoi peut ressembler une étude préalable courte pour le fil rouge. Les chiffres
sont volontairement absents : ils seront mesurés plus tard.

```mermaid
flowchart LR
    B["Besoin<br/>suivre les prêts entre voisins"] --> E["Existant<br/>messagerie + mémoire"]
    E --> A["Alternatives<br/>ne rien faire, tableur, plateforme, construire"]
    A --> F["Faisabilité<br/>technique oui, coût à chiffrer, droit à vérifier"]
    F --> R["Risques<br/>modération, données, double prêt"]
    R --> D["Recommandation<br/>POC puis GO conditionnel"]
```

| Section | Résumé |
|---|---|
| Problème | les prêts sont dispersés et les dates oubliées |
| Acteurs | prêteur, emprunteur, modérateur |
| Existant | messagerie, aucun catalogue commun |
| Alternatives | ne rien faire, tableur, plateforme existante, construire |
| Faisabilité | technique simple ; coût et droit à vérifier ; modération à organiser |
| Risques principaux | modération absente, données personnelles, double prêt |
| Recommandation | POC limité au catalogue et aux dates, puis GO conditionnel |

---

## 12. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Le document décrit une application, pas un problème | on a commencé par la solution | réécrire la section « besoin » sans nommer la technologie |
| Aucun concurrent n'est cité | on n'a pas cherché, ou on a peur de la comparaison | ajouter au moins trois alternatives, dont « ne rien faire » |
| La faisabilité dit « oui » partout | on a confondu souhait et preuve | ajouter une preuve ou marquer « hypothèse » |
| Les risques sont imprécis | « ça peut échouer » n'est pas un risque | décrire cause, effet, probabilité, impact, traitement |
| La recommandation est « GO » sans condition | on veut éviter la discussion | écrire les conditions et ce qui ferait changer d'avis |
| Un chiffre apparaît sans source | on a voulu rassurer | remplacer par « à mesurer » ou citer la source |
| Le document prend parti sans le dire | on a oublié le statut | écrire « proposé, à valider par le décideur » |

---

## 13. Exercice

### Énoncé

Choisis un petit projet réel autour de toi, par exemple **un club de lecture qui prête
des livres**. Remplis une étude préalable d'une page avec les sept étapes :

1. cadrage ;
2. acteurs et cas d'usage ;
3. existant ;
4. trois alternatives, dont « ne rien faire » ;
5. faisabilité sur les cinq familles ;
6. trois risques ;
7. recommandation.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucun chiffre inventé : utilise « à mesurer » ou « hypothèse ».
- [ ] Au moins une source citée dans `SOURCES.md`.
- [ ] La recommandation est marquée « proposé, à valider par le décideur ».

### Indice

Commence par le problème, pas par l'application. Si tu écris « il faut une application »,
demande-toi quel problème l'application résoudrait.

### Correction — squelette

```markdown
# Étude préalable — Club de lecture

## 1. Cadrage
- Commanditaire : les membres du club.
- Problème : les livres prêtés ne sont pas suivis, certains sont perdus.
- Résultat attendu : savoir qui a quel livre et depuis quand.
- Critère de succès : un prêt peut être créé et clôturé sans message privé.
- Contraintes : bénévolat, budget faible, données minimales.
- Périmètre : catalogue, prêt, retour, historique.
- Hors périmètre : achat de livres, paiement, livraison.

## 2. Acteurs
| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| Membre | prêter un livre | créer, modifier, retirer son livre | modifier le livre d'un autre |
| Membre | emprunter un livre | demander, rendre | emprunter son propre livre |
| Animateur | arbitrer | suspendre un compte | lire les données sans motif |

## 3. Existant
- Suivi oral et messages.
- Irritant : un livre peut être promis deux fois.
- Preuve : exemple anonymisé d'une double promesse.

## 4. Alternatives
| Option | Force | Faiblesse | Verdict |
|---|---|---|---|
| Ne rien faire | gratuit | problème conservé | insuffisant |
| Tableur partagé | simple | règles absentes | possible en POC |
| Construire | adapté | maintenance | à justifier |

## 5. Faisabilité
| Famille | Réponse | Preuve ou hypothèse |
|---|---|---|
| Technique | oui, base relationnelle simple | documentation PostgreSQL |
| Économique | à chiffrer | devis à demander |
| Légale | à vérifier | politique de données à écrire |
| Opérationnelle | animateur bénévole | rôle à confirmer |
| Planning | POC court possible | découpage à faire |

## 6. Risques
| ID | Risque | Cause | Effet | Probabilité | Impact | Traitement |
|---|---|---|---|---|---|---|
| R1 | livre perdu | pas de suivi | conflit | moyenne | moyen | historique et relance |
| R2 | données exposées | accès mal contrôlé | perte de confiance | faible | fort | contrôle d'accès |
| R3 | personne ne modère | rôle non attribué | litiges | moyenne | fort | nommer un animateur |

## 7. Recommandation
POC limité au catalogue et aux prêts, puis GO conditionnel après vérification du droit
et de la modération.

*Proposition, à valider par le décideur.*
```

### Ce que l'exercice apprend

Une étude préalable n'a pas besoin d'être longue. Elle doit être **honnête** : ce qui est
prouvé est séparé de ce qui est supposé, et la recommandation dit clairement ce qui
pourrait la faire changer.

---

## 14. Checklist de sortie

- [ ] Le problème est écrit sans nommer une technologie.
- [ ] Les acteurs et leurs droits sont listés.
- [ ] L'existant est décrit avec au moins une preuve par irritant.
- [ ] Au moins trois alternatives sont comparées, dont « ne rien faire ».
- [ ] Les cinq familles de faisabilité sont abordées.
- [ ] Chaque « oui » de faisabilité a une preuve ou est marqué « hypothèse ».
- [ ] Le registre des risques contient au moins trois risques avec un traitement.
- [ ] La recommandation est GO, NO GO ou POC, avec des conditions.
- [ ] La recommandation porte la mention « proposé, à valider par le décideur ».
- [ ] Aucun chiffre n'est présenté comme un fait sans source ou mesure.
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 15. Sources

- **ISO/IEC/IEEE 29148:2018** — *Systems and software engineering — Life cycle processes
  — Requirements engineering*. Édition 2, novembre 2018, confirmée en 2024. Page officielle :
  <https://www.iso.org/standard/72089.html>. Ce module s'appuie sur ses notions de parties
  prenantes, de besoin, d'exigence et de cycle de vie des exigences.
- **IIBA** — *A Guide to the Business Analysis Body of Knowledge (BABOK Guide)*, version 3.
  Page officielle : <https://www.iiba.org/knowledgehub/business-analysis-body-of-knowledge-babok-guide/>.
  Utile pour les techniques d'analyse de l'état actuel, d'évaluation des risques, de SWOT,
  d'analyse de marché et de comparaison d'options.
- **ISO 31000:2018** — *Risk management — Guidelines*. Édition 2, février 2018, confirmée
  en 2023. Page officielle : <https://www.iso.org/standard/31000>. Le processus de gestion
  des risques (identifier, analyser, évaluer, traiter, surveiller) vient de cette famille
  de pratiques.
- **ISO/IEC 25010:2023** — *Systems and software engineering — SQuaRE — Product quality
  model*. Édition 2, novembre 2023. Page officielle :
  <https://www.iso.org/standard/78176.html>. Utile pour relier la faisabilité aux
  caractéristiques de qualité attendues.
- **Karl Wiegers et Joy Beatty** — *Software Requirements*, 3e édition, Microsoft Press,
  2013, ISBN 978-0-7356-7966-5. Page de l'éditeur :
  <https://www.microsoftpressstore.com/store/software-requirements-9780735679665>. Les
  chapitres sur les exigences métier, l'élicitation, la priorisation et la gestion des
  risques complètent ce module.
- **OWASP ASVS 5.0.0** — *OWASP Application Security Verification Standard*, publiée le
  30 mai 2025. Page officielle : <https://asvs.owasp.org/>. À consulter dès la faisabilité
  pour repérer les exigences de sécurité qui pèsent sur le projet.

Toutes les explications de ce module sont originales. Les sources servent à vérifier les
notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [Guide du bloc Conception](GUIDE.md) · **Étape suivante :** [02 — Cahier des charges : fonctionnel, technique, contraintes, critères d'acceptation, user stories](02-cahier-des-charges.md)
<!-- parcours-nav-footer:end -->
