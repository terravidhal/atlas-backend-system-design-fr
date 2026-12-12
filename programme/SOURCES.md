# Atlas des sources — architecture backend, du petit serveur au très grand système

> **But** : te donner, à toi et plus tard à de jeunes développeurs, un socle de sources **professionnelles et récentes** pour apprendre l'architecture backend par la pratique : partir simple, **mesurer**, trouver le goulot, ajouter **la plus petite brique** qui le règle, puis mesurer de nouveau.
>
> **Date de vérification** : 1er décembre 2026.
>
> **Règle de rigueur** : aucun titre, auteur, édition, lien ni chiffre n'est inventé. Chaque source a été ouverte ou interrogée via une API. Quand une page a bloqué la vérification, c'est écrit noir sur blanc : **non vérifié**.
>
> **GitHub** : les étoiles sont soit exactes (API GitHub), soit arrondies par le badge (`≈ 76 000`). Le dernier commit est une date exacte quand il a pu être lu. Ces chiffres bougent vite : ils servent à situer un dépôt, pas à le classer.
>
> **Livres** : les métadonnées viennent d'Open Library (titre, auteurs, année, éditeur) ou de la page officielle de l'auteur/éditeur. Une année peut varier de quelques mois selon l'impression ; c'est signalé quand c'est utile.

---

## Comment lire ce dossier

Le parcours est en cinq niveaux. À chaque niveau, choisis **un livre**, **un dépôt** et **deux ou trois articles**. Ne cherche pas à tout lire.

```mermaid
flowchart LR
    N0["N0 — Fondations<br/>HTTP, réseau, bases, NestJS"] --> N1["N1 — Construire et mesurer<br/>monolithe modulaire, tests de charge"]
    N1 --> N2["N2 — Fiabiliser<br/>SRE, résilience, données distribuées"]
    N2 --> N3["N3 — Spécialiser<br/>e-commerce, VTC, streaming, visio, chat, ML, paiements, recherche, billetterie"]
    N3 --> N4["N4 — Concevoir à très grande échelle<br/>system design, papers, retours d'entreprise"]
```

La méthode du dossier et la méthode des sources doivent rester liées :

```mermaid
flowchart TD
    M["1. Mesurer"] --> G["2. Trouver le goulot"]
    G --> P["3. Choisir la plus petite brique"]
    P --> I["4. Implémenter"]
    I --> M

    P -.-> L["Un livre pour le pattern"]
    P -.-> A["Un article d'entreprise qui montre le problème réel"]
    P -.-> R["Un dépôt de référence pour le code"]
```

**Légende** :

- **Vérifié** : page ouverte, contenu lu, statut HTTP 200.
- **Vérifié (métadonnées)** : données lues via une API (Open Library, GitHub, RFC Editor) sans lire toute la page.
- **Vérifié indirectement** : la page bloque les robots, mais ses métadonnées ont été lues via un service tiers.
- **Non vérifié** : la page a échoué, était bloquée ou n'existait pas. Ne pas s'appuyer dessus sans re-vérifier.

## Carte par niveau

| Niveau | Livres | Blogs / articles | Dépôts | Cours / plateformes |
|---|---|---|---|---|
| N0 — Fondations | Fundamentals of Software Architecture ; Clean Architecture ; System Design Interview vol. 1 | Amazon Builders' Library ; Stripe rate limiters | system-design-primer ; system-design-101 | roadmap.sh ; Devmaxx (Intro) |
| N1 — Construire et mesurer | Learning DDD ; Monolith to Microservices ; Building Microservices 2e | Shopify ; Uber DOMA ; Discord « billions » | nestjs/nest ; nestjs/cqrs ; k6 ; prometheus | Devmaxx ; ByteByteGo |
| N2 — Fiabiliser | DDIA ; Database Internals ; Understanding Distributed Systems ; SRE ; Release It! | Amazon Builders' Library ; Stripe online migrations ; Discord « trillions » | kafka ; etcd ; redis ; vitess ; toxiproxy ; opentelemetry-js | MIT 6.5840 ; SRE Book/Workbook |
| N3 — Spécialiser | System Design Interview vol. 1 et 2 ; Streaming Systems ; High Performance Browser Networking ; ML System Design Interview | Uber H3 ; Netflix ; WebRTC ; Discord ; vLLM ; Stripe ; Elastic ; Queue-it | uber/h3 ; pion/webrtc ; livekit ; vllm ; elasticsearch ; meilisearch | ByteByteGo ; Devmaxx (Advanced) |
| N4 — Très grande échelle | Software Architecture: The Hard Parts ; Microservices Patterns ; Security Engineering ; Building Secure and Reliable Systems | Netflix Tech Blog ; Uber Engineering ; Amazon Builders' Library | etcd ; cockroach ; vitess ; k3s ; chaos-mesh | MIT 6.5840 ; Cambridge ConcDisSys |

---

# 1. Livres de référence récents

Les livres de 2003 à 2020 restent utiles pour les **concepts** ; les livres de 2021 à 2026 montrent l'état actuel de la pratique. Les numéros de chapitre peuvent changer d'une édition à l'autre : vérifie la table des matières.

## 1.1 Architecture logicielle et découpage

### Fundamentals of Software Architecture

- **Auteurs** : Mark Richards, Neal Ford.
- **Édition** : O'Reilly Media, 2020. ISBN 978-1-4920-4345-4.
- **Lien** : <https://openlibrary.org/isbn/9781492043454>
- **Niveau** : Débuter → Progresser.
- **Ce qu'il apporte** : le vocabulaire de l'architecte : caractéristiques qualité, modularité, couplage, styles d'architecture, compromis, diagrammes, documentation. C'est le livre à lire avant de choisir un style.
- **À lire pour** :
  - *Découper un monolithe* : les chapitres sur la modularité et le couplage.
  - *Choisir un style* : les chapitres sur les styles (couches, pipeline, microkernel, event-driven, service-based, microservices, serverless).
  - *Justifier une décision* : les chapitres sur les caractéristiques qualité et les compromis.
  - *Documenter* : les chapitres sur les diagrammes et les documents d'architecture.
- **Limite** : peu de code ; à compléter par un dépôt NestJS.

### Software Architecture: The Hard Parts

- **Auteurs** : Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani.
- **Édition** : O'Reilly Media, 2021. ISBN 978-1-4920-8689-5.
- **Lien** : <https://openlibrary.org/isbn/9781492086895>
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : le livre des **compromis** en architecture distribuée : quand découper, comment découper, à qui appartiennent les données, comment gérer les contrats et les workflows, quelles transactions accepter.
- **À lire pour** :
  - *Découpage d'un système* : la partie sur la décomposition et le découpage.
  - *Données distribuées* : la partie sur la propriété des données, les jointures distribuées et les transactions.
  - *Sagas et workflows* : la partie sur les contrats, les workflows et les sagas.
  - *Décision d'architecture* : les chapitres sur l'analyse de compromis.
- **Limite** : ne donne pas de recette ; il faut avoir un système concret pour en profiter.

### Software Architecture in Practice, 4e édition

- **Auteurs** : Len Bass, Paul Clements, Rick Kazman.
- **Édition** : Addison-Wesley, 4e édition, 2021. ISBN 978-0-13-688609-9.
- **Lien** : <https://openlibrary.org/isbn/9780136886099>
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : les **attributs de qualité** et les tactiques pour les obtenir : performance, disponibilité, modifiabilité, sécurité, testabilité. Très utile pour écrire des exigences non fonctionnelles mesurables.
- **À lire pour** :
  - *Exigences mesurables* : les scénarios d'attributs de qualité.
  - *Performance et disponibilité* : les tactiques correspondantes.
  - *Évaluation d'architecture* : la méthode ATAM et les études de cas.
- **Limite** : académique et parfois sec ; lire les parties qui correspondent au projet en cours.

### Clean Architecture

- **Auteur** : Robert C. Martin.
- **Édition** : Prentice Hall / Pearson, 2017. ISBN 978-0-13-449416-6.
- **Lien** : <https://openlibrary.org/isbn/9780134494166>
- **Niveau** : Débuter → Progresser.
- **Ce qu'il apporte** : la **règle de dépendance**, les frontières, SOLID, les principes de composants, et l'indépendance vis-à-vis du framework, de la base et de l'interface.
- **À lire pour** :
  - *Architecture hexagonale / ports et adaptateurs* : les chapitres sur les frontières et l'indépendance.
  - *Tester le domaine sans base* : les chapitres sur les frontières.
  - *Organiser les modules* : les principes de composants.
- **Limite** : certaines critiques du livre sont datées ; garder l'idée de frontière, pas le dogme.

### Learning Domain-Driven Design

- **Auteur** : Vlad Khononov.
- **Édition** : O'Reilly Media, 2021. ISBN 978-1-0981-0013-1.
- **Lien** : <https://openlibrary.org/isbn/9781098100131>
- **Niveau** : Progresser.
- **Ce qu'il apporte** : le meilleur point d'entrée moderne au DDD : langage ubiquitaire, sous-domaines, bounded contexts, agrégats, événements, et surtout **quand ne pas faire du DDD**.
- **À lire pour** :
  - *Trouver les frontières* : les chapitres sur la découverte des domaines et des bounded contexts.
  - *Modéliser les invariants* : les chapitres sur la logique métier et les agrégats.
  - *Relier domaine et architecture* : le chapitre sur l'architecture.
  - *Event sourcing et event-driven* : les chapitres correspondants.
  - *Passer à l'échelle organisationnelle* : le dernier chapitre sur le DDD dans la vraie vie.
- **Limite** : les exemples ne sont pas en TypeScript ; traduire les concepts.

### Domain-Driven Design: Tackling Complexity in the Heart of Software

- **Auteur** : Eric Evans.
- **Édition** : Addison-Wesley, 2003. ISBN 978-0-321-12521-7.
- **Lien** : <https://openlibrary.org/isbn/9780321125217>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : le livre fondateur. Langage ubiquitaire, entités, value objects, agrégats, repositories, services, context mapping.
- **À lire pour** :
  - *Construire le modèle* : la partie sur les building blocks.
  - *Frontières entre équipes* : la partie sur le design stratégique et le context mapping.
  - *Raffiner un modèle existant* : la partie sur le refactoring vers un insight plus profond.
- **Limite** : dense et ancien ; lire Evans après Khononov, pas avant.

### Monolith to Microservices

- **Auteur** : Sam Newman.
- **Édition** : O'Reilly Media, 2019. ISBN 978-1-4920-4784-1.
- **Lien** : <https://openlibrary.org/isbn/9781492047841>
- **Niveau** : Progresser.
- **Ce qu'il apporte** : comment **migrer** sans big bang : seams, strangler fig, découpage progressif, migration des données, et signaux qu'il ne faut pas découper.
- **À lire pour** :
  - *Migrer un monolithe* : les chapitres sur les patterns de migration.
  - *Découper par domaine* : les chapitres sur la décomposition.
  - *Migrer les données* : les chapitres sur les données et les transactions.
  - *Reconnaître les limites* : le chapitre sur les « growing pains ».
- **Limite** : complémentaire de Building Microservices ; ne pas lire les deux en entier au même moment.

### Building Microservices, 2e édition

- **Auteur** : Sam Newman.
- **Édition** : O'Reilly Media, 2e édition, 2020 (certaines fiches indiquent 2021). ISBN 978-1-4920-3402-5.
- **Lien** : <https://samnewman.io/books/building_microservices_2nd_edition>
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : une vue complète et réécrite : modélisation, découpage, communication, workflows, build, déploiement, tests, observabilité, sécurité, résilience, scalabilité, organisation.
- **À lire pour** (la table des matières est publiée par l'auteur) :
  - *Frontières* : ch. 2 « How to Model Microservices » et ch. 3 « Splitting the Monolith ».
  - *Communication* : ch. 4 « Microservice Communication Styles » et ch. 5 « Implementing Microservice Communication ».
  - *Sagas / workflows* : ch. 6 « Workflow ».
  - *Déploiement* : ch. 8 « Deployment ».
  - *Tests* : ch. 9 « Testing ».
  - *Observabilité* : ch. 10 « From Monitoring to Observability ».
  - *Sécurité* : ch. 11 « Security ».
  - *Résilience* : ch. 12 « Resiliency ».
  - *Scalabilité* : ch. 13 « Scaling ».
- **Limite** : pas de code NestJS ; les exemples sont conceptuels.

### Microservices Patterns

- **Auteur** : Chris Richardson.
- **Édition** : Manning, 2018. ISBN 978-1-61729-454-9.
- **Lien** : <https://openlibrary.org/isbn/9781617294549>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : le catalogue de référence des patterns microservices : décomposition, saga, API composition, CQRS, event sourcing, outbox, tests, déploiement.
- **À lire pour** :
  - *Découper* : ch. 2 sur la décomposition.
  - *Communiquer* : ch. 3 sur l'IPC.
  - *Transactions distribuées* : ch. 4 sur les sagas.
  - *CQRS et event sourcing* : ch. 5 à 7.
  - *API externe* : ch. 8.
  - *Tester* : ch. 9 et 10.
  - *Produire* : ch. 11 sur les microservices prêts pour la production.
  - *Déployer* : ch. 12.
  - *Refactorer* : ch. 13.
- **Limite** : exemples en Java ; traduire les patterns, pas le code.

## 1.2 Systèmes distribués et données

### Designing Data-Intensive Applications, 2e édition

- **Auteurs** : Martin Kleppmann, Chris Riccomini.
- **Édition** : O'Reilly Media, mars 2026. ISBN 978-1-0981-1906-5 (broché), 978-1-0981-1902-7 (ebook).
- **Lien** : <https://martin.kleppmann.com/2026/03/24/designing-data-intensive-applications-2e.html>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : la référence sur les systèmes de données : fiabilité, scalabilité, maintenance, réplication, partitionnement, transactions, cohérence, consensus, traitement par lots et en flux. La 2e édition intègre les services cloud et les évolutions récentes.
- **À lire pour** :
  - *Choisir une base* : le chapitre sur les compromis et les modèles de données.
  - *Réplication* : le chapitre sur la réplication.
  - *Sharding* : le chapitre sur le partitionnement.
  - *Transactions et isolation* : le chapitre sur les transactions.
  - *Pannes partielles* : le chapitre sur les problèmes des systèmes distribués.
  - *Cohérence et consensus* : le chapitre correspondant.
  - *Batch et streaming* : les deux derniers chapitres techniques.
- **Limite** : la 2e édition réorganise certains chapitres ; les thèmes sont stables, vérifie la numérotation dans la table des matières.

### Database Internals

- **Auteur** : Alex Petrov.
- **Édition** : O'Reilly Media, 2019. ISBN 978-1-4920-4034-7.
- **Lien** : <https://openlibrary.org/isbn/9781492040347>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : ce qui se passe vraiment dans une base : pages, index B-tree, LSM-tree, journaux, compaction, réplication, élection de leader, consensus.
- **À lire pour** :
  - *Choisir un index* : la partie sur les moteurs de stockage.
  - *Comprendre les écritures coûteuses* : les chapitres sur les B-trees et les LSM-trees.
  - *Comprendre Raft/Paxos* : la partie sur les systèmes distribués.
- **Limite** : très bas niveau ; lire après DDIA ou en parallèle.

### Designing Distributed Systems

- **Auteur** : Brendan Burns.
- **Édition** : O'Reilly Media, 2018. ISBN 978-1-4919-8364-5.
- **Lien** : <https://openlibrary.org/isbn/9781491983645>
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : des patterns réutilisables et concrets : sidecar, ambassador, adapter, replicated load-balanced service, sharded service, scatter/gather, functions, ownership election, workflow, leader election.
- **À lire pour** :
  - *Découpler un composant* : sidecar, ambassador, adapter.
  - *Scaler un service* : replicated et sharded.
  - *Agréger des réponses* : scatter/gather.
  - *Élire un leader* : ownership election et leader election.
  - *Orchestrer un workflow* : le pattern workflow.
- **Limite** : orienté Kubernetes/conteneurs ; les patterns se transposent.

### Understanding Distributed Systems, 2e édition

- **Auteur** : Roberto Vitillo.
- **Édition** : auto-édition, 2e édition, 2022. ISBN 978-1-83843-021-4.
- **Lien** : <https://openlibrary.org/isbn/9781838430214>
- **Niveau** : Progresser.
- **Ce qu'il apporte** : un livre compact et pratique sur la communication, la coordination, la scalabilité et la tolérance aux pannes. Bon premier livre de distribué avant DDIA.
- **À lire pour** :
  - *RPC, timeouts, retries* : la partie communication.
  - *Réplication et consensus* : la partie coordination.
  - *Cache et sharding* : la partie scalabilité.
  - *Pannes et récupération* : la partie tolérance aux pannes.
- **Limite** : moins profond que DDIA ; à lire en premier si DDIA fait peur.

### Streaming Systems

- **Auteurs** : Tyler Akidau, Slava Chernyak, Reuven Lax.
- **Édition** : O'Reilly Media, 2018. ISBN 978-1-4919-8387-4.
- **Lien** : <https://openlibrary.org/isbn/9781491983874>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : le modèle mental du streaming : temps de l'événement vs temps de traitement, watermarks, fenêtres, triggers, exactly-once, état, jointures.
- **À lire pour** :
  - *Comprendre le temps* : les chapitres sur les watermarks et les fenêtres.
  - *Exactement une fois* : le chapitre sur exactly-once et les effets de bord.
  - *État et jointures* : les chapitres sur l'état persistant et les jointures de flux.
- **Limite** : orienté traitement de données ; à relier à Kafka et aux feeds.

## 1.3 Fiabilité, SRE et production

### Site Reliability Engineering

- **Auteurs** : Betsy Beyer, Chris Jones, Jennifer Petoff, Niall Richard Murphy.
- **Édition** : O'Reilly Media / Google, 2016. ISBN 978-1-4919-2912-4.
- **Lien** : <https://sre.google/sre-book/table-of-contents/> (gratuit)
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : SLI/SLO, budget d'erreur, toil, astreinte, monitoring, release engineering, pannes en cascade, ordonnancement distribué.
- **À lire pour** :
  - *Définir la fiabilité* : ch. 3 (SLI/SLO) et ch. 4 (budget d'erreur).
  - *Observer* : ch. 6 (monitoring).
  - *Automatiser* : ch. 7 (automation).
  - *Tester la fiabilité* : ch. 17.
  - *Pannes en cascade* : ch. 22.
  - *État critique et consensus* : ch. 23.
  - *Scheduling distribué* : ch. 24.
  - *Pipelines de données* : ch. 25.
- **Limite** : contexte Google ; adapter les seuils à ton machine de labo.

### The Site Reliability Workbook

- **Auteurs** : Betsy Beyer, Niall Richard Murphy, David K. Rensin, Kent Kawahara, Stephen Thorne.
- **Édition** : O'Reilly Media / Google, 2018. ISBN 978-1-4920-2950-2.
- **Lien** : <https://sre.google/workbook/table-of-contents/> (gratuit)
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : la mise en pratique du premier livre : SLO, alerting, incident response, postmortems, release engineering, capacity planning.
- **À lire pour** :
  - *Mettre en place des SLO* : ch. 2.
  - *Monitorer et alerter* : ch. 4 et 5.
  - *Release engineering* : ch. 8.
  - *Gérer un incident* : ch. 9.
  - *Postmortem* : ch. 10.
  - *Tester la fiabilité* : ch. 11.
  - *Capacity planning* : ch. 13.
- **Limite** : beaucoup d'exemples Google ; prendre les méthodes, pas les chiffres.

### Building Secure and Reliable Systems

- **Auteurs** : Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield.
- **Édition** : O'Reilly Media / Google, 2020. ISBN 978-1-4920-8312-2.
- **Lien** : <https://openlibrary.org/isbn/9781492083122> (aussi gratuit sur le site Google)
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : l'intersection sécurité/fiabilité : least privilege, design for recovery, tests, réponse à incident, gestion de crise.
- **À lire pour** :
  - *Concevoir pour la sécurité* : ch. 1, 2 et 4.
  - *Limiter les privilèges* : ch. 5.
  - *Comprendre l'attaquant* : ch. 6.
  - *Récupérer après une panne ou une attaque* : ch. 7, 11 et 13.
  - *Postmortem et incident* : ch. 8 et 10.
  - *Décider de faire échouer* : ch. 14.
- **Limite** : long ; lire les chapitres liés au projet.

### Release It!, 2e édition

- **Auteur** : Michael T. Nygard.
- **Édition** : Pragmatic Bookshelf, 2e édition, 2018. ISBN 978-1-68050-239-8.
- **Lien** : <https://openlibrary.org/isbn/9781680502398>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : les patterns de stabilité en production : circuit breaker, bulkhead, timeout, retry, backoff, handshaking, découplage ; et les antipatterns qui tuent un système.
- **À lire pour** :
  - *Résister aux pannes* : la partie stabilité (antipatterns et patterns).
  - *Protéger les ressources* : bulkhead et handshaking.
  - *Éviter les tempêtes de retry* : timeout, retry, backoff.
  - *Capacité* : la partie capacity.
- **Limite** : certains exemples sont anciens ; les patterns restent valables.

### Chaos Engineering

- **Auteurs** : Casey Rosenthal, Nora Jones.
- **Édition** : O'Reilly Media, 2020. ISBN 978-1-4920-4386-7.
- **Lien** : <https://openlibrary.org/isbn/9781492043867>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : les principes de l'ingénierie du chaos : hypothèse, expérience contrôlée, blast radius, game days, outils.
- **À lire pour** :
  - *Commencer sans casser* : les chapitres sur les principes et la conception d'expériences.
  - *Organiser un game day* : les chapitres sur la pratique.
  - *Relier aux SLO* : les chapitres sur les métriques et la confiance.
- **Limite** : à appliquer seulement quand le système est observable et réversible.

## 1.4 Performance

### Systems Performance, 2e édition

- **Auteur** : Brendan Gregg.
- **Édition** : Pearson, 2e édition, 2020. ISBN 978-0-13-682015-4.
- **Lien** : <https://openlibrary.org/isbn/9780136820154>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : la méthode d'analyse de performance, l'observabilité, et le modèle mental CPU, mémoire, disque, réseau, cloud, benchmarking.
- **À lire pour** :
  - *Méthode* : ch. 2 (methodology).
  - *Outils d'observation* : ch. 4 (observability).
  - *CPU et mémoire* : ch. 6 et 7.
  - *I/O* : ch. 8 et 9.
  - *Réseau* : ch. 10.
  - *Cloud* : ch. 11.
  - *Benchmark* : ch. 12.
- **Limite** : orienté Linux ; c'est exactement notre cas sur la machine de labo.

### BPF Performance Tools

- **Auteur** : Brendan Gregg.
- **Édition** : Addison-Wesley, 2019. ISBN 978-0-13-655482-0.
- **Lien** : <https://openlibrary.org/isbn/9780136554820>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : l'analyse profonde avec eBPF et bpftrace : latences, syscalls, CPU, mémoire, I/O, réseau, sécurité.
- **À lire pour** :
  - *Commencer avec bpftrace* : ch. 5.
  - *Analyser le CPU* : ch. 6.
  - *Analyser la mémoire* : ch. 7.
  - *Analyser le réseau* : ch. 10.
- **Limite** : nécessite des droits et un noyau adapté ; ne pas installer sur la machine de labo partagée sans accord.

### High Performance Browser Networking

- **Auteur** : Ilya Grigorik.
- **Édition** : O'Reilly Media, 2013. ISBN 978-1-4493-4476-4.
- **Lien** : <https://hpbn.co/> (gratuit)
- **Niveau** : Progresser.
- **Ce qu'il apporte** : latence, TCP, UDP, TLS, réseaux mobiles, HTTP/1.1, HTTP/2, WebSocket, WebRTC, SSE.
- **À lire pour** :
  - *Comprendre la latence* : ch. 1.
  - *Sécuriser les échanges* : ch. 4 sur TLS.
  - *HTTP/2* : ch. 10.
  - *Temps réel* : ch. 11 (WebSocket) et ch. 12 (WebRTC).
  - *Streaming serveur → client* : ch. 15 (SSE).
- **Limite** : 2013 ; HTTP/3 et QUIC sont à compléter par la RFC 9000.

## 1.5 Sécurité

### Security Engineering, 3e édition

- **Auteur** : Ross J. Anderson.
- **Édition** : Wiley, 3e édition, 2020. ISBN 978-1-119-64278-7.
- **Lien** : <https://openlibrary.org/isbn/9781119642787>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : une vision large de la sécurité : modèles de menace, contrôle d'accès, cryptographie, sécurité réseau et système, facteur humain, économie de la sécurité.
- **À lire pour** :
  - *Modéliser la menace* : les premiers chapitres.
  - *Contrôle d'accès et authentification* : la partie correspondante.
  - *Cryptographie appliquée* : la partie correspondante.
  - *Sécurité réseau* : la partie correspondante.
- **Limite** : très large ; lire par thème.

### Threat Modeling: Designing for Security

- **Auteur** : Adam Shostack.
- **Édition** : Wiley, 2014. ISBN 978-1-118-80999-0.
- **Lien** : <https://openlibrary.org/isbn/9781118809990>
- **Niveau** : Progresser → Approfondir.
- **Ce qu'il apporte** : une méthode concrète de threat modeling : diagrammes, STRIDE, arbres d'attaque, priorisation, remédiation.
- **À lire pour** :
  - *Démarrer un threat model* : les premiers chapitres.
  - *Utiliser STRIDE* : le chapitre correspondant.
  - *Trouver des attaques* : les chapitres sur les arbres d'attaque.
  - *Corriger* : les chapitres sur les contre-mesures.
- **Limite** : les outils ont changé ; la méthode reste.

## 1.6 System design interview et cas concrets

### System Design Interview — An Insider's Guide, volume 1

- **Auteur** : Alex Xu.
- **Édition** : Byte Code LLC, 2020.
- **Lien** : <https://bytebytego.com/courses/system-design-interview>
- **Niveau** : Débuter → Progresser.
- **Ce qu'il apporte** : une méthode en quatre étapes et des cas concrets : rate limiter, consistent hashing, key-value store, unique ID, URL shortener, crawler, notification, feed, chat, autocomplete, YouTube, Google Drive, proximity.
- **À lire pour** :
  - *Méthode* : ch. 3 (framework) et ch. 2 (estimations).
  - *Rate limiting* : ch. 4.
  - *Sharding et cohérence* : ch. 5 (consistent hashing) et ch. 6 (key-value store).
  - *IDs uniques* : ch. 7.
  - *Raccourcisseur d'URL* : ch. 8.
  - *Notification et feed* : ch. 10 et 11.
  - *Chat* : ch. 12.
  - *Streaming vidéo* : ch. 14 (YouTube).
  - *Stockage objet* : ch. 15 (Google Drive).
  - *Géolocalisation* : ch. 16 (proximity service).
- **Limite** : orienté entretien ; ne remplace pas un livre de fond.

### System Design Interview — An Insider's Guide, volume 2

- **Auteurs** : Alex Xu, Sahn Lam.
- **Édition** : Byte Code LLC, 2022. ISBN 978-1-7360491-1-2.
- **Lien** : <https://openlibrary.org/isbn/9781736049112>
- **Niveau** : Progresser.
- **Ce qu'il apporte** : des cas plus avancés : proximity, nearby friends, Google Maps, file de messages distribuée, métriques, ad click, réservation d'hôtel, stockage objet S3, paiement, portefeuille, bourse, job scheduler.
- **À lire pour** :
  - *Géolocalisation* : ch. 1 à 3.
  - *File de messages* : ch. 4.
  - *Métriques et analytics* : ch. 5 et 6.
  - *Réservation / billetterie* : ch. 7.
  - *Stockage objet* : ch. 8.
  - *Paiement et portefeuille* : ch. 9 et 10.
  - *Bourse* : ch. 11.
  - *Job scheduler* : ch. 12.
- **Limite** : les solutions sont des points de départ, pas des vérités.

### Machine Learning System Design Interview

- **Auteurs** : Ali Aminian, Alex Xu.
- **Édition** : 2023. ISBN 978-1-7360491-2-9.
- **Lien** : <https://openlibrary.org/isbn/9781736049129>
- **Niveau** : Approfondir.
- **Ce qu'il apporte** : des cas de conception de systèmes ML : recherche visuelle, recommandation, et d'autres cas proches du ML en production.
- **À lire pour** :
  - *Recommander des contenus* : les chapitres sur la recommandation.
  - *Recherche visuelle* : les chapitres correspondants.
  - *Passer du modèle au système* : les chapitres sur l'architecture et l'évaluation.
- **Limite** : orienté entretien ; compléter par les articles vLLM et Anyscale pour l'inférence temps réel.

## 1.7 Matrice « pattern → sources »

| Pattern | Livres à lire en priorité | Blogs / articles | Dépôts |
|---|---|---|---|
| Cache | DDIA (compromis, réplication) ; Systems Performance (mémoire) ; System Design Interview vol. 1 | Stripe rate limiters ; articles Netflix sur le cache | redis, valkey |
| Sharding | DDIA (partitionnement) ; Database Internals (partie distribuée) ; System Design Interview vol. 1 (consistent hashing) | Uber Schemaless ; Vitess | vitess, tidb, cockroach |
| Réplication et consensus | DDIA (réplication, consensus) ; Database Internals ; Understanding Distributed Systems | etcd / Raft | etcd |
| Transactions, idempotence, outbox | DDIA (transactions) ; Microservices Patterns (sagas) ; Building Microservices 2e (workflow) | Stripe idempotent requests ; Amazon « Making retries safe with idempotent APIs » | nestjs/cqrs, bitloops, kyhsa93 |
| Rate limiting et load shedding | System Design Interview vol. 1 (rate limiter) ; Release It! ; SRE (pannes en cascade) | Stripe rate limiters ; Amazon « Using load shedding to avoid overload » | k6, toxiproxy |
| Géolocalisation temps réel | DDIA (partitionnement) ; System Design Interview vol. 2 (Maps, proximity) | Uber H3 ; Uber Schemaless ; Grab | uber/h3, postgis |
| Streaming vidéo | Streaming Systems ; High Performance Browser Networking | Netflix Open Connect ; DASH-IF ; RFC 8216 (HLS) | (pas de dépôt unique ; voir RFC et DASH-IF) |
| Visioconférence | High Performance Browser Networking (WebRTC) ; DDIA (latence, temps réel) | WebRTC RFC 8825/8826 ; LiveKit ; Jitsi | pion/webrtc, livekit, jitsi, versatica/mediasoup |
| Chat | DDIA (streaming) ; Streaming Systems | Discord « billions » et « trillions » ; Slack Flannel ; Signal ; Matrix | (voir Discord/Slack) |
| ML temps réel | Machine Learning System Design Interview | vLLM ; PagedAttention ; Anyscale continuous batching ; Anthropic Engineering | vllm, ray |
| Paiements | DDIA (transactions) ; Microservices Patterns (sagas) | Stripe (rate limiters, online migrations, idempotence) ; PCI SSC | (voir Stripe) |
| Recherche | System Design Interview vol. 1 (autocomplete) ; DDIA (index) | Elastic Blog ; OpenSearch Blog ; Algolia Engineering ; Lucene | elasticsearch, meilisearch, typesense, OpenSearch |
| Billetterie / forte concurrence | System Design Interview vol. 2 (hotel reservation) ; DDIA (transactions) | Queue-it ; SeatGeek ; Booking.com | k6, toxiproxy |
| Observabilité | SRE ; SRE Workbook ; Systems Performance | Amazon « Instrumenting distributed systems » ; Slack engineering | prometheus, opentelemetry-js, jaeger |
| Résilience | Release It! ; Building Secure and Reliable Systems ; SRE (ch. 22) | Amazon Builders' Library | chaos-mesh, litmus, toxiproxy |

---

# 2. Blogs d'ingénierie et articles clés par entreprise

## 2.1 E-commerce et marketplaces

### Amazon — Builders' Library

- **Lien** : <https://aws.amazon.com/builders-library/>
- **Vérification** : page ouverte le 01/12/2026 ; la bibliothèque est présentée comme des articles écrits par des ingénieurs Amazon.
- **Pourquoi** : le meilleur recueil public de patterns de production à très grande échelle, écrit par ceux qui opèrent les systèmes.
- **Articles à lire** (titres exacts affichés sur l'index) :
  - « Timeouts, retries, and backoff with jitter » — <https://aws.amazon.com/builders-library/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter>
  - « Making retries safe with idempotent APIs » — <https://aws.amazon.com/builders-library/content/3Ev0BENTyBr0XxzRk5FDZzgNYos/making-retries-safe-with-idempotent-apis>
  - « Using load shedding to avoid overload » — <https://aws.amazon.com/builders-library/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload>
  - « Avoiding insurmountable queue backlogs » — <https://aws.amazon.com/builders-library/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs>
  - « Fairness in multi-tenant systems » — <https://aws.amazon.com/builders-library/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems>
  - « Going faster with continuous delivery » — <https://aws.amazon.com/builders-library/content/3F08Mhh186qOa4VhG19egs06NJa/going-faster-with-continuous-delivery>
  - « Amazon's approach to building resilient services » — <https://aws.amazon.com/builders-library/content/3Ev4sNuZLsnpwl9CZAOOO8hkZyf/amazons-approach-to-building-resilient-services>
- **Note** : les dates de publication ne sont pas affichées sur l'index ; ne pas les inventer.

### Shopify Engineering

- **Lien** : <https://shopify.engineering/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 18/11/2026.
- **Pourquoi** : e-commerce à très forte charge, checkout, multi-tenant, infrastructure, data. Les articles Black Friday / Cyber Monday sont particulièrement utiles pour les tests de charge.
- **Comment l'utiliser** : chercher les articles sur le checkout, la préparation du pic de trafic, la migration d'infrastructure et la plateforme de données. Ne pas citer un titre sans l'avoir ouvert.

### eBay Tech Blog

- **Lien** : <https://tech.ebayinc.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 14/10/2026.
- **Pourquoi** : marketplace, recherche, paiements, data à grande échelle.
- **Comment l'utiliser** : lire les articles sur la recherche et la plateforme de données quand tu travailles le projet e-commerce.

### Zalando Engineering

- **Lien** : <https://engineering.zalando.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 30/11/2026.
- **Pourquoi** : e-commerce européen, microservices, Kubernetes, data/ML. Bon complément à la culture AWS.
- **Comment l'utiliser** : chercher les retours d'expérience sur les microservices et les plateformes de données.

### Booking.com Tech Blog

- **Lien** : <https://blog.booking.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 19/10/2026.
- **Pourquoi** : réservation, disponibilité, forte concurrence, expérimentation à grande échelle. Très proche des problèmes de billetterie.
- **Comment l'utiliser** : lire les articles sur la disponibilité, les transactions et les tests A/B.

### Queue-it Blog

- **Lien** : <https://queue-it.com/blog/>
- **Vérification** : page ouverte le 01/12/2026 ; articles récents visibles (novembre 2026).
- **Pourquoi** : salle d'attente virtuelle, protection contre les pics, files équitables. C'est la brique classique d'une billetterie.
- **Comment l'utiliser** : comprendre le virtual waiting room avant de concevoir une billetterie.

### SeatGeek — ChairNerd

- **Lien** : <https://chairnerd.seatgeek.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 07/07/2026.
- **Pourquoi** : billetterie, prix, inventaire, données. Un des rares blogs publics spécialisés sur ce domaine.
- **Comment l'utiliser** : lire les articles sur l'inventaire et la recherche de places.

## 2.2 VTC et géolocalisation temps réel

### Uber Engineering

- **Lien** : <https://www.uber.com/blog/engineering/>
- **Vérification** : page ouverte le 01/12/2026 ; 762 articles affichés.
- **Pourquoi** : la référence pour la géolocalisation, le matching, les microservices à très grande échelle et les données temps réel.
- **Articles clés vérifiés** :
  - « H3: Uber's Hexagonal Hierarchical Spatial Index » — 27 juin 2018 — <https://www.uber.com/blog/h3/>. Grille hexagonale hiérarchique pour indexer la géolocalisation, le pricing et le dispatch.
  - « Designing Schemaless, Uber Engineering's Scalable Datastore Using MySQL » — 12 janvier 2016 — <https://www.uber.com/blog/schemaless-part-one-mysql-datastore/>. Stockage append-only, triggers, index secondaires, leçons de migration.
  - « Introducing Domain-Oriented Microservice Architecture » — 23 juillet 2020 — <https://www.uber.com/blog/microservice-architecture/>. Domains, layers, gateways, extensions ; comment dompter 2 200 microservices.
  - « Introducing Shard Manager » — 11 novembre 2026 — <https://www.uber.com/blog/introducing-shard-manager/>. Gestion de shards pour les bases stateful.
  - « Freight Search: Composing a Shared Search Index from Independently Owned Fragments » — 27 octobre 2026 — <https://www.uber.com/blog/high-performance-search-platform/>. Recherche composée à partir de fragments possédés par des équipes différentes.
- **Note** : les URL `/fr/en/...` et `/blog/...` redirigent vers la même page ; garder une seule forme.

### Grab Tech

- **Lien** : <https://engineering.grab.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 25/11/2026.
- **Pourquoi** : super-app d'Asie du Sud-Est : VTC, livraison, paiement, géolocalisation, forte concurrence.
- **Comment l'utiliser** : chercher les articles sur le matching, les cartes et les systèmes de paiement.

### S2 Geometry

- **Lien** : <https://s2geometry.io/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : l'autre grande famille d'indexation géospatiale (cellules sur une sphère), utilisée par Google. À comparer avec H3.
- **Comment l'utiliser** : lire la documentation sur les cellules, les régions et les requêtes de proximité.

### PostGIS

- **Lien** : <https://postgis.net/docs/>
- **Vérification** : page ouverte le 01/12/2026 ; manuel de développement PostGIS 3.7.1.
- **Pourquoi** : la solution la plus simple pour démarrer la géolocalisation avec PostgreSQL : types géographiques, index GiST, requêtes de distance.
- **Comment l'utiliser** : avant de sortir une base spécialisée, mesurer si PostgreSQL + PostGIS suffit.

## 2.3 Streaming vidéo

### Netflix — Open Connect

- **Lien** : <https://openconnect.netflix.com/en/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : le réseau de diffusion de Netflix : appliances de cache, peering, distribution des contenus au plus près des utilisateurs.
- **Comment l'utiliser** : comprendre pourquoi le streaming vidéo est un problème de **distribution** et de **cache**, pas seulement d'encodage.

### Netflix Tech Blog

- **Lien** : <https://netflixtechblog.com/>
- **Vérification** : accès direct refusé aux robots (HTTP 403) ; métadonnées lues via un service tiers (titre « Netflix TechBlog », statut 200). Donc **vérifié indirectement**.
- **Pourquoi** : la référence pour le streaming, la résilience, le chaos engineering, les microservices et la data.
- **Comment l'utiliser** : chercher les articles sur Open Connect, l'encodage, la résilience et le chaos. Ne pas citer un article sans l'avoir ouvert.

### DASH Industry Forum

- **Lien** : <https://dashif.org/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : le portail de MPEG-DASH, le standard de streaming adaptatif.
- **Comment l'utiliser** : lire les spécifications et les guides avant d'implémenter un lecteur ou un packager.

### RFC 8216 — HTTP Live Streaming (HLS)

- **Lien** : <https://www.rfc-editor.org/rfc/rfc8216.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en août 2017.
- **Pourquoi** : le standard HLS, utilisé par Apple et une grande partie du web. Segments, playlists, variantes de débit.
- **Comment l'utiliser** : à lire si tu veux comprendre le streaming adaptatif sans dépendre d'un produit.

### Spotify Engineering

- **Lien** : <https://engineering.atspotify.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 27/11/2026.
- **Pourquoi** : streaming audio, recommandation, data, microservices. Bon complément pour la partie « contenu et recommandation ».
- **Comment l'utiliser** : lire les articles sur la plateforme de données et le streaming.

### Twitch Blog — Engineering

- **Lien** : <https://blog.twitch.tv/en/tags/engineering/>
- **Vérification** : page accessible (HTTP 200) mais le contenu est rendu en JavaScript ; aucun titre ni date visible sans navigateur. Donc **vérifié pour l'URL seulement**.
- **Pourquoi** : live streaming à très faible latence, chat, ingestion vidéo.
- **Comment l'utiliser** : ouvrir dans un navigateur et chercher les articles sur l'ingestion et la latence.

## 2.4 Visioconférence temps réel

### WebRTC

- **Lien** : <https://webrtc.org/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : le standard du temps réel dans le navigateur : ICE, DTLS, SRTP, négociation de média.
- **Comment l'utiliser** : commencer par les concepts, puis lire les RFC.

### RFC 8825 — Overview: Real-Time Protocols for Browser-Based Applications

- **Lien** : <https://www.rfc-editor.org/rfc/rfc8825.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en janvier 2021.
- **Pourquoi** : la vue d'ensemble de la pile WebRTC.
- **À lire avec** : RFC 8826 (sécurité) et RFC 6455 (WebSocket).

### RFC 8826 — Security Considerations for WebRTC

- **Lien** : <https://www.rfc-editor.org/rfc/rfc8826.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en janvier 2021.
- **Pourquoi** : les considérations de sécurité de WebRTC : identité, média, signalisation.
- **À lire avec** : RFC 8825.

### RFC 6455 — The WebSocket Protocol

- **Lien** : <https://www.rfc-editor.org/rfc/rfc6455.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en décembre 2011.
- **Pourquoi** : le transport bidirectionnel utilisé par le chat, les notifications et la signalisation.
- **À lire pour** : comprendre pourquoi WebSocket ne remplace pas WebRTC pour la vidéo.

### RFC 9000 — QUIC

- **Lien** : <https://www.rfc-editor.org/rfc/rfc9000.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en mai 2021.
- **Pourquoi** : le transport moderne sous HTTP/3 : multiplexage, reprise de connexion, réduction de latence.
- **À lire pour** : comprendre les gains de latence sur les réseaux mobiles.

### LiveKit

- **Lien** : <https://blog.livekit.io/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 23/11/2026.
- **Pourquoi** : un serveur SFU open source et un blog qui explique l'architecture temps réel.
- **Dépôt** : <https://github.com/livekit/livekit>

### Jitsi

- **Lien** : <https://jitsi.org/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 09/10/2026.
- **Pourquoi** : la visioconférence open source de référence, avec SFU, TURN et enregistrement.
- **Dépôt** : <https://github.com/jitsi/jitsi-meet>

### Pion WebRTC

- **Lien** : <https://github.com/pion/webrtc>
- **Vérification** : dépôt GitHub vérifié ; ≈ 17 000 étoiles ; dernier commit le 25/11/2026.
- **Pourquoi** : une implémentation WebRTC en Go, très lisible, pour comprendre la pile sans le navigateur.
- **À lire pour** : ICE, DTLS, SRTP, data channels.

### mediasoup

- **Lien** : <https://github.com/versatica/mediasoup>
- **Vérification** : dépôt GitHub vérifié ; ≈ 7 400 étoiles ; dernier commit **non vérifié** (API GitHub bloquée lors de la vérification).
- **Pourquoi** : un SFU Node.js/C++ très utilisé pour la visio à l'échelle.
- **Note** : le chemin `mediasoup/mediasoup` n'existe pas ; le dépôt canonique est `versatica/mediasoup`.

## 2.5 Chat et messagerie

### Discord — How Discord Stores Billions of Messages

- **Lien** : <https://discord.com/blog/how-discord-stores-billions-of-messages>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 13 janvier 2017.
- **Pourquoi** : le passage de MongoDB à Cassandra pour stocker des milliards de messages. Explique les choix de partition, les hot partitions et les migrations.
- **À lire pour** : stockage de messages, sharding, choix de base.

### Discord — How Discord Stores Trillions of Messages

- **Lien** : <https://discord.com/blog/how-discord-stores-trillions-of-messages>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 6 mars 2023.
- **Pourquoi** : la suite : Cassandra → ScyllaDB, data services en Rust, request coalescing, migration de trillions de messages. Un des meilleurs retours d'expérience publics.
- **À lire pour** : hot partitions, coalescing, migration sans downtime, latence p99.

### Slack — Flannel: An Application-Level Edge Cache to Make Slack Scale

- **Lien** : <https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 31 mai 2017 (mis à jour le 26 juin 2020).
- **Pourquoi** : un cache applicatif en périphérie pour absorber la charge du chat.
- **À lire pour** : cache, invalidation, multi-tenant.

### Signal Blog

- **Lien** : <https://signal.org/blog/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 20/11/2026.
- **Pourquoi** : messagerie chiffrée de bout en bout, protocoles, vie privée.
- **À lire pour** : chiffrement, stockage minimal, sécurité.

### Matrix Blog

- **Lien** : <https://matrix.org/blog/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 27/11/2026.
- **Pourquoi** : protocole de chat fédéré, chiffrement, synchronisation. Utile pour comprendre les compromis d'une architecture fédérée.
- **À lire pour** : fédération, événements, état distribué.

## 2.6 ML temps réel

### vLLM Blog

- **Lien** : <https://blog.vllm.ai/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 30/11/2026.
- **Pourquoi** : inférence LLM à haut débit : PagedAttention, continuous batching, cache KV, serving.
- **À lire pour** : latence et débit d'un service LLM, gestion de la mémoire GPU.

### PagedAttention — Efficient Memory Management for LLM Serving

- **Lien** : <https://arxiv.org/abs/2309.06180>
- **Vérification** : page ouverte le 01/12/2026 ; soumis le 12 septembre 2023.
- **Pourquoi** : le papier derrière vLLM. Explique pourquoi la gestion de la mémoire KV est le goulot de l'inférence.
- **À lire pour** : comprendre le compromis mémoire/latence/débit.

### Anyscale — Continuous batching for LLM inference

- **Lien** : <https://www.anyscale.com/blog/continuous-batching-llm-inference>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 22 juin 2023.
- **Pourquoi** : explique le continuous batching et les gains de débit.
- **À lire pour** : servir plusieurs requêtes LLM en même temps sans exploser la latence.

### Anthropic Engineering

- **Lien** : <https://www.anthropic.com/engineering>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 25/11/2026.
- **Pourquoi** : articles d'ingénierie sur les systèmes autour des modèles : évaluation, outils, agents, fiabilité.
- **À lire pour** : passer du prototype ML au système exploitable.

### OpenAI — Scaling Kubernetes to 7,500 nodes

- **Lien** : <https://openai.com/index/scaling-kubernetes-to-7500-nodes/>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 25 janvier 2021.
- **Pourquoi** : les problèmes concrets d'un cluster Kubernetes très grand : mise en réseau, stockage, scheduling.
- **À lire pour** : comprendre pourquoi Kubernetes local et Kubernetes à 7 500 nœuds ne posent pas les mêmes problèmes.

### Hugging Face Blog

- **Lien** : <https://huggingface.co/blog>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 01/12/2026.
- **Pourquoi** : articles pratiques sur les modèles, l'inférence, les datasets et le déploiement.
- **À lire pour** : prototyper vite, puis mesurer.

## 2.7 Paiements

### Stripe — Scaling your API with rate limiters

- **Lien** : <https://stripe.com/blog/rate-limiters>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 30 mars 2017, auteur Paul Tarjan.
- **Pourquoi** : token bucket, rate limiting par utilisateur et par endpoint, load shedding. Un classique toujours valable.
- **À lire pour** : protéger une API de paiement contre les pics et les abus.

### Stripe — Online migrations at scale

- **Lien** : <https://stripe.com/blog/online-migrations>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 2 février 2017.
- **Pourquoi** : migration de données en quatre phases, double écriture, backfill, vérification. Indispensable pour changer un schéma sans downtime.
- **À lire pour** : migration de base, compatibilité ascendante.

### Stripe — Idempotent requests

- **Lien** : <https://stripe.com/docs/api/idempotent_requests>
- **Vérification** : page ouverte le 01/12/2026 ; documentation vivante, date non visible.
- **Pourquoi** : le comportement attendu d'une clé d'idempotence : rejeu de la réponse, expiration, erreur si les paramètres changent.
- **À lire pour** : paiements, webhooks, retries.

### PCI Security Standards Council

- **Lien** : <https://www.pcisecuritystandards.org/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : les normes PCI DSS. Un système de paiement ne se conçoit pas sans comprendre le périmètre carte et les obligations de conformité.
- **À lire pour** : cadrer le stockage et la transmission des données de carte.

## 2.8 Recherche

### Elastic Blog

- **Lien** : <https://www.elastic.co/blog>
- **Vérification** : page ouverte le 01/12/2026 ; dernière release visible datée du 23/11/2026.
- **Pourquoi** : recherche, indexation, analyzers, pertinence, observabilité.
- **À lire pour** : comprendre un moteur de recherche avant d'en installer un.

### OpenSearch Project Blog

- **Lien** : <https://opensearch.org/blog/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 25/11/2026.
- **Pourquoi** : l'alternative Apache/Amazon à Elasticsearch. Utile pour les comparaisons de licence et d'exploitation.
- **À lire pour** : clusters, requêtes, vector search.

### Algolia Engineering

- **Lien** : <https://www.algolia.com/blog/engineering/>
- **Vérification** : page ouverte le 01/12/2026 ; date non visible sur l'index.
- **Pourquoi** : recherche as a service, pertinence, indexation en temps réel.
- **À lire pour** : les compromis d'un moteur de recherche géré.

### Apache Lucene

- **Lien** : <https://lucene.apache.org/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : la bibliothèque d'indexation derrière Elasticsearch et OpenSearch. Comprendre les inverted indexes, les segments et les merges.
- **À lire pour** : les fondamentaux de la recherche avant de parler de produit.

## 2.9 Billetterie et forte concurrence

### Queue-it

- **Lien** : <https://queue-it.com/blog/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : virtual waiting room, équité, protection contre les bots et les pics.
- **À lire pour** : concevoir une billetterie qui ne s'effondre pas à l'ouverture des ventes.

### SeatGeek — ChairNerd

- **Lien** : <https://chairnerd.seatgeek.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 07/07/2026.
- **Pourquoi** : inventaire de places, prix, recherche, données.
- **À lire pour** : les problèmes spécifiques à la billetterie.

### Booking.com Tech Blog

- **Lien** : <https://blog.booking.com/>
- **Vérification** : page ouverte le 01/12/2026 ; dernier article visible daté du 19/10/2026.
- **Pourquoi** : réservation, disponibilité, concurrence, expérimentation.
- **À lire pour** : les transactions et la cohérence dans un système de réservation.

---

# 3. Dépôts GitHub de référence

Tous les dépôts ci-dessous ont été vérifiés. Les étoiles sont arrondies par le badge, sauf mention exacte. Le dernier commit est la date du commit le plus récent sur la branche par défaut au moment de la vérification.

## 3.1 Apprendre et réviser le system design

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [donnemartin/system-design-primer](https://github.com/donnemartin/system-design-primer) | 379 924 (exact) | 2026-09-15 | Vocabulaire, scalabilité, cache, bases, files, estimations. Le point de départ. |
| [ByteByteGoHq/system-design-101](https://github.com/ByteByteGoHq/system-design-101) | 91 494 (exact) | 2025-04-04 | Schémas visuels et explications courtes. Idéal pour se créer des images mentales. |
| [karanpratapsingh/system-design](https://github.com/karanpratapsingh/system-design) | 47 189 (exact) | 2026-10-18 | Cours structuré en chapitres, plus linéaire qu'une liste de liens. |
| [binhnguyennus/awesome-scalability](https://github.com/binhnguyennus/awesome-scalability) | ≈ 76 000 | 2026-01-04 | Des centaines de retours d'expérience sur la scalabilité, la fiabilité et la performance. |
| [ashishps1/awesome-system-design-resources](https://github.com/ashishps1/awesome-system-design-resources) | ≈ 44 000 | 2026-11-01 | Index récent de ressources gratuites : concepts, patterns, cas. |
| [InterviewReady/system-design-resources](https://github.com/InterviewReady/system-design-resources) | ≈ 19 000 | 2025-07-16 | Ressources avancées : vidéo, workflows, service mesh, rate limiting, stockage distribué. |
| [mehdihadeli/awesome-software-architecture](https://github.com/mehdihadeli/awesome-software-architecture) | ≈ 12 000 | 2026-11-25 | Liste dédiée à l'architecture : DDD, clean architecture, hexagonal, CQRS, event-driven. |
| [nilbuild/developer-roadmap](https://github.com/nilbuild/developer-roadmap) | ≈ 373 000 | 2026-12-01 | Les roadmaps de roadmap.sh. Le dépôt est aussi accessible via l'ancien chemin `kamranahmedse/developer-roadmap`. |

## 3.2 NestJS et exemples d'architecture

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [nestjs/nest](https://github.com/nestjs/nest) | ≈ 77 000 | 2026-12-01 | Le framework lui-même : releases, issues, documentation. |
| [nestjs/cqrs](https://github.com/nestjs/cqrs) | 948 | 2026-12-01 | Le module CQRS officiel : CommandBus, QueryBus, EventBus, sagas. |
| [bitloops/ddd-hexagonal-cqrs-es-eda](https://github.com/bitloops/ddd-hexagonal-cqrs-es-eda) | ≈ 1 500 | 2026-10-22 | Exemple complet NestJS : DDD, hexagonal, CQRS, event sourcing, event-driven. |
| [kyhsa93/nestjs-rest-cqrs-example](https://github.com/kyhsa93/nestjs-rest-cqrs-example) | 878 | 2026-10-11 | Exemple plus petit : couches domaine/application/interface/infrastructure, outbox, SQS/LocalStack. |

## 3.3 Géolocalisation

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [uber/h3](https://github.com/uber/h3) | ≈ 6 800 | 2026-11-25 | Grille hexagonale hiérarchique. Le code derrière l'article H3. |

## 3.4 Temps réel : visioconférence et chat

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [pion/webrtc](https://github.com/pion/webrtc) | ≈ 17 000 | 2026-11-25 | WebRTC en Go, lisible, pour comprendre ICE/DTLS/SRTP. |
| [livekit/livekit](https://github.com/livekit/livekit) | ≈ 22 000 | 2026-12-01 | Serveur SFU audio/vidéo, API simple, adapté au temps réel. |
| [jitsi/jitsi-meet](https://github.com/jitsi/jitsi-meet) | ≈ 30 000 | 2026-12-01 | Visioconférence open source complète. |
| [versatica/mediasoup](https://github.com/versatica/mediasoup) | ≈ 7 400 | non vérifié | SFU Node.js/C++ très utilisé. |

## 3.5 ML et inférence

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [vllm-project/vllm](https://github.com/vllm-project/vllm) | ≈ 98 000 | 2026-12-01 | Inférence LLM haut débit : PagedAttention, continuous batching. |
| [ray-project/ray](https://github.com/ray-project/ray) | ≈ 44 000 | 2026-12-01 | Calcul distribué pour le ML : entraînement, serving, orchestration. |

## 3.6 Données, messaging et cache

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [apache/kafka](https://github.com/apache/kafka) | ≈ 34 000 | 2026-12-01 | Log distribué, streaming d'événements, source de vérité pour l'event-driven. |
| [nats-io/nats-server](https://github.com/nats-io/nats-server) | ≈ 21 000 | 2026-12-01 | Messagerie légère pub/sub, très bonne pour commencer. |
| [etcd-io/etcd](https://github.com/etcd-io/etcd) | ≈ 53 000 | 2026-12-01 | KV distribué et consensus Raft. La référence pour comprendre le leader election. |
| [redis/redis](https://github.com/redis/redis) | ≈ 78 000 | 2026-12-01 | Cache, structures de données, streams, verrous. |
| [valkey-io/valkey](https://github.com/valkey-io/valkey) | ≈ 28 000 | 2026-12-01 | Fork open source de Redis sous Linux Foundation. |
| [vitessio/vitess](https://github.com/vitessio/vitess) | ≈ 21 000 | 2026-12-01 | Sharding MySQL, né chez YouTube. |
| [cockroachdb/cockroach](https://github.com/cockroachdb/cockroach) | ≈ 33 000 | 2026-09-23 | SQL distribué géo-répliqué. |
| [pingcap/tidb](https://github.com/pingcap/tidb) | ≈ 41 000 | 2026-12-01 | Base HTAP distribuée, compatible MySQL. |
| [minio/minio](https://github.com/minio/minio) | ≈ 61 000 | 2026-02-12 | Stockage objet compatible S3, pour émuler S3 sur la machine de labo. |
| [localstack/localstack](https://github.com/localstack/localstack) | ≈ 65 000 | 2026-03-23 | Émulation locale des services AWS (S3, SQS, DynamoDB, Lambda). |
| [debezium/debezium](https://github.com/debezium/debezium) | ≈ 13 000 | 2026-12-01 | Change Data Capture : transformer les écritures DB en événements. |
| [redpanda-data/redpanda](https://github.com/redpanda-data/redpanda) | ≈ 13 000 | 2026-11-12 | Streaming compatible Kafka en C++. |

## 3.7 Recherche

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [elastic/elasticsearch](https://github.com/elastic/elasticsearch) | ≈ 79 000 | 2026-12-01 | Moteur de recherche et analytics. |
| [opensearch-project/OpenSearch](https://github.com/opensearch-project/OpenSearch) | ≈ 14 000 | 2026-12-01 | Fork Apache d'Elasticsearch. |
| [meilisearch/meilisearch](https://github.com/meilisearch/meilisearch) | ≈ 60 000 | 2026-11-30 | Recherche rapide et simple à installer. |
| [typesense/typesense](https://github.com/typesense/typesense) | ≈ 27 000 | 2026-11-27 | Recherche typo-tolérante, bonne pour un premier projet. |

## 3.8 Fiabilité, observabilité, charge et chaos

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [grafana/k6](https://github.com/grafana/k6) | ≈ 32 000 | 2026-11-30 | Tests de charge scriptables en JS. Le plus simple pour mesurer une API NestJS. |
| [artilleryio/artillery](https://github.com/artilleryio/artillery) | ≈ 9 100 | 2026-10-20 | Tests de charge et scénarios HTTP/WebSocket. |
| [prometheus/prometheus](https://github.com/prometheus/prometheus) | ≈ 68 000 | 2026-12-01 | Métriques et alerting. |
| [open-telemetry/opentelemetry-js](https://github.com/open-telemetry/opentelemetry-js) | ≈ 3 500 | 2026-12-01 | SDK OpenTelemetry pour Node.js : traces, métriques, logs. |
| [jaegertracing/jaeger](https://github.com/jaegertracing/jaeger) | ≈ 23 000 | 2026-12-01 | Traces distribuées. |
| [chaos-mesh/chaos-mesh](https://github.com/chaos-mesh/chaos-mesh) | ≈ 8 000 | 2026-12-01 | Chaos engineering sur Kubernetes. |
| [litmuschaos/litmus](https://github.com/litmuschaos/litmus) | ≈ 5 800 | 2026-11-26 | Chaos engineering pour Kubernetes. |
| [Shopify/toxiproxy](https://github.com/Shopify/toxiproxy) | ≈ 13 000 | 2026-10-14 | Proxy pour simuler latence, coupure, bande passante. Idéal pour les tests de panne. |
| [testcontainers/testcontainers-node](https://github.com/testcontainers/testcontainers-node) | ≈ 2 700 | non vérifié | Bases et services jetables dans les tests Node.js. |

## 3.9 Kubernetes, serverless et workflows

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [k3s-io/k3s](https://github.com/k3s-io/k3s) | ≈ 35 000 | 2026-11-25 | Kubernetes léger, adapté à une machine de labo. |
| [kubernetes-sigs/kind](https://github.com/kubernetes-sigs/kind) | ≈ 16 000 | 2026-12-01 | Kubernetes dans Docker, pour les tests locaux. |
| [argoproj/argo-cd](https://github.com/argoproj/argo-cd) | ≈ 25 000 | 2026-12-01 | Déploiement GitOps. |
| [knative/serving](https://github.com/knative/serving) | ≈ 6 100 | 2026-12-01 | Serverless sur Kubernetes. |
| [openfaas/faas](https://github.com/openfaas/faas) | ≈ 26 000 | non vérifié | Serverless simple sur Kubernetes. |
| [dapr/dapr](https://github.com/dapr/dapr) | ≈ 26 000 | 2026-11-30 | Runtime distribué : pub/sub, state, service invocation. |
| [temporalio/temporal](https://github.com/temporalio/temporal) | ≈ 25 000 | 2026-12-01 | Orchestration de workflows durables. Alternative aux sagas maison. |

## 3.10 Edge, proxy et API gateway

| Dépôt | Étoiles | Dernier commit | Pourquoi |
|---|---:|---|---|
| [traefik/traefik](https://github.com/traefik/traefik) | ≈ 66 000 | 2026-12-01 | Reverse proxy et edge router, très simple avec Docker. |
| [envoyproxy/envoy](https://github.com/envoyproxy/envoy) | ≈ 29 000 | 2026-12-01 | Proxy L4/L7 haute performance, brique de nombreux service meshes. |
| [Kong/kong](https://github.com/Kong/kong) | ≈ 44 000 | 2026-11-23 | API gateway. |
| [apache/apisix](https://github.com/apache/apisix) | ≈ 17 000 | 2026-12-01 | API gateway cloud-native. |
| [wiremock/wiremock](https://github.com/wiremock/wiremock) | ≈ 7 400 | 2026-12-01 | Mock de services HTTP pour tester les pannes et les contrats. |

---

# 4. Cours et plateformes

## 4.1 Plateformes d'apprentissage

### Devmaxx

- **Lien** : <https://devmaxx.dev>
- **Vérification** : page ouverte le 01/12/2026.
- **Ce que c'est** : une application d'apprentissage « une leçon par jour » sur le system design, le DevOps, le ML et la cybersécurité. Le site annonce huit parcours (Intro to System Design, Advanced System Design, System Design Interviews, etc.) et une question de design par jour.
- **Pourquoi l'utiliser** : format court, régulier, avec répétition espacée. Bon pour réviser les compromis, pas pour remplacer un projet.
- **Comment l'utiliser** : choisir le parcours « Intro to System Design » puis « System Design Interviews » ; faire une leçon par jour en parallèle d'un projet.

### roadmap.sh

- **Lien** : <https://roadmap.sh>
- **Vérification** : page ouverte le 01/12/2026 ; la page indique 31 roadmaps métier et 62 roadmaps de compétences, et environ 373 000 étoiles GitHub.
- **Ce que c'est** : des feuilles de route visuelles pour développeur, backend, software architect, system design, DevOps, Kubernetes, TypeScript, Node.js.
- **Pourquoi l'utiliser** : pour repérer les trous dans un parcours, pas pour suivre un ordre rigide.
- **Comment l'utiliser** : ouvre les roadmaps « Backend », « System Design », « Software Architect » et « Kubernetes » ; coche ce que tu sais déjà.

### ByteByteGo

- **Lien** : <https://bytebytego.com>
- **Vérification** : page ouverte le 01/12/2026.
- **Ce que c'est** : des cours textuels illustrés (system design, ML system design, GenAI system design, coding patterns) et une chaîne YouTube. Les livres *System Design Interview* viennent du même auteur.
- **Pourquoi l'utiliser** : les schémas et les cas concrets sont excellents pour préparer un entretien ou structurer une réponse.
- **Comment l'utiliser** : prendre un cours, puis refaire le cas sur ton machine de labo avec des mesures réelles.

## 4.2 Cours universitaires

### MIT 6.5840 — Distributed Systems (Spring 2026)

- **Lien** : <https://pdos.csail.mit.edu/6.5840/>
- **Vérification** : page ouverte le 01/12/2026 ; page d'accueil « Spring 2026 ».
- **Pourquoi** : le cours de référence sur les systèmes distribués : tolérance aux pannes, réplication, cohérence, consensus, labs en Go (MapReduce, Raft, sharding).
- **Comment l'utiliser** : lire les cours et les papiers ; faire les labs seulement si tu veux le niveau théorie.

### Cambridge — Concurrent and Distributed Systems (2023-2024)

- **Lien** : <https://www.cl.cam.ac.uk/teaching/2324/ConcDisSys/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : un cours structuré sur la concurrence et le distribué : threads, verrous, transactions, RPC, temps logique, réplication, consensus, CRDT, Spanner.
- **Comment l'utiliser** : choisir les chapitres qui comblent tes lacunes.

## 4.3 Livres et documents gratuits en ligne

### Google SRE Book et Workbook

- **Livres** : <https://sre.google/sre-book/table-of-contents/> et <https://sre.google/workbook/table-of-contents/>
- **Vérification** : pages ouvertes le 01/12/2026.
- **Pourquoi** : les deux livres SRE sont gratuits en ligne et couvrent SLO, alerting, incidents, postmortems, capacity.
- **Comment l'utiliser** : lire le chapitre 3 du SRE book, puis le chapitre 2 du workbook, et appliquer à un projet.

### The Twelve-Factor App

- **Lien** : <https://12factor.net/>
- **Vérification** : page ouverte le 01/12/2026 ; dernière mise à jour 2017.
- **Pourquoi** : les 12 facteurs d'une application déployable : configuration, dépendances, processus sans état, logs, portabilité, parité dev/prod, arrêt propre.
- **Comment l'utiliser** : checklist avant de conteneuriser un service.

### Martin Fowler — Microservices

- **Lien** : <https://martinfowler.com/articles/microservices.html>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 25 mars 2014.
- **Pourquoi** : l'article fondateur qui définit le style microservices et ses compromis.
- **Comment l'utiliser** : à lire avec un œil critique ; les principes restent, le contexte a changé.

### Martin Fowler — Bounded Context

- **Lien** : <https://martinfowler.com/bliki/BoundedContext.html>
- **Vérification** : page ouverte le 01/12/2026 ; article daté du 15 janvier 2014.
- **Pourquoi** : l'explication courte de la frontière la plus importante du DDD.
- **Comment l'utiliser** : à relier à Learning DDD et aux frontières de modules NestJS.

### microservices.io — Pattern language

- **Lien** : <https://microservices.io/patterns/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : le catalogue de patterns de Chris Richardson : decomposition, data, communication, deployment, testing, UI, observability.
- **Comment l'utiliser** : ouvrir un pattern quand tu dois justifier une brique.

### Google API Improvement Proposals (AIP)

- **Lien** : <https://google.aip.dev/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : les règles de conception d'API de Google : ressources, méthodes standard, pagination, erreurs, évolution.
- **Comment l'utiliser** : comme checklist de revue d'API.

### Zalando RESTful API and Event Guidelines

- **Lien** : <https://opensource.zalando.com/restful-api-guidelines/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : des règles concrètes et argumentées pour REST et les événements : nommage, URLs, codes HTTP, pagination, erreurs, compatibilité, idempotence.
- **Comment l'utiliser** : piocher les règles qui correspondent au projet, pas tout appliquer aveuglément.

### RFC 9457 — Problem Details for HTTP APIs

- **Lien** : <https://www.rfc-editor.org/rfc/rfc9457.html>
- **Vérification** : page ouverte le 01/12/2026 ; RFC publiée en juillet 2023.
- **Pourquoi** : le standard des erreurs d'API : `type`, `title`, `status`, `detail`, `instance`.
- **Comment l'utiliser** : dès le premier projet, pour éviter un format d'erreur différent par service.

### Principles of Chaos Engineering

- **Lien** : <https://principlesofchaos.org/>
- **Vérification** : page ouverte le 01/12/2026 ; dernière mise à jour mars 2019.
- **Pourquoi** : les principes qui encadrent une expérience de chaos : hypothèse, état stable, blast radius, production.
- **Comment l'utiliser** : avant de lancer quoi que ce soit sur la machine de labo partagée, définir le blast radius.

## 4.4 Sécurité

### OWASP ASVS

- **Lien** : <https://owasp.org/www-project-application-security-verification-standard/>
- **Vérification** : page ouverte le 01/12/2026 ; ASVS 5.0.0 datée du 30 mai 2025.
- **Pourquoi** : une checklist de vérification de sécurité applicative, classée par niveau.
- **Comment l'utiliser** : choisir le niveau adapté au projet et vérifier les points un par un.

### OWASP Top 10

- **Lien** : <https://owasp.org/Top10/>
- **Vérification** : page ouverte le 01/12/2026 ; redirige vers la version 2025.
- **Pourquoi** : les grandes catégories de risques web.
- **Comment l'utiliser** : comme sensibilisation, pas comme audit complet.

### OWASP Cheat Sheet Series

- **Lien** : <https://cheatsheetseries.owasp.org/>
- **Vérification** : page ouverte le 01/12/2026.
- **Pourquoi** : des fiches pratiques par sujet (auth, sessions, JWT, SSRF, etc.).
- **Comment l'utiliser** : lire la fiche correspondant à la fonctionnalité en cours.

## 4.5 Documentation technique utile

| Sujet | Lien | Vérification |
|---|---|---|
| gRPC | <https://grpc.io/docs/> | page ouverte le 01/12/2026 |
| Kubernetes | <https://kubernetes.io/docs/home/> | page ouverte le 01/12/2026 |
| PostgreSQL | <https://www.postgresql.org/docs/> | page ouverte le 01/12/2026 ; PostgreSQL 19 current |
| Apache Kafka | <https://kafka.apache.org/documentation/> | page ouverte le 01/12/2026 ; redirection vers la doc |
| OpenTelemetry | <https://opentelemetry.io/docs/> | page ouverte le 01/12/2026 |
| Prometheus | <https://prometheus.io/docs/introduction/overview/> | page ouverte le 01/12/2026 |
| Grafana k6 | <https://grafana.com/docs/k6/latest/> | page ouverte le 01/12/2026 |
| CNCF Landscape | <https://landscape.cncf.io/> | page ouverte le 01/12/2026 |
| TypeScript Handbook | <https://www.typescriptlang.org/docs/handbook/intro.html> | page ouverte le 01/12/2026 |
| Node.js Docs | <https://nodejs.org/en/docs> | page ouverte le 01/12/2026 |

---

# 5. Correspondance projet → sources

Cette table relie les neuf familles de projets aux sources les plus utiles. Elle ne remplace pas les chapitres ci-dessus ; elle sert à choisir vite.

| Projet | Livres de fond | Blogs / articles | Dépôts et outils |
|---|---|---|---|
| E-commerce type Amazon | DDIA ; Building Microservices 2e ; Microservices Patterns ; System Design Interview vol. 2 (S3, stockage) | Amazon Builders' Library ; Shopify Engineering ; eBay ; Zalando ; Booking | Kafka, Redis, PostgreSQL + PostGIS, OpenSearch, k6 |
| VTC / géolocalisation type Uber | DDIA (partitionnement) ; System Design Interview vol. 2 (Maps, proximity) ; Designing Distributed Systems (sharded) | Uber H3 ; Uber Schemaless ; Uber DOMA ; Grab ; S2 Geometry ; PostGIS | uber/h3, etcd, Redis, Kafka |
| Streaming vidéo type Netflix / YouTube | Streaming Systems ; High Performance Browser Networking ; System Design Interview vol. 1 (YouTube) | Netflix Open Connect ; DASH-IF ; RFC 8216 ; Spotify | Vitess (YouTube), caches, stockage objet |
| Visioconférence type Zoom | High Performance Browser Networking (WebRTC) ; DDIA (latence) | WebRTC ; RFC 8825 ; RFC 8826 ; RFC 6455 ; RFC 9000 ; LiveKit ; Jitsi | pion/webrtc, livekit, jitsi, versatica/mediasoup |
| Chat type Discord / WhatsApp | DDIA (streaming) ; Streaming Systems ; System Design Interview vol. 1 (chat) | Discord billions ; Discord trillions ; Slack Flannel ; Signal ; Matrix | Kafka, ScyllaDB/Cassandra (concepts), Redis, WebSocket |
| ML temps réel | Machine Learning System Design Interview ; Systems Performance | vLLM ; PagedAttention ; Anyscale ; Anthropic Engineering ; OpenAI Kubernetes | vllm, ray, Triton (non vérifié ici) |
| Paiements | DDIA (transactions) ; Microservices Patterns (sagas) ; Building Secure and Reliable Systems | Stripe rate limiters ; Stripe online migrations ; Stripe idempotence ; PCI SSC | PostgreSQL, outbox, idempotency keys |
| Recherche | System Design Interview vol. 1 (autocomplete) ; DDIA (index) | Elastic Blog ; OpenSearch Blog ; Algolia Engineering ; Lucene | elasticsearch, meilisearch, typesense, OpenSearch |
| Billetterie | System Design Interview vol. 2 (hotel reservation) ; DDIA (transactions) | Queue-it ; SeatGeek ; Booking | PostgreSQL, Redis, k6, toxiproxy |

---

# 6. Sources non vérifiées

Ces sources sont citées pour la transparence. Elles ne doivent pas être utilisées comme référence principale tant qu'elles n'ont pas été re-vérifiées.

| Source | Problème constaté |
|---|---|
| Netflix Tech Blog — accès direct <https://netflixtechblog.com/> | HTTP 403 pour les robots. Métadonnées lues indirectement (titre « Netflix TechBlog »), mais le contenu des articles n'a pas été lu directement. |
| Lyft Engineering — <https://eng.lyft.com/> | HTTP 403. Non vérifié. |
| Etsy Code as Craft — <https://codeascraft.com/> | HTTP 403. Non vérifié. |
| Airbnb Engineering — <https://medium.com/airbnb-engineering> | HTTP 403. Non vérifié. |
| WhatsApp — « 1 million is so 2011 » <https://blog.whatsapp.com/1-million-is-so-2011> | HTTP 400. Non vérifié. |
| Eventbrite Engineering — <https://www.eventbrite.com/engineering/> | HTTP 404. Non vérifié. |
| Stanford — « The Anatomy of a Large-Scale Hypertextual Web Search Engine » <http://infolab.stanford.edu/~backrub/google.html> | Erreur de transport, aucun statut HTTP. Non vérifié. |
| Stanford — « Introduction to Information Retrieval » <https://nlp.stanford.edu/IR-book/> | Erreur de transport, aucun statut HTTP. Non vérifié. |
| O'Reilly — Building Microservices 2e <https://www.oreilly.com/library/view/building-microservices-2nd/9781492034018/> | HTTP 403. Le lien de l'auteur a été utilisé à la place. |
| *Implementing Service Level Objectives* | La recherche Open Library avec l'ISBN testé n'a pas confirmé la fiche. Non vérifié ; non retenu dans la liste principale. |
| ISBN 978-1-0981-1906-5 — DDIA 2e | Absent d'Open Library au moment de la vérification, mais confirmé sur la page officielle de Martin Kleppmann (mars 2026). |
| Redis docs — <https://redis.io/docs/latest/> | HTTP 404. Utiliser le dépôt `redis/redis` ou la documentation du site Redis. |
| GitHub API pour certains dépôts | Limite de débit atteinte lors de la dernière passe. Les étoiles restent vérifiées par badge, mais le dernier commit de `versatica/mediasoup`, `openfaas/faas` et `testcontainers/testcontainers-node` est marqué « non vérifié ». |
| Twitch Engineering | URL accessible (200), mais contenu rendu en JavaScript : aucun titre ni date lisible. Vérifié pour l'URL seulement. |

---

# 7. Comment re-vérifier une source

La vérification doit être refaite avant de publier un cours ou un article. Voici les points d'entrée.

## GitHub

- Étoiles et métadonnées : <https://api.github.com/repos/OWNER/REPO>
- Dernier commit : <https://api.github.com/repos/OWNER/REPO/commits?per_page=1>
- Badge léger (étoiles arrondies) : <https://img.shields.io/github/stars/OWNER/REPO.json>
- Lire `stargazers_count` et `pushed_at` pour les valeurs exactes.

## Livres

- Open Library : <https://openlibrary.org/search.json?isbn=ISBN&fields=title,subtitle,author_name,first_publish_year,publish_year,publisher,edition_count>
- Vérifier ensuite la page de l'éditeur ou de l'auteur pour l'édition exacte.

## Articles et blogs

- Ouvrir la page et lire le titre, la date et l'auteur.
- Si la page bloque les robots, noter « non vérifié » et chercher une source officielle alternative (papier, documentation, dépôt).

## RFC et standards

- RFC Editor : <https://www.rfc-editor.org/>
- Vérifier le numéro, le titre et la date de publication.

---

## Règles de fraîcheur

1. **Un livre de plus de cinq ans** reste utile pour les concepts, pas pour la syntaxe d'un outil.
2. **Un article de blog** doit être daté et relié à un problème réel. Un article de 2015 sur Cassandra peut encore être excellent, mais vérifie ce qui a changé depuis.
3. **Un dépôt GitHub** doit être lu avec ses issues, ses releases et son dernier commit. Un dépôt populaire mais abandonné n'est pas une référence de production.
4. **Les chiffres** (étoiles, QPS, latence, nombre de nœuds) sont des ordres de grandeur, pas des promesses. Ne les recopie pas sans contexte.
5. **Une source non vérifiée** ne doit pas devenir une source principale. Elle peut rester une piste à explorer.

---

## Le mot de la fin

Pour devenir senior, la source la plus importante reste **ton propre système mesuré**. Les livres donnent le vocabulaire, les blogs donnent les problèmes réels, les dépôts donnent le code. Mais c'est la boucle « mesurer → goulot → plus petite brique → mesurer » qui transforme ces lectures en compétence.

Choisis un projet, une mesure, une brique. Puis recommence.
