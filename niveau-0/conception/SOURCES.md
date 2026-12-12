# Sources — dossier « Concevoir avant de coder »

> **Date de vérification** : 4 décembre 2026.
>
> **Règle** : aucune source, aucun titre, aucun auteur, aucune édition et aucun chiffre
> ne sont inventés. Chaque entrée a été ouverte ou retrouvée via sa page officielle, sa
> notice de bibliothèque ou son éditeur. Quand une page a bloqué la vérification, c'est
> écrit.
>
> **Usage** : les guides C-1 à C-10 citent ces sources. Les liens sont regroupés ici
> pour être revérifiés avant publication.

---

## Comment lire ce dossier

| Statut | Sens |
|---|---|
| **Vérifié** | page ouverte et contenu lu, ou page officielle consultée |
| **Vérifié (métadonnées)** | titre, auteur, édition ou date retrouvés via une page officielle, un catalogue ou un éditeur |
| **Vérifié indirectement** | la page directe a bloqué, mais les métadonnées ont été retrouvées ailleurs |
| **Non vérifié** | la page a échoué ou n'existe pas ; ne pas s'appuyer dessus sans re-vérifier |

Les dates de publication et les versions bougent. Avant de publier un module, rouvre le
lien et vérifie que la page répond toujours.

---

## 1. Normes et référentiels

### ISO/IEC/IEEE 29148:2018 — Ingénierie des exigences

- **Titre** : *Systems and software engineering — Life cycle processes — Requirements
  engineering*.
- **Édition** : 2e édition, novembre 2018. Confirmée en 2024 ; révision en cours.
- **Lien** : <https://www.iso.org/standard/72089.html>
- **Statut** : vérifié (métadonnées de la page officielle ISO lues le 4 décembre 2026).
- **Utilisée pour** : C-1 (besoin, parties prenantes, exigences) et C-2 (caractéristiques
  d'une exigence, gestion des exigences).
- **Ce qu'elle apporte** : un cadre commun pour transformer un besoin en exigences
  vérifiables, avec des critères de qualité et des informations à produire.

### ISO 31000:2018 — Management du risque

- **Titre** : *Risk management — Guidelines*.
- **Édition** : 2e édition, février 2018. Confirmée en 2023.
- **Lien** : <https://www.iso.org/standard/31000>
- **Statut** : vérifié indirectement (page officielle bloquée aux robots, HTTP 403 ; métadonnées confirmées via la page du comité ISO/TC 262 et le moteur de recherche).
- **Utilisée pour** : C-1, registre des risques.
- **Ce qu'elle apporte** : les principes et le processus de gestion du risque :
  identification, analyse, évaluation, traitement, surveillance.

### ISO/IEC 25010:2023 — Modèle de qualité du produit

- **Titre** : *Systems and software engineering — Systems and software Quality
  Requirements and Evaluation (SQuaRE) — Product quality model*.
- **Édition** : 2e édition, novembre 2023.
- **Lien** : <https://www.iso.org/standard/78176.html>
- **Statut** : vérifié (métadonnées de la page officielle ISO lues le 4 décembre 2026).
- **Utilisée pour** : C-2, exigences non fonctionnelles.
- **Ce qu'elle apporte** : un modèle de référence pour décrire, mesurer et évaluer la
  qualité d'un produit logiciel.

### IIBA BABOK Guide v3 — Analyse métier

- **Titre** : *A Guide to the Business Analysis Body of Knowledge (BABOK Guide)*,
  version 3.
- **Éditeur** : International Institute of Business Analysis (IIBA).
- **Lien** : <https://www.iiba.org/knowledgehub/business-analysis-body-of-knowledge-babok-guide/>
- **Statut** : vérifié (page officielle IIBA).
- **Utilisée pour** : C-1 et C-2.
- **Ce qu'elle apporte** : les techniques d'analyse de l'état actuel, d'évaluation des
  risques, de comparaison d'options, de critères d'acceptation, de user stories, de
  dictionnaire de données et de matrice de rôles.

### OWASP ASVS 5.0.0 — Vérification de la sécurité applicative

- **Titre** : *OWASP Application Security Verification Standard*.
- **Version** : 5.0.0, publiée le 30 mai 2025.
- **Lien** : <https://asvs.owasp.org/>
- **Statut** : vérifié (site officiel OWASP ASVS).
- **Utilisée pour** : C-1 (faisabilité sécurité) et C-2 (exigences de sécurité).
- **Ce qu'elle apporte** : une liste de vérifications de sécurité classées, utilisable
  pour formuler des exigences et des critères d'acceptation.

### OWASP Top 10:2025

- **Titre** : *OWASP Top 10:2025*.
- **Version** : 2025 (la version 2021 est remplacée).
- **Lien** : <https://owasp.org/Top10/>
- **Statut** : vérifié (site officiel OWASP, version 2025 consultée le 4 décembre 2026).
- **Utilisée pour** : C-1 (faisabilité sécurité), C-2 (exigences de sécurité) et C-7
  (sensibilisation aux risques web).
- **Ce qu'elle apporte** : les dix grandes familles de risques de sécurité des
  applications web. Ce n'est pas une méthode d'audit complète. La version 2025 ajoute
  la chaîne d'approvisionnement logicielle et la mauvaise gestion des conditions
  exceptionnelles.

### RFC 9457 — Problem Details for HTTP APIs

- **Titre** : *Problem Details for HTTP APIs*.
- **Date** : juillet 2023.
- **Lien** : <https://www.rfc-editor.org/rfc/rfc9457.html>
- **Statut** : vérifié (RFC Editor).
- **Utilisée pour** : C-2, quand un critère d'acceptation touche une réponse d'erreur.
- **Ce qu'elle apporte** : un format stable pour les erreurs d'API (`type`, `title`,
  `status`, `detail`, `instance`).

### OpenAPI Specification v3.1.0

- **Titre** : *OpenAPI Specification v3.1.0*.
- **Éditeur** : OpenAPI Initiative.
- **Date** : 15 février 2021.
- **Lien** : <https://spec.openapis.org/oas/v3.1.0.html>
- **Statut** : vérifié (page officielle de la spécification).
- **Utilisée pour** : C-2, exigence technique T-01 (contrat d'API).
- **Ce qu'elle apporte** : le standard de description d'une API HTTP, indépendant du
  langage et des outils.

### OMG UML 2.5.1 — Unified Modeling Language

- **Titre** : *Unified Modeling Language (UML), version 2.5.1*.
- **Éditeur** : Object Management Group (OMG).
- **Date** : décembre 2017 (document formel `formal/17-12-05`).
- **Lien** : <https://www.omg.org/spec/UML/2.5.1/>
- **Statut** : vérifié (page officielle OMG ouverte le 4 décembre 2026).
- **Utilisée pour** : C-4 (cas d'utilisation, classes, séquence, activité, états,
  déploiement).
- **Ce qu'elle apporte** : la spécification officielle des diagrammes UML et de leur
  notation.

---

## 2. Livres de référence

### Software Requirements — Karl Wiegers et Joy Beatty

- **Titre** : *Software Requirements*.
- **Auteurs** : Karl Wiegers, Joy Beatty.
- **Édition** : 3e édition, Microsoft Press, 2013. ISBN 978-0-7356-7966-5.
- **Lien** : <https://www.microsoftpressstore.com/store/software-requirements-9780735679665>
- **Statut** : vérifié (page de l'éditeur Microsoft Press).
- **Utilisée pour** : C-1 et C-2.
- **Ce qu'elle apporte** : les bonnes pratiques de développement et de gestion des
  exigences : exigences métier, élicitation, rédaction, priorisation, validation,
  gestion des changements et des risques.

### User Stories Applied — Mike Cohn

- **Titre** : *User Stories Applied: For Agile Software Development*.
- **Auteur** : Mike Cohn.
- **Édition** : Addison-Wesley Professional, 2004. ISBN 978-0-321-20568-1.
- **Lien** : <https://www.pearson.com/en-us/subject-catalog/p/user-stories-applied-for-agile-software-development/P200000009116/9780321205681>
- **Statut** : vérifié (page de l'éditeur Pearson).
- **Utilisée pour** : C-2, user stories.
- **Ce qu'elle apporte** : le format, les usages et les limites des user stories dans un
  développement agile.

### La méthode Merise — Tardieu, Rochfeld, Colletti

- **Titre** : *La méthode Merise*, tome 1 : *Principes et outils*.
- **Auteurs** : Hubert Tardieu, Arnold Rochfeld, René Colletti.
- **Édition** : Éditions d'Organisation, 1983. ISBN 2-7081-0551-5.
- **Lien** : <https://www.sudoc.fr/01849692X>
- **Statut** : vérifié (notice Sudoc, catalogue bibliographique universitaire).
- **Utilisée pour** : C-3.
- **Ce qu'elle apporte** : l'ouvrage fondateur de la méthode Merise, avec les niveaux
  conceptuel, logique et physique.

### Ingénierie des systèmes d'information : Merise deuxième génération

- **Titre** : *Ingénierie des systèmes d'information : Merise deuxième génération*.
- **Auteurs** : Dominique Nanci, Bernard Espinasse, avec Bernard Cohen, J.-C.
  Asselborn et Henri Heckenroth.
- **Édition** : 4e édition, Vuibert, 2001. ISBN 2-7117-8674-9.
- **Lien** : <https://pageperso.lis-lab.fr/bernard.espinasse/index.php/livre-merise/>
- **PDF libre** : <https://pageperso.lis-lab.fr/bernard.espinasse/wp-content/uploads/2021/12/LivreMerisePDF-total-12sept14.pdf>
- **Statut** : vérifié (page de l'auteur et du laboratoire LIS).
- **Utilisée pour** : C-3.
- **Ce qu'elle apporte** : une présentation complète et actualisée de Merise, avec la
  modélisation conceptuelle, logique et physique des données. Les auteurs ont récupéré
  leurs droits et proposent le téléchargement gratuit.

### A Relational Model of Data for Large Shared Data Banks — E. F. Codd

- **Titre** : *A Relational Model of Data for Large Shared Data Banks*.
- **Auteur** : Edgar F. Codd.
- **Publication** : *Communications of the ACM*, vol. 13, no 6, juin 1970, p. 377-387.
- **DOI** : <https://doi.org/10.1145/362384.362685>
- **Statut** : vérifié (DOI et notice ACM).
- **Utilisée pour** : C-3, origine du modèle relationnel.
- **Ce qu'elle apporte** : la définition du modèle relationnel, des relations et de la
  normalisation à l'origine des bases relationnelles.

### UML Distilled — Martin Fowler

- **Titre** : *UML Distilled: A Brief Guide to the Standard Object Modeling Language*.
- **Auteur** : Martin Fowler.
- **Édition** : 3e édition, Addison-Wesley Professional, 2003 (copyright 2004).
  ISBN 978-0-321-19368-1.
- **Lien** : <https://www.informit.com/store/uml-distilled-a-brief-guide-to-the-standard-object-9780321193681>
  et page de l'auteur : <https://martinfowler.com/books/uml.html>
- **Statut** : vérifié (page de l'éditeur InformIT et page de l'auteur).
- **Utilisée pour** : C-4.
- **Ce qu'elle apporte** : une présentation courte et pratique des principaux
  diagrammes UML et de leur usage.

### Domain-Driven Design — Eric Evans

- **Titre** : *Domain-Driven Design: Tackling Complexity in the Heart of Software*.
- **Auteur** : Eric Evans.
- **Édition** : Addison-Wesley, 2003. ISBN 978-0-321-12521-7.
- **Lien** : <https://openlibrary.org/isbn/9780321125217>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : l'ouvrage fondateur du DDD : langage ubiquitaire, entités,
  objets valeur, agrégats, repositories, contextes et context map.

### Implementing Domain-Driven Design — Vaughn Vernon

- **Titre** : *Implementing Domain-Driven Design*.
- **Auteur** : Vaughn Vernon.
- **Édition** : Addison-Wesley, 2013. ISBN 978-0-321-83457-7.
- **Lien** : <https://www.google.com/books/edition/Implementing_Domain_driven_Design/aVJsAQAAQBAJ>
- **Statut** : vérifié (notice Google Books et extrait de l'éditeur Pearson).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : la mise en pratique du DDD : sous-domaines, contextes,
  agrégats, événements de domaine, architectures hexagonales.

### Learning Domain-Driven Design — Vlad Khononov

- **Titre** : *Learning Domain-Driven Design*.
- **Auteur** : Vlad Khononov.
- **Édition** : O'Reilly Media, 2021. ISBN 978-1-0981-0013-1.
- **Lien** : <https://openlibrary.org/isbn/9781098100131>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : un point d'entrée moderne au DDD, avec les cas où il ne faut
  pas l'appliquer.

### NoSQL Distilled — Sadalage et Fowler

- **Titre** : *NoSQL Distilled: A Brief Guide to the Emerging World of Polyglot
  Persistence*.
- **Auteurs** : Pramod J. Sadalage, Martin Fowler.
- **Édition** : Addison-Wesley Professional, 2012. ISBN 978-0-321-82662-6.
- **Lien** : <https://www.informit.com/store/nosql-distilled-a-brief-guide-to-the-emerging-world-9780321826626>
- **Statut** : vérifié (page de l'éditeur InformIT).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : les modèles NoSQL, le théorème CAP et la notion de polyglot
  persistence.

### Designing Data-Intensive Applications, 2e édition

- **Titre** : *Designing Data-Intensive Applications*.
- **Auteurs** : Martin Kleppmann, Chris Riccomini.
- **Édition** : O'Reilly Media, mars 2026. ISBN 978-1-0981-1906-5 (broché).
- **Lien** : <https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html>
- **Statut** : vérifié (page officielle de l'auteur, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : les compromis des systèmes de données : modèles, réplication,
  partitionnement, transactions, cohérence.

### Database Internals — Alex Petrov

- **Titre** : *Database Internals*.
- **Auteur** : Alex Petrov.
- **Édition** : O'Reilly Media, 2019. ISBN 978-1-4920-4034-7.
- **Lien** : <https://openlibrary.org/isbn/9781492040347>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : le fonctionnement interne des bases : stockage, index,
  journaux, réplication, consensus.

---

## 3. Articles et documentation officielle

### Bill Wake — INVEST in Good Stories, and SMART Tasks

- **Titre** : « INVEST in Good Stories, and SMART Tasks ».
- **Auteur** : Bill Wake.
- **Date** : 17 août 2003.
- **Lien** : <https://xp123.com/invest-in-good-stories-and-smart-tasks/>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-2, qualité d'une user story.
- **Ce qu'elle apporte** : les six critères INVEST : Independent, Negotiable, Valuable,
  Estimable, Small, Testable.

### Ron Jeffries — Card, Conversation, Confirmation

- **Titre** : « Essential XP: Card, Conversation, Confirmation ».
- **Auteur** : Ron Jeffries.
- **Lien** : <https://ronjeffries.com/xprog/articles/expcardconversationconfirmation/>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-2, les trois composantes d'une story.
- **Ce qu'elle apporte** : une story n'est pas un document complet ; elle est une carte,
  une conversation et une confirmation par des exemples ou des tests.

### Cucumber — Gherkin Reference

- **Titre** : *Gherkin Reference*.
- **Éditeur** : Cucumber.
- **Lien** : <https://cucumber.io/docs/gherkin/reference/>
- **Statut** : vérifié (documentation officielle).
- **Utilisée pour** : C-2, critères d'acceptation.
- **Ce qu'elle apporte** : la syntaxe `Feature`, `Scenario`, `Given`, `When`, `Then`,
  `And`, `But`, et les exemples exécutables.

### Agile Business Consortium — MoSCoW Prioritization

- **Titre** : « What is MoSCoW Prioritization? ».
- **Éditeur** : Agile Business Consortium.
- **Lien** : <https://www.agilebusiness.org/resource/what-is-moscow-prioritization/>
- **Statut** : vérifié (page officielle).
- **Utilisée pour** : C-2, priorisation.
- **Ce qu'elle apporte** : la définition des niveaux Must, Should, Could, Won't et les
  règles de priorisation.

### Scrum Guides — The Scrum Guide 2020

- **Titre** : *The Scrum Guide*.
- **Auteurs** : Ken Schwaber, Jeff Sutherland.
- **Date** : novembre 2020.
- **Lien** : <https://scrumguides.org/scrum-guide.html>
- **Statut** : vérifié (site officiel).
- **Utilisée pour** : C-2, Definition of Done et notion d'incrément.
- **Ce qu'elle apporte** : une définition formelle de « terminé » et de l'incrément
  utilisable par une équipe.

### PostgreSQL — Documentation 19

- **Pages utilisées** :
  - *Constraints* : <https://www.postgresql.org/docs/current/ddl-constraints.html>
  - *CREATE TABLE* : <https://www.postgresql.org/docs/current/sql-createtable.html>
  - *Partial Indexes* : <https://www.postgresql.org/docs/current/indexes-partial.html>
- **Statut** : vérifié (documentation officielle PostgreSQL).
- **Utilisée pour** : C-3, MPD et contraintes.
- **Ce qu'elle apporte** : la syntaxe et le comportement des contraintes `CHECK`,
  `NOT NULL`, `UNIQUE`, clés primaires, clés étrangères et index partiels.

### Wikipédia en français — Merise (informatique)

- **Titre** : « Merise (informatique) ».
- **Lien** : <https://fr.wikipedia.org/wiki/Merise_(informatique)>
- **Statut** : vérifié (page consultée), mais l'article signale lui-même un manque de
  sources.
- **Utilisée pour** : C-3, vue d'ensemble des niveaux conceptuel, logique et physique.
- **Ce qu'elle apporte** : un point d'entrée rapide. Les ouvrages de Tardieu et de
  Nanci/Espinasse restent les références principales.

### C4 model — Simon Brown

- **Titre** : *The C4 model for visualising software architecture*.
- **Auteur** : Simon Brown.
- **Lien** : <https://c4model.com/>
- **Statut** : vérifié (site officiel ouvert le 4 décembre 2026).
- **Utilisée pour** : C-4, niveaux contexte, conteneurs, composants et code.
- **Ce qu'elle apporte** : la définition des quatre niveaux, des diagrammes de
  déploiement et dynamiques, et des conseils de notation.

### InfoQ — The C4 Model for Software Architecture

- **Titre** : « The C4 Model for Software Architecture ».
- **Auteur** : Simon Brown.
- **Date** : 25 juin 2018.
- **Lien** : <https://www.infoq.com/articles/C4-architecture-model/>
- **Statut** : vérifié (article ouvert le 4 décembre 2026).
- **Utilisée pour** : C-4.
- **Ce qu'elle apporte** : une présentation synthétique des quatre niveaux et de la
  notation C4.

### Mermaid — documentation des diagrammes

- **Titre** : *Diagram syntax*.
- **Éditeur** : Mermaid.
- **Liens** : <https://mermaid.js.org/syntax/classDiagram.html> et pages voisines
  (séquence, états, flux, C4, entité-relation).
- **Statut** : vérifié (documentation officielle ouverte le 4 décembre 2026).
- **Utilisée pour** : C-4 et tous les diagrammes Mermaid du dossier.
- **Ce qu'elle apporte** : la syntaxe exacte des diagrammes rendus dans les guides.

### PlantUML — référence du langage

- **Titre** : *PlantUML Language Reference Guide*.
- **Éditeur** : PlantUML.
- **Lien** : <https://plantuml.com/>
- **Statut** : vérifié (site officiel).
- **Utilisée pour** : C-4, notation UML complète (cas d'utilisation, déploiement).
- **Ce qu'elle apporte** : la syntaxe des diagrammes UML que Mermaid ne couvre pas
  entièrement.

### EventStorming — site officiel

- **Titre** : *EventStorming*.
- **Éditeur** : Avanscoperta / Alberto Brandolini.
- **Lien** : <https://www.eventstorming.com/>
- **Statut** : vérifié (site officiel ouvert le 4 décembre 2026).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : la présentation des formats d'atelier et des ressources.

### Introducing EventStorming — Alberto Brandolini

- **Titre** : *Introducing EventStorming: An act of Deliberate Collective Learning*.
- **Auteur** : Alberto Brandolini.
- **Édition** : Leanpub, version du 26 août 2021 (livre en cours de rédaction).
- **Lien** : <https://leanpub.com/introducing_eventstorming>
- **Statut** : vérifié (page Leanpub et page de l'auteur).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : la méthode d'atelier, les briques et le déroulé.

### Martin Fowler — Ubiquitous Language

- **Titre** : « Ubiquitous Language ».
- **Auteur** : Martin Fowler.
- **Date** : 31 octobre 2006.
- **Lien** : <https://martinfowler.com/bliki/UbiquitousLanguage.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : la définition du langage ubiquitaire et son lien avec le
  modèle du domaine.

### Martin Fowler — Bounded Context

- **Titre** : « Bounded Context ».
- **Auteur** : Martin Fowler.
- **Date** : 15 janvier 2014.
- **Lien** : <https://martinfowler.com/bliki/BoundedContext.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : une explication courte et précise de la frontière la plus
  importante du DDD.

### Microsoft Learn — Use Domain Analysis to Model Microservices

- **Titre** : *Use Domain Analysis to Model Microservices*.
- **Éditeur** : Microsoft Learn (Azure Architecture Center).
- **Date** : mis à jour le 30 mai 2026.
- **Lien** : <https://learn.microsoft.com/en-us/azure/architecture/microservices/model/domain-analysis>
- **Statut** : vérifié (page ouverte le 4 décembre 2026).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : sous-domaines cœur, soutien, génériques, contextes et context
  map, relations entre contextes.

### Microsoft Learn — Tactical Domain-Driven Design

- **Titre** : *Tactical Domain-Driven Design*.
- **Éditeur** : Microsoft Learn (Azure Architecture Center).
- **Lien** : <https://learn.microsoft.com/en-us/azure/architecture/microservices/model/tactical-domain-driven-design>
- **Statut** : vérifié (page ouverte le 4 décembre 2026).
- **Utilisée pour** : C-5.
- **Ce qu'elle apporte** : entités, agrégats et services de domaine.

### Microsoft Learn — Understand Data Models

- **Titre** : *Understand Data Models*.
- **Éditeur** : Microsoft Learn (Azure Architecture Center).
- **Date** : mis à jour le 25 novembre 2026.
- **Lien** : <https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview>
- **Statut** : vérifié (page ouverte le 4 décembre 2026).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : définitions et comparaison des modèles relationnel, document,
  clé-valeur, colonnes, graphe, séries temporelles et vecteurs, avec des heuristiques de
  choix.

### PostgreSQL — JSON Types

- **Titre** : *Documentation : JSON Types*.
- **Lien** : <https://www.postgresql.org/docs/current/datatype-json.html>
- **Statut** : vérifié (documentation officielle PostgreSQL).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : types `json` et `jsonb`, index GIN, conception de documents.

### PostgreSQL — Index Types

- **Titre** : *Documentation : Index Types*.
- **Lien** : <https://www.postgresql.org/docs/current/indexes-types.html>
- **Statut** : vérifié (documentation officielle PostgreSQL).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : index B-tree, GIN, GiST et leurs usages.

### PostgreSQL — Full Text Search

- **Titre** : *Documentation : Full Text Search*.
- **Lien** : <https://www.postgresql.org/docs/current/textsearch.html>
- **Statut** : vérifié (documentation officielle PostgreSQL).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : recherche texte native avec `tsvector` et `tsquery`, sans
  moteur séparé.

### PostGIS — Documentation

- **Titre** : *PostGIS Documentation*.
- **Lien** : <https://postgis.net/docs/>
- **Statut** : vérifié (documentation officielle PostGIS, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : types géographiques, index spatiaux et requêtes de distance
  dans PostgreSQL.

### Redis — dépôt officiel

- **Titre** : *redis/redis*.
- **Lien** : <https://github.com/redis/redis>
- **Statut** : vérifié (dépôt GitHub officiel, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : exemple de base clé-valeur en mémoire, utilisée pour le cache
  et les sessions.

### MongoDB — Data Modeling

- **Titre** : *Data Modeling in MongoDB*.
- **Lien** : <https://www.mongodb.com/docs/manual/data-modeling/>
- **Statut** : vérifié (documentation officielle MongoDB).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : modèle document, imbrication, référencement, principe « les
  données accédées ensemble sont stockées ensemble ».

### Apache Cassandra — Documentation

- **Titre** : *Cassandra Documentation*.
- **Lien** : <https://cassandra.apache.org/doc/latest/>
- **Statut** : vérifié (documentation officielle Apache Cassandra).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : modèle en colonnes, modélisation à partir des requêtes,
  architecture distribuée.

### Neo4j — Graph database concepts

- **Titre** : *Graph database concepts*.
- **Lien** : <https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/>
- **Statut** : vérifié (documentation officielle Neo4j).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : nœuds, relations, propriétés, parcours.

### TimescaleDB — Documentation

- **Titre** : *TimescaleDB Documentation*.
- **Lien** : <https://docs.timescale.com/>
- **Statut** : vérifié (documentation officielle).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : extension PostgreSQL pour les séries temporelles : hypertables,
  agrégats continus, compression, rétention.

### pgvector — recherche vectorielle pour PostgreSQL

- **Titre** : *Open-source vector similarity search for Postgres*.
- **Lien** : <https://github.com/pgvector/pgvector>
- **Statut** : vérifié (dépôt officiel).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : recherche exacte et approximative, index HNSW et IVFFlat.

### Milvus — What is Milvus

- **Titre** : *What is Milvus*.
- **Lien** : <https://milvus.io/docs/overview.md>
- **Statut** : vérifié (documentation officielle Milvus).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : base vectorielle, recherche ANN, filtrage et recherche
  hybride.

### Gilbert et Lynch — Brewer's conjecture (CAP)

- **Titre** : « Brewer's conjecture and the feasibility of consistent, available,
  partition-tolerant web services ».
- **Auteurs** : Seth Gilbert, Nancy Lynch.
- **Publication** : *ACM SIGACT News*, vol. 33, no 2, juin 2002, p. 51-59.
- **DOI** : <https://doi.org/10.1145/564585.564601>
- **Statut** : vérifié (DOI et notice ACM).
- **Utilisée pour** : C-6.
- **Ce qu'elle apporte** : l'énoncé formel du théorème CAP et ses conséquences.

---

## 3 bis. Sources ajoutées pour C-7, C-8 et C-9

### NIST SP 800-63B-4 — Authentification et gestion des authentificateurs

- **Titre** : *Digital Identity Guidelines: Authentication and Authenticator Management*.
- **Édition** : NIST Special Publication 800-63B-4, juillet 2025.
- **Lien** : <https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63b-4.pdf>
- **Statut** : vérifié (page officielle NIST, PDF consulté le 4 décembre 2026).
- **Utilisée pour** : C-7, authentification et mots de passe.
- **Ce qu'elle apporte** : longueur minimale des mots de passe, blocage des mots de passe
  compromis, suppression des règles de composition et du changement périodique, MFA,
  gestion des sessions.

### NIST SP 800-218 — Secure Software Development Framework (SSDF) 1.1

- **Titre** : *Secure Software Development Framework (SSDF) Version 1.1: Recommendations
  for Mitigating the Risk of Software Vulnerabilities*.
- **Édition** : NIST Special Publication 800-218, février 2022.
- **Lien** : <https://csrc.nist.gov/pubs/sp/800/218/final>
- **Statut** : vérifié (page officielle NIST CSRC).
- **Utilisée pour** : C-7 et C-9, pratiques de développement sûr.
- **Ce qu'elle apporte** : quatre groupes de pratiques (préparer l'organisation, protéger
  le logiciel, produire un logiciel sûr, répondre aux vulnérabilités) utilisables avec
  n'importe quel cycle de vie.

### Règlement (UE) 2016/679 — RGPD

- **Titre** : *Règlement (UE) 2016/679 du Parlement européen et du Conseil du 27 avril
  2016 relatif à la protection des personnes physiques à l'égard du traitement des
  données à caractère personnel* (RGPD).
- **Date** : 27 avril 2016 ; applicable depuis le 25 mai 2018.
- **Lien** : <https://eur-lex.europa.eu/eli/reg/2016/679/oj>
- **Statut** : vérifié (EUR-Lex, texte officiel).
- **Utilisée pour** : C-7, données personnelles.
- **Ce qu'elle apporte** : principes de l'article 5, protection dès la conception et par
  défaut (article 25), sécurité du traitement (article 32), violation de données
  (articles 33 et 34), analyse d'impact (article 35).

### CNIL — Les six grands principes du RGPD

- **Titre** : *Les six grands principes du RGPD*.
- **Éditeur** : CNIL.
- **Lien** : <https://www.cnil.fr/fr/comprendre-le-rgpd/les-six-grands-principes-du-rgpd>
- **Statut** : vérifié (page officielle CNIL, consultée le 4 décembre 2026).
- **Utilisée pour** : C-7, pédagogie des principes.
- **Ce qu'elle apporte** : finalité, minimisation, droits des personnes, durée de
  conservation, sécurité et responsabilité, expliqués simplement.

### CNIL — Les durées de conservation des données

- **Titre** : *Les durées de conservation des données*.
- **Éditeur** : CNIL.
- **Lien** : <https://www.cnil.fr/fr/les-durees-de-conservation-des-donnees>
- **Statut** : vérifié (page officielle CNIL, mise à jour du 2 avril 2026).
- **Utilisée pour** : C-7, cycle de vie et purge.
- **Ce qu'elle apporte** : base active, archivage intermédiaire, archivage définitif,
  méthodes pour fixer une durée et effacer ou anonymiser.

### OWASP — Threat Modeling Cheat Sheet

- **Titre** : *Threat Modeling Cheat Sheet*.
- **Éditeur** : OWASP Cheat Sheet Series.
- **Lien** : <https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html>
- **Statut** : vérifié (documentation officielle OWASP, consultée le 4 décembre 2026).
- **Utilisée pour** : C-7, méthode de modélisation des menaces.
- **Ce qu'elle apporte** : les quatre questions, la modélisation par flux de données, le
  choix d'une technique, STRIDE, les réponses et la validation.

### OWASP — Secrets Management Cheat Sheet

- **Titre** : *Secrets Management Cheat Sheet*.
- **Éditeur** : OWASP Cheat Sheet Series.
- **Lien** : <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>
- **Statut** : vérifié (documentation officielle OWASP, consultée le 4 décembre 2026).
- **Utilisée pour** : C-7, secrets.
- **Ce qu'elle apporte** : cycle de vie, centralisation, moindre privilège, rotation,
  audit, intégration CI/CD et stockage chiffré.

### OWASP — Password Storage Cheat Sheet

- **Titre** : *Password Storage Cheat Sheet*.
- **Éditeur** : OWASP Cheat Sheet Series.
- **Lien** : <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- **Statut** : vérifié (documentation officielle OWASP, consultée le 4 décembre 2026).
- **Utilisée pour** : C-7, stockage des mots de passe.
- **Ce qu'elle apporte** : Argon2id en premier choix, scrypt, bcrypt pour l'existant,
  PBKDF2 si nécessaire, sel unique et paramètres minimaux.

### Microsoft Learn — STRIDE

- **Titre** : *Threats - Microsoft Threat Modeling Tool*.
- **Éditeur** : Microsoft Learn.
- **Lien** : <https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats>
- **Statut** : vérifié (page officielle Microsoft, mise à jour du 25 août 2022).
- **Utilisée pour** : C-7, STRIDE.
- **Ce qu'elle apporte** : la description officielle des six catégories STRIDE et leur
  lien avec les propriétés de sécurité.

### Saltzer et Schroeder — The Protection of Information in Computer Systems

- **Titre** : « The Protection of Information in Computer Systems ».
- **Auteurs** : Jerome H. Saltzer, Michael D. Schroeder.
- **Publication** : *Proceedings of the IEEE*, vol. 63, no 9, septembre 1975,
  p. 1278-1308.
- **DOI** : <https://doi.org/10.1109/PROC.1975.9939>
- **Version lisible** : <https://web.mit.edu/Saltzer/www/publications/protection>
- **Statut** : vérifié (DOI IEEE et page de l'auteur au MIT).
- **Utilisée pour** : C-7, principes de conception sûre.
- **Ce qu'elle apporte** : moindre privilège, défense en profondeur, échec sûr, médiation
  complète, économie de mécanisme, séparation des privilèges et ouverture du design.

### Martin Fowler — Monolith First

- **Titre** : « Monolith First ».
- **Auteur** : Martin Fowler.
- **Date** : 3 juin 2015.
- **Lien** : <https://martinfowler.com/bliki/MonolithFirst.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-8, choix du monolithe au démarrage.
- **Ce qu'elle apporte** : l'observation que les réussites en microservices partent
  souvent d'un monolithe, et l'argument du découpage progressif.

### Martin Fowler — Microservice Premium

- **Titre** : « Microservice Premium ».
- **Auteur** : Martin Fowler.
- **Date** : 13 mai 2015.
- **Lien** : <https://martinfowler.com/bliki/MicroservicePremium.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-8, coût des services.
- **Ce qu'elle apporte** : le coût de productivité des microservices et la règle « ne pas
  les envisager sans un système trop complexe pour un monolithe ».

### Martin Fowler — Microservice Trade-Offs

- **Titre** : « Microservice Trade-Offs ».
- **Auteur** : Martin Fowler.
- **Date** : 1er juillet 2015.
- **Lien** : <https://martinfowler.com/articles/microservice-trade-offs.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-8, compromis.
- **Ce qu'elle apporte** : bénéfices, coûts et conditions d'un découpage en services.

### Microsoft Learn — Architecture Styles

- **Titre** : *Architecture Styles*.
- **Éditeur** : Microsoft Learn (Azure Architecture Center).
- **Lien** : <https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, comparaison des styles.
- **Ce qu'elle apporte** : N-tiers, web-queue-worker, microservices, event-driven, big
  data et big compute, avec dépendances et domaines adaptés.

### Microsoft Learn — Microservices Architecture Style

- **Titre** : *Microservices Architecture Style*.
- **Éditeur** : Microsoft Learn (Azure Architecture Center).
- **Lien** : <https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices>
- **Statut** : vérifié (page officielle, mise à jour du 30 juin 2025).
- **Utilisée pour** : C-8, composants et défis des microservices.
- **Ce qu'elle apporte** : services autonomes, contexte borné, orchestration,
  observabilité, anti-patterns.

### Microsoft Learn — Cost Optimization

- **Titre** : *Design review checklist for Cost Optimization*.
- **Éditeur** : Microsoft Learn (Azure Well-Architected Framework).
- **Lien** : <https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/checklist>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, modèle de coût.
- **Ce qu'elle apporte** : culture de responsabilité financière, modèle de coût, collecte
  des coûts, alertes, optimisation des composants et des environnements.

### Microsoft Learn — Get the best rates from providers

- **Titre** : *Architecture strategies for getting the best rates from providers*.
- **Éditeur** : Microsoft Learn (Azure Well-Architected Framework).
- **Lien** : <https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/get-best-rates>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, engagement et modèles de facturation.
- **Ce qu'elle apporte** : consommation, engagement, réservations, licences et remises.

### AWS — Savings Plans

- **Titre** : *What are Savings Plans?*.
- **Éditeur** : Amazon Web Services.
- **Lien** : <https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html>
- **Statut** : vérifié (documentation officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, engagement.
- **Ce qu'elle apporte** : engagement de 1 ou 3 ans, remises, options de paiement,
  absence d'annulation pendant la durée.

### AWS — Reserved Instances

- **Titre** : *Reserved Instances for Amazon EC2 overview*.
- **Éditeur** : Amazon Web Services.
- **Lien** : <https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-reserved-instances.html>
- **Statut** : vérifié (documentation officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, renouvellement et expiration.
- **Ce qu'elle apporte** : engagement de 1 ou 3 ans, absence de renouvellement
  automatique, retour au prix à l'usage à l'expiration.

### AWS — Data Transfer

- **Titre** : *Amazon EC2 On-Demand Pricing — Data Transfer*.
- **Éditeur** : Amazon Web Services.
- **Lien** : <https://aws.amazon.com/ec2/pricing/on-demand/>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, coûts cachés.
- **Ce qu'elle apporte** : trafic entrant gratuit, trafic sortant facturé, transferts
  entre zones et régions, franchise mensuelle.

### OVHcloud — Domain names

- **Titre** : *Domain name: Choose, buy a domain name*.
- **Éditeur** : OVHcloud.
- **Lien** : <https://www.ovhcloud.com/en/domains/>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, prix d'appel et prix de renouvellement.
- **Ce qu'elle apporte** : affichage du prix de création, du prix de renouvellement et des
  frais de restauration selon l'extension.

### Hetzner — Cloud pricing

- **Titre** : *Cloud pricing*.
- **Éditeur** : Hetzner.
- **Lien** : <https://www.hetzner.com/cloud/prices/>
- **Statut** : vérifié (page officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-8, facturation horaire et plafond mensuel.
- **Ce qu'elle apporte** : prix horaire, prix mensuel plafond, trafic inclus, absence de
  durée minimale, facturation des serveurs arrêtés.

### HashiCorp — Vault Documentation

- **Titre** : *Vault Documentation*.
- **Éditeur** : HashiCorp.
- **Lien** : <https://developer.hashicorp.com/vault/docs>
- **Statut** : vérifié (documentation officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-7 et C-8, gestion des secrets.
- **Ce qu'elle apporte** : stockage centralisé, contrôle d'accès, rotation, audit,
  génération de credentials à la demande.

### The Twelve-Factor App

- **Titre** : *The Twelve-Factor App*.
- **Auteur** : Adam Wiggins.
- **Dernière mise à jour** : 2017.
- **Lien** : <https://12factor.net/>
- **Statut** : vérifié (site officiel, consulté le 4 décembre 2026).
- **Utilisée pour** : C-8, configuration, processus sans état, parité dev/prod.
- **Ce qu'elle apporte** : douze facteurs pour une application déployable et scalable.

### Agile Alliance — Manifeste agile et principes

- **Titre** : *Manifesto for Agile Software Development* et *12 Principles Behind the
  Agile Manifesto*.
- **Date** : 2001.
- **Liens** : <https://agilealliance.org/agile101/the-agile-manifesto/> et
  <https://agilealliance.org/agile101/12-principles-behind-the-agile-manifesto>
- **Statut** : vérifié (pages officielles, consultées le 4 décembre 2026).
- **Utilisée pour** : C-9, valeurs et principes.
- **Ce qu'elle apporte** : les quatre valeurs et les douze principes.

### Martin Fowler — Test Pyramid

- **Titre** : « Test Pyramid ».
- **Auteur** : Martin Fowler.
- **Date** : 1er mai 2012.
- **Lien** : <https://martinfowler.com/bliki/TestPyramid.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-9, stratégie de tests.
- **Ce qu'elle apporte** : beaucoup de tests unitaires, quelques tests de service, peu de
  tests d'interface, et la notion de tests sous-cutanés.

### Ham Vocke / Martin Fowler — The Practical Test Pyramid

- **Titre** : « The Practical Test Pyramid ».
- **Auteur** : Ham Vocke.
- **Date** : 26 février 2018.
- **Lien** : <https://martinfowler.com/articles/practical-test-pyramid.html>
- **Statut** : vérifié (article publié sur martinfowler.com).
- **Utilisée pour** : C-9, mise en pratique.
- **Ce qu'elle apporte** : niveaux de test, tests de contrat, anti-pattern « glace »,
  équilibre entre rapidité et confiance.

### Martin Fowler — On the Diverse And Fantastical Shapes of Testing

- **Titre** : « On the Diverse And Fantastical Shapes of Testing ».
- **Auteur** : Martin Fowler.
- **Date** : 2 juin 2021.
- **Lien** : <https://martinfowler.com/articles/2021-test-shapes.html>
- **Statut** : vérifié (article de l'auteur).
- **Utilisée pour** : C-9, limites de la pyramide.
- **Ce qu'elle apporte** : comparaison pyramide, honeycomb et trophy, et critique des
  catégories floues.

### ISO/IEC/IEEE 29119-1:2022 — Concepts généraux du test

- **Titre** : *Software and systems engineering — Software testing — Part 1: General
  concepts*.
- **Édition** : 2e édition, janvier 2022.
- **Lien** : <https://www.iso.org/standard/81291.html>
- **Statut** : vérifié (page officielle ISO, consultée le 4 décembre 2026).
- **Utilisée pour** : C-9, concepts de test.
- **Ce qu'elle apporte** : vocabulaire et concepts communs de la série 29119.

### ISO/IEC/IEEE 29119-2:2021 — Processus de test

- **Titre** : *Software and systems engineering — Software testing — Part 2: Test
  processes*.
- **Édition** : 2e édition, octobre 2021.
- **Lien** : <https://www.iso.org/standard/79428.html>
- **Statut** : vérifié (page officielle ISO, consultée le 4 décembre 2026).
- **Utilisée pour** : C-9, processus et approche fondée sur le risque.
- **Ce qu'elle apporte** : processus de gouvernance, de management et de test dynamique,
  utilisables avec tout cycle de vie.

### ISO/IEC/IEEE 29119-3:2021 — Documentation de test

- **Titre** : *Software and systems engineering — Software testing — Part 3: Test
  documentation*.
- **Édition** : 2e édition, octobre 2021.
- **Lien** : <https://www.iso.org/standard/79429.html>
- **Statut** : vérifié (page officielle ISO, consultée le 4 décembre 2026).
- **Utilisée pour** : C-9, documents de test.
- **Ce qu'elle apporte** : modèles de documentation produits par les processus de test.

### Adam Shostack — Threat Modeling: Designing for Security

- **Titre** : *Threat Modeling: Designing for Security*.
- **Auteur** : Adam Shostack.
- **Édition** : Wiley, 2014. ISBN 978-1-118-80999-0.
- **Lien** : <https://openlibrary.org/isbn/9781118809990>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-7.
- **Ce qu'elle apporte** : méthode concrète de modélisation des menaces, STRIDE, arbres
  d'attaque, priorisation et remédiation.

### Ross Anderson — Security Engineering, 3e édition

- **Titre** : *Security Engineering: A Guide to Building Dependable Distributed Systems*.
- **Auteur** : Ross J. Anderson.
- **Édition** : 3e édition, Wiley, 2020. ISBN 978-1-119-64278-7.
- **Lien** : <https://openlibrary.org/isbn/9781119642787>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-7.
- **Ce qu'elle apporte** : modèles de menace, contrôle d'accès, cryptographie, sécurité
  réseau et système, facteur humain.

### Sam Newman — Building Microservices, 2e édition

- **Titre** : *Building Microservices*.
- **Auteur** : Sam Newman.
- **Édition** : 2e édition, O'Reilly Media, 2021. ISBN 978-1-4920-3402-5.
- **Lien** : <https://samnewman.io/books/building_microservices_2nd_edition>
- **Statut** : vérifié (page de l'auteur, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-8.
- **Ce qu'elle apporte** : découpage, communication, workflows, tests, déploiement,
  observabilité, sécurité, résilience.

### Sam Newman — Monolith to Microservices

- **Titre** : *Monolith to Microservices*.
- **Auteur** : Sam Newman.
- **Édition** : O'Reilly Media, 2019. ISBN 978-1-4920-4784-1.
- **Lien** : <https://openlibrary.org/isbn/9781492047841>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-8.
- **Ce qu'elle apporte** : migration progressive, seams, strangler fig, migration des
  données et signaux d'arrêt.

### Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani — Software Architecture: The Hard Parts

- **Titre** : *Software Architecture: The Hard Parts*.
- **Auteurs** : Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani.
- **Édition** : O'Reilly Media, 2021. ISBN 978-1-4920-8689-5.
- **Lien** : <https://openlibrary.org/isbn/9781492086895>
- **Statut** : vérifié (notice Open Library, reprise de `atlas/SOURCES.md`).
- **Utilisée pour** : C-8.
- **Ce qu'elle apporte** : compromis de découpage, propriété des données, contrats,
  workflows et transactions distribuées.

---

## 3 ter. Sources ajoutées pour C-10

Ces références complètent les sections précédentes pour le dossier complet : format des
dates, sémantique HTTP, contraintes PostgreSQL et risques propres aux API.

### RFC 3339 — Date and Time on the Internet: Timestamps

- **Titre** : *Date and Time on the Internet: Timestamps*.
- **Auteurs** : G. Klyne, C. Newman.
- **Date** : juillet 2002. Standard proposé ; mis à jour par la RFC 9557.
- **Lien** : <https://www.rfc-editor.org/rfc/rfc3339.html>
- **Statut** : vérifié (RFC Editor, page ouverte le 4 décembre 2026 ; date de publication
  24 juillet 2002).
- **Utilisée pour** : C-10, format `date-time` du contrat OpenAPI et horodatages des
  logs.
- **Ce qu'elle apporte** : un profil d'ISO 8601 pour les horodatages Internet, avec un
  fuseau explicite. JSON Schema et OpenAPI s'appuient sur ce format pour `date-time`.

### RFC 9110 — HTTP Semantics

- **Titre** : *HTTP Semantics* (STD 97).
- **Auteurs** : R. Fielding (éd.), M. Nottingham (éd.), J. Reschke (éd.).
- **Date** : juin 2022.
- **Lien** : <https://www.rfc-editor.org/rfc/rfc9110.html>
- **Statut** : vérifié (RFC Editor, page ouverte le 4 décembre 2026 ; publication
  6 juin 2022).
- **Utilisée pour** : C-10, méthodes, codes de statut et sémantique des réponses.
- **Ce qu'elle apporte** : la définition de référence des méthodes HTTP, des codes de
  statut et des en-têtes communs. Elle remplace plusieurs RFC antérieures (7230 à 7235).

### ISO 8601-1:2019 — Représentation des dates et heures

- **Titre** : *Date and time — Representations for information interchange — Part 1:
  Basic rules*.
- **Édition** : 1re édition, février 2019 ; confirmée en 2024 ; amendement 1 en 2022.
- **Lien** : <https://www.iso.org/standard/70907.html>
- **Statut** : vérifié (métadonnées de la page officielle ISO lues le 4 décembre 2026).
- **Utilisée pour** : C-10, choix du format des dates et des horodatages.
- **Ce qu'elle apporte** : les règles de base pour représenter dates, heures, durées et
  intervalles de façon non ambiguë.

### OWASP API Security Top 10:2023

- **Titre** : *OWASP API Security Top 10 — 2023*.
- **Édition** : deuxième édition, publiée en 2023.
- **Lien** : <https://owasp.org/API-Security/editions/2023/en/0x11-t10>
- **Statut** : vérifié (site officiel OWASP, page ouverte le 4 décembre 2026).
- **Utilisée pour** : C-10, revue des risques propres aux API.
- **Ce qu'elle apporte** : dix catégories de risques API, dont l'autorisation au niveau
  de l'objet (API1) et la consommation non maîtrisée des ressources (API4). C'est un
  document de sensibilisation, pas une méthode d'audit complète ; l'ASVS reste la
  référence pour les exigences vérifiables.

### PostgreSQL 19 — Constraints

- **Titre** : *PostgreSQL 19 Documentation — 5.5. Constraints*.
- **Édition** : documentation de PostgreSQL 19, consultée le 4 décembre 2026.
- **Lien** : <https://www.postgresql.org/docs/current/ddl-constraints.html>
- **Statut** : vérifié (page officielle PostgreSQL, section 5.5).
- **Utilisée pour** : C-10, contraintes `CHECK`, `UNIQUE`, clés étrangères et contraintes
  d'exclusion.
- **Ce qu'elle apporte** : le comportement réel des contraintes PostgreSQL, notamment
  l'impossibilité pour un `CHECK` de lire une autre table et l'usage des contraintes
  d'exclusion pour empêcher un chevauchement de périodes.

### OWASP Cheat Sheet Series — index

- **Titre** : *OWASP Cheat Sheet Series*.
- **Éditeur** : OWASP Foundation.
- **Lien** : <https://cheatsheetseries.owasp.org/>
- **Statut** : vérifié (site officiel OWASP, consulté le 4 décembre 2026).
- **Utilisée pour** : C-10, politiques de mots de passe, sessions et secrets.
- **Ce qu'elle apporte** : l'index des fiches pratiques, dont *Password Storage*,
  *Session Management* et *Secrets Management*, déjà citées dans la section 3 bis.

### Google SRE Book — Site Reliability Engineering

- **Titre** : *Site Reliability Engineering: How Google Runs Production Systems*.
- **Auteurs** : Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy.
- **Édition** : O'Reilly Media / Google, 2016. ISBN 978-1-4919-2912-4.
- **Lien** : <https://sre.google/sre-book/table-of-contents/> (gratuit).
- **Statut** : vérifié (page officielle Google, consultée le 4 décembre 2026).
- **Utilisée pour** : C-10, SLI/SLO, alerting et gestion d'incident.
- **Ce qu'elle apporte** : le vocabulaire de la fiabilité et les pratiques de
  surveillance, d'astreinte et de budget d'erreur.

### Grafana k6 — Documentation

- **Titre** : *Grafana k6 Documentation*.
- **Éditeur** : Grafana Labs.
- **Lien** : <https://grafana.com/docs/k6/latest/>.
- **Statut** : vérifié (documentation officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-10, tests de charge et mesure avant optimisation.
- **Ce qu'elle apporte** : l'écriture de scénarios, les seuils et l'interprétation
  des résultats de charge.

### OpenTelemetry — Documentation

- **Titre** : *OpenTelemetry Documentation*.
- **Éditeur** : OpenTelemetry Authors / CNCF.
- **Lien** : <https://opentelemetry.io/docs/>.
- **Statut** : vérifié (documentation officielle, consultée le 4 décembre 2026).
- **Utilisée pour** : C-10, traces, métriques et logs.
- **Ce qu'elle apporte** : les concepts d'API, de SDK, de collecteur et de
  propagation de contexte.

### Introducing EventStorming — page du livre

- **Titre** : *Introducing EventStorming: An act of Deliberate Collective Learning*.
- **Auteur** : Alberto Brandolini.
- **Lien** : <https://www.eventstorming.com/book/>.
- **Statut** : vérifié (page officielle du site EventStorming, consultée le
  4 décembre 2026).
- **Utilisée pour** : C-10, référence du livre en complément de la page Leanpub.
- **Ce qu'elle apporte** : la présentation du livre et de la méthode d'atelier.

### Correspondance module → sources principales

| Module | Sources principales |
|---|---|
| C-1 | ISO/IEC/IEEE 29148 ; ISO 31000 ; IIBA BABOK ; Wiegers et Beatty |
| C-2 | ISO/IEC/IEEE 29148 ; ISO/IEC 25010 ; OWASP ASVS ; RFC 9457 ; OpenAPI 3.1 ; Cohn |
| C-3 | Codd ; Tardieu, Rochfeld et Colletti ; Nanci et Espinasse ; PostgreSQL |
| C-4 | OMG UML 2.5.1 ; Fowler, *UML Distilled* ; C4 model ; Mermaid ; PlantUML |
| C-5 | Evans ; Vernon ; Khononov ; Brandolini ; Fowler (bounded context, langage ubiquitaire) ; Microsoft Learn |
| C-6 | DDIA ; *Database Internals* ; *NoSQL Distilled* ; documentation PostgreSQL, MongoDB, Cassandra, Neo4j, TimescaleDB, pgvector, Milvus |
| C-7 | OWASP ASVS ; OWASP Top 10:2025 ; OWASP API Security Top 10:2023 ; OWASP Cheat Sheets ; NIST SP 800-63B-4 ; NIST SP 800-218 ; RGPD ; CNIL ; Shostack ; Anderson |
| C-8 | Fowler (*Monolith First*, *Microservice Premium*) ; Microsoft Learn ; *Software Architecture: The Hard Parts* ; Newman ; AWS ; OVHcloud ; Hetzner ; Twelve-Factor |
| C-9 | Agile Alliance ; Scrum Guide 2020 ; Cohn ; Wake ; Jeffries ; Cucumber ; Fowler (*Test Pyramid*) ; ISO/IEC/IEEE 29119 ; NIST SSDF |
| C-10 | Toutes les précédentes, plus RFC 3339 ; RFC 9110 ; ISO 8601-1 ; PostgreSQL Constraints ; SRE Book ; OpenTelemetry ; k6 |

---

## 4. Sources non retenues ou non vérifiées

| Source | Problème constaté | Décision |
|---|---|---|
| Open Library — fiche de *User Stories Applied* | page bloquée par une vérification humaine lors de la consultation | remplacée par la page de l'éditeur Pearson |
| Pages marchandes de certains livres | contenu et prix changeants | non utilisées comme référence |
| Articles de blog non datés | impossible de vérifier la fraîcheur | non retenus |
| Extraits de cours payants | interdits par la règle du projet | non utilisés |

---

## 5. Comment re-vérifier une source

1. **Norme** : ouvrir la page officielle de l'organisme (ISO, IEEE, RFC Editor) et vérifier
   le numéro, le titre, l'édition et la date.
2. **Livre** : vérifier la notice d'une bibliothèque universitaire (Sudoc, Open Library)
   ou la page de l'éditeur, puis recouper l'ISBN.
3. **Article** : ouvrir la page, lire le titre, l'auteur et la date. Si la page bloque,
   chercher une version officielle ou un DOI.
4. **Documentation** : ouvrir la page de la version utilisée, pas seulement la page
   « latest ».
5. **Chiffre** : ne jamais recopier un chiffre sans sa source, sa date et son contexte.

---

## 6. Règles de fraîcheur

- Une norme reste valable jusqu'à sa révision : vérifie son statut sur le site officiel.
- Un livre de plus de cinq ans reste utile pour les concepts, pas pour la syntaxe d'un
  outil.
- Une documentation vivante doit être consultée dans la version du projet.
- Un article de blog doit être daté et relié à un problème réel.
- Une source non vérifiée ne doit pas devenir la référence principale d'un module.

---

## 7. Le mot de la fin

Les sources donnent le vocabulaire et les règles. Le projet donne le contexte. La valeur
vient de la rencontre des deux : un besoin réel, des règles écrites, des données
modélisées, puis des tests qui prouvent que tout tient.

Choisis une source, lis-la, applique-la à ton projet, puis vérifie ce que tu as écrit.
