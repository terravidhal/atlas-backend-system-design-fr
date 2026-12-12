# Concevoir avant de coder — dossier de conception backend

> **Statut** : parcours proposé, à valider par toi.
> **But** : apprendre à concevoir un backend avant d'écrire la première ligne de code.
> **Public** : débutant qui a déjà vu les bases de NestJS avec le projet A « Carnet ».
> **Livrable de chaque module** : un guide de cours + un modèle vide à copier.

---

## 1. Pourquoi ce dossier existe

Un backend ne commence pas par `nest new`. Il commence par des questions :

- Qui a besoin de quoi, et pourquoi ?
- Qu'est-ce qui existe déjà ?
- Que font les autres, et qu'est-ce qu'on refuse de copier ?
- Est-ce faisable techniquement, financièrement et légalement ?
- Quels risques accepte-t-on ?
- Quelles données manipule-t-on, avec quelles règles ?

Si on saute ces questions, on code vite une réponse à la mauvaise question. Ce dossier
apprend à poser les questions **dans le bon ordre**, puis à écrire les réponses dans des
documents courts, relus et versionnés.

Ce dossier est une **proposition de parcours**, à valider par toi. Il ne remplace ni
la documentation officielle, ni un livre de référence : il montre une méthode et renvoie
aux sources.

---

## 2. Où ce dossier se place

```mermaid
flowchart LR
    A["Projet A<br/>Carnet<br/>(bases NestJS)"] --> C["Phase 1 bis<br/>Concevoir avant de coder<br/>C-1 à C-10"]
    C --> B["Projet B<br/>Prêt de matériel<br/>B1 conception, puis B2 à B12"]
    B --> N0["Atlas N0<br/>mesurer une API"]
    N0 --> N1["Atlas N1 et suivants<br/>architecture, charge, fiabilité"]

    C -.->|"la méthode sert aussi"| CAP["Chaque capstone<br/>de l'atlas"]
```

La méthode complète du projet est dans `../../programme/METHODE.md`. Ce dossier en développe la
**phase amont** : les étapes 1 (exigences) et 4 (modèle de données), plus les décisions
qui les précèdent.

Le chapitre **B1** du projet B applique immédiatement ce dossier. Les modules C-1 à C-10
sont donc écrits avant B1, pour que B1 ait une méthode et un exemple à suivre.

---

## 3. Le parcours complet

Le parcours est proposé, à valider par toi. Les modules C-1 à C-10 sont écrits,
dans l'ordre, sans sauter d'étape.

| Module | Sujet | Livrable | État |
|---|---|---|---|
| **C-1** | Étude préalable : besoin, existant, concurrents, faisabilité, risques | `C-1-etude-prealable.md` + modèle | écrit |
| **C-2** | Cahier des charges : fonctionnel, technique, contraintes, critères d'acceptation, user stories | `C-2-cahier-des-charges.md` + modèle | écrit |
| **C-3** | Merise : MCD, MLD, MPD, règles de gestion, dictionnaire de données | `C-3-merise.md` + modèle | écrit |
| **C-4** | UML : cas d'utilisation, classes, séquence, activité, états, déploiement ; et C4 pour l'architecture | `C-4-uml-c4.md` + modèle | écrit |
| **C-5** | Modélisation métier : DDD, event storming, contextes | `C-5-ddd-event-storming.md` + modèle | écrit |
| **C-6** | Choisir sa base : relationnelle, document, clé-valeur, colonnes, graphe, séries temporelles, vecteurs ; grille de décision | `C-6-choisir-sa-base.md` + modèle | écrit |
| **C-7** | Sécurité dès la conception : modèle de menaces (STRIDE), OWASP Top 10 et ASVS, données personnelles, secrets | `C-7-securite-des-la-conception.md` + modèle | écrit |
| **C-8** | Choisir son architecture et son hébergement : monolithe, modules, services ; coûts | `C-8-architecture-hebergement.md` + modèle | écrit |
| **C-9** | Organisation : agile, découpage, estimation, stratégie de tests, définition de « terminé » | `C-9-organisation-tests.md` + modèle | écrit |
| **C-10** | Le dossier de conception complet, appliqué de bout en bout à « Prêt de matériel » | `C-10-dossier-de-conception-complet.md` + modèle | écrit |

```mermaid
flowchart TD
    C1["C-1 Étude préalable"] --> C2["C-2 Cahier des charges"]
    C2 --> C3["C-3 Merise"]
    C3 --> C4["C-4 UML et C4"]
    C4 --> C5["C-5 DDD et event storming"]
    C5 --> C6["C-6 Choix de la base"]
    C6 --> C7["C-7 Sécurité dès la conception"]
    C7 --> C8["C-8 Architecture et hébergement"]
    C8 --> C9["C-9 Organisation et tests"]
    C9 --> C10["C-10 Dossier complet"]
```

L'ordre n'est pas une obligation absolue, mais il a une raison : on ne choisit pas une
base (C-6) avant d'avoir compris les données (C-3), et on ne choisit pas une architecture
(C-8) avant d'avoir compris le besoin et les risques (C-1, C-2, C-7).

---

## 4. Comment utiliser un module

Chaque module fonctionne de la même façon. Compte deux à quatre heures par module.

1. **Lis le guide** en entier, sans remplir le modèle. Repère les mots que tu ne
   comprends pas.
2. **Relis la section « vocabulaire »** et reformule chaque mot avec tes propres mots.
3. **Copie le modèle** dans le dossier du projet, par exemple
   `docs/conception/C-1-etude-prealable.md`.
4. **Remplis le modèle** avec le projet en cours. Ne garde pas les crochets `[...]`.
5. **Fais relire** par une personne qui ne connaît pas le projet. Elle doit comprendre
   sans que tu expliques.
6. **Commite** le document avec un message clair. Un module = un ou plusieurs commits,
   jamais un commit fourre-tout.
7. **Passe la checklist de sortie** du guide. Si une case n'est pas cochée, le module
   n'est pas terminé.

```text
conception/
  README.md                       ce fichier : parcours et mode d'emploi
  SOURCES.md                      sources vérifiées, avec liens et dates
  C-1-etude-prealable.md          guide du module C-1
  C-2-cahier-des-charges.md       guide du module C-2
  C-3-merise.md                   guide du module C-3
  C-4-uml-c4.md                   guide du module C-4
  C-5-ddd-event-storming.md       guide du module C-5
  C-6-choisir-sa-base.md          guide du module C-6
  C-7-securite-des-la-conception.md  guide du module C-7
  C-8-architecture-hebergement.md    guide du module C-8
  C-9-organisation-tests.md          guide du module C-9
  C-10-dossier-de-conception-complet.md  guide du module C-10 et exemple rempli
  modeles/
    C-1-etude-prealable.md        modèle vide à copier
    C-2-cahier-des-charges.md     modèle vide à copier
    C-3-merise.md                 modèle vide à copier
    C-4-uml-c4.md                 modèle vide à copier
    C-5-ddd-event-storming.md     modèle vide à copier
    C-6-choisir-sa-base.md        modèle vide à copier
    C-7-securite-des-la-conception.md  modèle vide à copier
    C-8-architecture-hebergement.md    modèle vide à copier
    C-9-organisation-tests.md          modèle vide à copier
    C-10-dossier-de-conception-complet.md  modèle vide du dossier complet
```

Le guide explique. Le modèle se remplit. Ne confonds pas les deux : un modèle rempli
n'est pas un cours, et un guide n'est pas un document de projet.

---

## 5. Les règles d'écriture

Ces règles sont proposées, à valider par toi. Elles s'appliquent à tous les modules.

- **Français simple.** Une idée par phrase. On définit un mot avant de l'utiliser.
- **Sources citées.** Chaque affirmation importante renvoie à une source officielle ou
  reconnue, avec un lien. Voir `SOURCES.md`.
- **Aucun texte d'un cours payant.** On lit la documentation officielle et les livres de
  référence, puis on explique avec nos mots. On ne recopie pas.
- **Aucun chiffre inventé.** Une estimation est une hypothèse, écrite comme telle, avec
  sa méthode de mesure. Un chiffre sans source ni mesure est interdit.
- **Aucun nom de ville ni de pays dans les exemples.** On parle d'un quartier, d'une
  association, d'un atelier, d'un groupe de voisins.
- **Une décision n'est jamais présentée comme déjà prise.** On écrit
  « proposé, à valider par toi ».
- **Un document versionné.** Chaque décision structurante laisse une trace : date,
  auteur, raison, alternatives.
- **Pas de secret.** Aucun mot de passe, jeton ou clé dans un document.

---

## 6. Le fil rouge « Prêt de matériel entre voisins »

Les exemples des modules C-1 à C-3 utilisent un même projet fil rouge : une petite
application où des voisins prêtent et empruntent du matériel (outils, matériel de
bricolage, matériel de cuisine, etc.). Ce projet est volontairement simple :

- il a des acteurs clairs (prêteur, emprunteur, modérateur) ;
- il a des règles métier faciles à comprendre (un matériel a un propriétaire, un
  emprunt a des dates, un matériel ne peut pas être prêté deux fois en même temps) ;
- il a des contraintes réalistes (données personnelles, responsabilité, disponibilité) ;
- il ne demande pas de nom de ville ni de pays.

Le projet B « Prêt de matériel entre voisins » reprendra ce fil rouge. Le module C-10
donne un dossier de conception complet et rempli, qui sert de base au chapitre B1.

---

## 7. Ce que ce dossier n'est pas

- Ce n'est pas un cours payant, ni un résumé d'un cours payant.
- Ce n'est pas un remplacement de la documentation officielle de NestJS, de PostgreSQL,
  de l'OWASP ou de l'ISO.
- Ce n'est pas une méthode unique et obligatoire. C'est une méthode **proposée**, à
  adapter au projet, à valider par toi.
- Ce n'est pas un endroit pour coder. Le code vient après le contrat et le modèle.

---

## 8. Portes de validation

Chaque module se termine par une relecture. Le parcours propose ces portes, à valider
par toi :

1. après C-1 : le besoin et le périmètre sont-ils clairs ?
2. après C-2 : chaque exigence a-t-elle une cible et un critère d'acceptation ?
3. après C-3 : chaque règle métier est-elle protégée par une contrainte ou un test ?
4. après C-10 : le dossier complet tient-il debout sans le code ?

Une porte n'est pas une formalité. Si un point ne convient pas, on corrige le module
avant de passer au suivant, parce que les modules suivants réutilisent les mêmes
documents.

---

## 9. Sources

Les sources complètes, avec liens et dates de vérification, sont dans
[`SOURCES.md`](SOURCES.md). Les principales pour ce dossier :

- ISO/IEC/IEEE 29148:2018 — ingénierie des exigences.
- IIBA BABOK Guide v3 — analyse métier.
- ISO 31000:2018 — management du risque.
- ISO/IEC 25010:2023 — modèle de qualité du produit.
- Wiegers et Beatty, *Software Requirements*, 3e édition, 2013.
- Mike Cohn, *User Stories Applied*, 2004.
- Tardieu, Rochfeld et Colletti, *La méthode Merise*, 1983.
- Nanci et Espinasse, *Merise deuxième génération*, 4e édition, 2001.
- Documentation PostgreSQL sur les contraintes.
- OWASP ASVS 5.0.0 et OWASP Top 10:2025 ; OWASP API Security Top 10:2023.
- RFC 3339 (horodatages), RFC 9110 (sémantique HTTP), RFC 9457 (erreurs d'API) et
  OpenAPI 3.1 (contrat d'API).
- NIST SP 800-63B-4 et NIST SP 800-218 (SSDF).
- RGPD (règlement 2016/679) et pages de la CNIL sur les principes et les durées.
- OWASP Threat Modeling, Secrets Management et Password Storage Cheat Sheets.
- OMG UML 2.5.1 et Fowler, *UML Distilled*, 3e édition, 2003.
- Simon Brown, *The C4 model for visualising software architecture*.
- Evans, *Domain-Driven Design*, 2003 ; Vernon, *Implementing Domain-Driven Design*,
  2013 ; Khononov, *Learning Domain-Driven Design*, 2021.
- Brandolini, *Introducing EventStorming* ; Microsoft, analyse de domaine.
- Documentation PostgreSQL, MongoDB, Cassandra, Neo4j, TimescaleDB, pgvector et
  Milvus ; Gilbert et Lynch sur CAP.
- Fowler, *Monolith First*, *Microservice Premium* et *Test Pyramid* ; Microsoft,
  styles d'architecture et optimisation des coûts ; AWS Savings Plans.
- Agile Alliance, manifeste et principes ; Scrum Guide 2020 ; ISO/IEC/IEEE 29119.

Toutes les explications de ce dossier sont originales. Les citations sont courtes,
attribuées et liées à leur source.

---

## 10. Prochaine étape

Lis [`C-1-etude-prealable.md`](C-1-etude-prealable.md), puis copie
[`modeles/C-1-etude-prealable.md`](modeles/C-1-etude-prealable.md) dans le dossier de ton
projet. Quand ta fiche est remplie et relue, passe à C-2.

Les modules C-1 à C-10 sont écrits. Le module C-10 montre le dossier complet assemblé et
rempli pour « Prêt de matériel entre voisins ». Lis d'abord
[`C-10-dossier-de-conception-complet.md`](C-10-dossier-de-conception-complet.md), puis
copie [`modeles/C-10-dossier-de-conception-complet.md`](modeles/C-10-dossier-de-conception-complet.md)
pour ton propre projet. Ce parcours reste une proposition, à valider par toi.
