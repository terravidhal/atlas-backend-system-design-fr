# Atlas — PROGRAMME : de la première API NestJS aux très grandes architectures

> **But** : devenir **senior software engineer** en construisant, mesurant et documentant des systèmes backend de plus en plus grands. On ne collectionne pas des exercices isolés. On fait grandir **une même application**, puis on construit des **projets capstone** inspirés de systèmes réels : e-commerce, VTC géolocalisé, streaming vidéo, visioconférence, chat, ML temps réel, paiements, recherche, billetterie, réseau social.
>
> **Méthode imposée** : partir simple, **mesurer**, trouver le goulot, ajouter **la plus petite brique** qui le règle, mesurer de nouveau. Chaque brique doit répondre à un problème observé. Une brique sans mesure est une dette, pas une architecture.
>
> **Place dans le dossier** : ce programme utilise `CATALOGUE.md` pour les patterns, `CAS-REELS.md` pour les cas d'entreprise, `LABO.md` pour les outils de simulation, `SOURCES.md` pour les sources vérifiées.
>
> **Règle de preuve** : on distingue toujours **mesuré** (un chiffre observé sur la machine de labo, daté, avec machine et charge), **documenté** (un fait lu dans une source vérifiée) et **hypothèse** (une attente non encore mesurée). Les « chiffres cibles » de ce programme sont des **hypothèses de travail**. Ils seront remplacés par les mesures réelles. Aucun chiffre n'est présenté comme un résultat déjà obtenu.
>
> **Sources** : ce document ne crée **aucun lien externe nouveau**. Il renvoie aux codes de `SOURCES.md`, dont les liens, dates, éditions, étoiles et derniers commits ont été vérifiés le **1er décembre 2026**. Les noms de dépôts `atlas-*` sont des **dépôts à créer** : aucun chiffre d'étoiles ni de dernier commit ne s'y applique.
>
> **Machine de labo** : 8 cœurs, 23 Go de RAM, environ 120 Go de disque libres, **partagée avec d'autres usages**. Ce document ne fait qu'écrire : rien n'est installé, aucun conteneur n'est lancé, aucune charge n'est générée. Toute exécution future passe par le contrat de sécurité de `LABO.md`.
>
> **Ordre de lecture** : le parcours officiel est [`PARCOURS.md`](../PARCOURS.md). Ce programme décrit la carte complète des niveaux, pas l'ordre de lecture.

---

## Table des matières

- 0. Mode d'emploi
- 1. Vue d'ensemble
- 2. Niveau 0 — Fondations NestJS et mesure
- 3. Niveau 1 — Le fil rouge `atlas-core`
- 4. Niveau 2 — Les capstones
- 5. Niveau 3 — Synthèse à très grande échelle
- 6. Matrice pattern × projet
- 7. Niveau 4 — Le futur site d'apprentissage
- 8. Sources, vérification et limites
- 9. Annexes : modèles et checklists

---

## 0. Mode d'emploi

### 0.1 À qui s'adresse ce programme

À toi, jeune développeur qui sait déjà programmer et qui veut devenir senior en architecture backend. Le programme suppose :

- une base en TypeScript et en JavaScript ;
- une connaissance minimale de Git, du terminal et de HTTP ;
- la volonté de **mesurer** au lieu de deviner ;
- l'acceptation de travailler sur une machine de labo partagée, avec des limites strictes.

Le programme est conçu pour un apprentissage **par projet**, pas par cours théorique. Chaque notion est suivie d'une implémentation, d'une mesure, d'une panne simulée et d'un document de décision.

### 0.2 Ce que ce programme n'est pas

Ce programme **ne reprend pas** l'ancienne approche :

- une collection d'exercices isolés, sans lien avec un projet ni avec une méthode ;
- des briques qui tombent du ciel (« on met Kafka », « on shard », « on passe en microservices ») ;
- des architectures dessinées avant d'avoir mesuré ;
- des chiffres inventés ou copiés sans contexte.

Le programme n'ajoute pas une collection d'exercices isolés. Les dix exercices de conception du niveau 0 sont rangés dans `niveau-0/exercices/` et reliés à la méthode de `niveau-0/conception/` et au projet B.

Il reprend l'approche « System design 101 » :

1. partir du plus simple ;
2. mesurer une ligne de base ;
3. nommer le goulot avec des chiffres ;
4. ajouter la plus petite brique ;
5. mesurer de nouveau ;
6. documenter le compromis et la condition de retrait.

### 0.3 Les trois niveaux de preuve

| Niveau | Ce qu'on peut affirmer | Exemple |
|---|---|---|
| **Mesuré** | Un chiffre observé sur la machine de labo, à une date, avec machine, charge et version du code | « p95 = 180 ms à 50 req/s avec PostgreSQL limité à 2 Go » |
| **Documenté** | Un fait lu dans une source vérifiée de `SOURCES.md` | « Discord est passé de 177 nœuds Cassandra à 72 nœuds ScyllaDB » |
| **Hypothèse** | Une attente non encore mesurée | « Le cache devrait réduire la charge base de 60 % » |

Une décision d'architecture doit citer au moins une mesure ou une source documentée. Une hypothèse devient une mesure avant de devenir une règle.

### 0.4 Conventions

**Codes projets**

| Code | Dépôt | Rôle |
|---|---|---|
| **FIL** | `atlas-core` | Fil rouge : la même application qui grandit |
| **CAP-C** | `atlas-commerce` | Mini e-commerce |
| **CAP-R** | `atlas-ride` | VTC et géolocalisation temps réel |
| **CAP-S** | `atlas-stream` | Streaming vidéo |
| **CAP-V** | `atlas-visio` | Visioconférence |
| **CAP-H** | `atlas-chat` | Chat |
| **CAP-A** | `atlas-assistant` | Assistant conversationnel temps réel |
| **CAP-P** | `atlas-pay` | Paiements et grand livre |
| **CAP-Q** | `atlas-search` | Recherche |
| **CAP-T** | `atlas-tickets` | Billetterie à forte demande |
| **CAP-D** | `atlas-feed` | Réseau social et fil d'actualité |
| **CAP-O** | `atlas-platform` | Socle d'exploitation, d'observabilité et de chaos |
| **CAP-M** | `atlas-mega` | Synthèse finale à très grande échelle |

**Identifiants de patterns** : `§x.y` renvoie à `CATALOGUE.md`. Exemple : `§2.14` = géospatial.

**Durées** : les durées sont des **estimations de planification**, pas des mesures. Elles sont données pour une personne à **plein temps** (35–40 h/semaine). À **12–15 h/semaine**, multiplier par environ 2,5 à 3.

**Fiche de mesure** : chaque campagne utilise le modèle de `CATALOGUE.md` §20.3 et le contrat de sécurité de `LABO.md` §0.

### 0.5 Portes de sortie

| Niveau | Tu peux passer au niveau suivant quand… |
|---|---|
| **N0** | Tu construis, testes, conteneurises et déploies une API NestJS avec PostgreSQL, auth, migrations, observabilité et un premier test de charge reproductible. |
| **N1** | Ton fil rouge a passé les onze étapes (0 à 10), chaque brique est justifiée par une mesure avant/après, et une game day a vérifié les pannes principales. |
| **N2** | Tu as terminé au moins trois capstones, dont un avec temps réel et un avec cohérence forte ; les autres sont documentés ou planifiés. |
| **N3** | Tu as assemblé `atlas-mega`, tenu un SLO, répondu à un incident simulé et produit une analyse de coût et de sécurité. |
| **N4** | Tes dépôts sont assez clairs pour servir de modèles à un jeune développeur sans explication orale. |

---

## 1. Vue d'ensemble

### 1.1 Carte des niveaux

```mermaid
flowchart TD
    N0["N0 — Fondations<br/>NestJS, validation, ORM, auth,<br/>tests, config, déploiement, mesure"] --> N1["N1 — Fil rouge<br/>une seule appli qui grandit<br/>monolithe → multi-région simulée"]
    N1 --> N2["N2 — Capstones<br/>e-commerce, VTC, streaming,<br/>visio, chat, ML, paiements,<br/>recherche, billetterie, feed"]
    N2 --> N3["N3 — Synthèse<br/>atlas-mega, SLO, coût,<br/>sécurité, chaos game day"]
    N3 --> N4["N4 — Transmission<br/>site d'apprentissage<br/>construit sur les dépôts"]

    M["Boucle permanente :<br/>mesurer → goulot →<br/>plus petite brique → mesurer"] -.-> N0
    M -.-> N1
    M -.-> N2
    M -.-> N3
    M -.-> N4
```

### 1.2 Tableau des niveaux

| Niveau | Objectif | Durée plein temps | Projets | Preuve de sortie |
|---|---|---:|---|---|
| **N0** | Savoir construire et mesurer une API propre | 6 semaines | `atlas-core` v0 | Baseline k6 + tests + déploiement |
| **N1** | Faire grandir la même appli jusqu’au multi-région simulé | 12 semaines | `atlas-core` | 11 étapes mesurées (0 à 10) + game day |
| **N2** | Pratiquer les domaines réels | 36–48 semaines | 10 capstones + `atlas-platform` | 3 capstones minimum, 10 pour la couverture complète |
| **N3** | Assembler, exploiter, prouver | 6–8 semaines | `atlas-mega` | SLO, incident, coût, sécurité |
| **N4** | Transmettre | 4 semaines | `atlas-academy` (à créer) | Site ou documentation navigable |

### 1.3 Parcours minimum et parcours complet

Le programme complet couvre **tous** les patterns de `CATALOGUE.md`. Tout le monde n'a pas besoin de tout construire la même année.

| Parcours | Contenu | Durée indicative (plein temps) |
|---|---|---|
| **Découverte** | N0 + fil rouge jusqu’à l’étape 5 (cache, réplicas, stockage objet) | 3–4 mois |
| **Confirmé** | N0 + fil rouge complet + 3 capstones choisis | 8–12 mois |
| **Senior complet** | Tout le programme + `atlas-mega` + site | 18–24 mois |

Ces durées supposent une personne à **plein temps**. À **12–15 h/semaine**, multiplie-les par environ 2,5 à 3 (voir §0.4).

La matrice de la section 6 décrit le **parcours complet**. Elle sert de contrat de couverture : chaque pattern doit être pratiqué au moins une fois dans au moins un dépôt.

### 1.4 Calendrier type

| Période | Contenu | Livrable |
|---|---|---|
| Semaines 1–6 | N0 | `atlas-core` v0, tests, Docker, première baseline |
| Semaines 7–18 | Fil rouge, étapes 0 à 10 | `atlas-core` final, ADR, mesures, game day |
| Semaines 19–66 | Capstones choisis | Dépôts `atlas-*`, README, C4, OpenAPI, mesures |
| Semaines 67–74 | `atlas-mega` | Synthèse, SLO, incident, coût, sécurité |
| Semaines 75–78 | Site d'apprentissage | Parcours navigable et index des patterns |

Ce calendrier est un **ordre de grandeur**. Une panne, un capstone plus long ou une session de mesure annulée décalent la suite. C'est normal : on ne sacrifie pas la mesure pour tenir un planning.

---

## 2. Niveau 0 — Fondations NestJS et mesure

### 2.1 Objectif du niveau 0

À la fin du niveau 0, tu sais :

- structurer une application NestJS en modules clairs ;
- valider les entrées et exposer un contrat OpenAPI ;
- modéliser et migrer une base PostgreSQL ;
- authentifier, autoriser et isoler les données ;
- tester le domaine, l’intégration et le chemin HTTP ;
- configurer sans secret dans le dépôt ;
- observer logs, métriques et traces ;
- conteneuriser et déployer ;
- mesurer une ligne de base avec `k6`.

Le niveau 0 n’est **pas** un cours exhaustif de NestJS. C’est le socle pratique qui évite que les niveaux suivants ne deviennent des exercices de framework.

Le niveau 0 ne se termine pas après les six chapitres visibles : le cours NestJS, la conception, les exercices et le projet 01 font partie du niveau.

### 2.2 Les cinq blocs réels du niveau 0

| Bloc | Chemin | Volume `.md` | Rôle |
|---|---|---:|---|
| Fil rouge | `niveau-0/fil-rouge/` | environ 10 000 mots | six chapitres qui construisent `atlas-core` |
| Cours NestJS | `niveau-0/nestjs/` | environ 275 000 mots | cours progressif A01 à C02 |
| Conception | `niveau-0/conception/` | environ 81 000 mots | dix fiches et dix modèles |
| Exercices | `niveau-0/exercices/` | environ 47 000 mots | dix exercices de conception |
| Projet 01 | `niveau-0/projet-01/` | environ 10 000 mots | premier projet complet |

Ces volumes sont des ordres de grandeur des fichiers Markdown, `node_modules` exclu. Le niveau 0 fait environ **425 000 mots** ; le fil rouge représente environ 2,4 % du niveau.

Le niveau 0 se lit dans l’ordre unique de [`PARCOURS.md`](../PARCOURS.md) : A01 à A05, conception 01 à 10, exercices 01 à 10, B01 à B12, C01/C02, projet 01, puis fil rouge 01 à 06 avec `atlas-core`. Aucun README de bloc ne propose un autre ordre.

**Prérequis par partie** :

| Partie | Node | Autres prérequis |
|---|---|---|
| `niveau-0/nestjs/` (A01 à C02) | 26.14.0 recommandé ; minimum 22.22.3 | npm |
| `niveau-0/conception/` et `niveau-0/exercices/` | aucun | lecture seule |
| `niveau-0/projet-01/` | 24.22.1, aligné sur `atlas-core` | npm ; PGlite pour les tests |
| `niveau-0/fil-rouge/` et `atlas-core/` | 24.22.1 ; minimum 24.7 | PostgreSQL 18, Docker optionnel, k6 optionnel |

### 2.3 Objectifs du niveau 0 et où ils sont traités

Les objectifs O0.1 à O0.10 sont des **objectifs pédagogiques**, pas des dossiers et pas les chapitres du fil rouge (01 à 06). Ce sont des objectifs transverses, couverts par les cinq blocs réels du niveau 0. Chaque objectif indique où il est traité.

#### O0.1 — Runtime, TypeScript et réseau

**Où c’est traité** : `niveau-0/nestjs/A01` à `A05`, `niveau-0/fil-rouge/01`, `atlas-core/docs/architecture.md`.

**Contenu** : boucle d’événements Node.js, promesses et annulation, streams et backpressure, HTTP/1.1 et HTTP/2, TLS, DNS, timeouts, erreurs typées, TypeScript strict.

**Pourquoi** : un backend senior doit comprendre ce qui se passe sous NestJS. Un `await` mal placé, un stream non consommé ou un timeout absent produisent des pannes que le framework ne corrige pas.

**Pratique intégrée au fil rouge** : endpoint `/health`, endpoint `/tasks` avec latence mesurée, journal structuré, arrêt propre.

**Sources** : `S-NODE`, `S-TS`, `S-HPBN`, `S-SP2`.

**Livrable** : un court `docs/runtime.md` qui explique la boucle d’événements, les limites et les choix de timeout.

#### O0.2 — Architecture NestJS

**Où c’est traité** : `niveau-0/nestjs/A05`, `niveau-0/nestjs/B01`, `niveau-0/fil-rouge/01`.

**Contenu** : modules, providers, injection de dépendances, contrôleurs, pipes, guards, interceptors, filtres d’exception, hooks de cycle de vie, modules dynamiques, configuration.

**Pourquoi** : sans frontières internes, un projet NestJS devient un ensemble de contrôleurs qui appellent la base. On apprend dès le début le **monolithe modulaire** (`§8.1`) et l’architecture hexagonale (`§8.2`).

**Pratique** : découper `atlas-core` en `tasks`, `projects`, `workspaces`, `auth`, `notifications`, `files`, `common`, `infra`. Un module ne lit pas les tables d’un autre : il passe par un service ou un port.

**Sources** : `S-NEST`, `S-CA`, `S-FSA`, `S-LDDD`.

**Livrable** : diagramme de modules et première ADR « monolithe modulaire plutôt que microservices ».

#### O0.3 — Validation, contrat et erreurs

**Où c’est traité** : `niveau-0/nestjs/A03`, `B01`, `B04`, `niveau-0/fil-rouge/01` et `05`.

**Contenu** : DTO, `class-validator` ou équivalent, `whitelist`, `forbidNonWhitelisted`, transformation, OpenAPI 3.1, RFC 9457 (Problem Details), pagination par curseur, versionnement, en-tête d’idempotence.

**Pourquoi** : une API sans contrat explicite casse ses clients. Une erreur non structurée rend le débogage et le support impossibles.

**Pratique** : tous les endpoints ont un DTO, un schéma OpenAPI, une erreur RFC 9457 et un test de contrat.

**Sources** : `S-AIP`, `S-ZALANDO-API`, `S-RFC9457`, `S-NEST`.

**Livrable** : `openapi.yaml` versionné, tests de contrat, page `/docs` non exposée publiquement en production.

#### O0.4 — Persistance PostgreSQL et ORM

**Où c’est traité** : `niveau-0/nestjs/B02`, `B09`, `B11`, `niveau-0/fil-rouge/01`.

**Contenu** : PostgreSQL, ORM (TypeORM en référence, Prisma en variante à trancher par ADR), entités, migrations, transactions, contraintes, index, `EXPLAIN (ANALYZE, BUFFERS)`, N+1, pool de connexions, pagination, verrouillage optimiste.

**Pourquoi** : la majorité des goulots réels sont dans les données. On apprend à lire un plan de requête avant d’ajouter un cache.

**Pratique** : table `tasks` avec 100 000 lignes, requête lente, index, mesure avant/après, coût sur les écritures.

**Sources** : `S-POSTGRES`, `S-DDIA`, `S-DBI`, `S-SP2`.

**Livrable** : schéma, migrations, `docs/donnees.md`, première fiche de mesure index.

#### O0.5 — Authentification et autorisation

**Où c’est traité** : `niveau-0/nestjs/B03`, `B05`, `B10`, `niveau-0/fil-rouge/04`.

**Contenu** : hachage de mot de passe (argon2 ou bcrypt), JWT d’accès court, refresh token avec rotation, guards, rôles et permissions, contrôle par ressource, isolation par tenant, rate limiting sur le login, OWASP ASVS.

**Pourquoi** : l’authentification n’est pas un module qu’on ajoute après. L’autorisation doit être vérifiée côté serveur, à chaque ressource, pas seulement dans l’interface.

**Pratique** : deux utilisateurs, deux workspaces ; tests qui tentent de lire et modifier les données de l’autre ; refus attendu.

**Sources** : `S-SE3`, `S-OWASP-ASVS`, `S-OWASP-CS`, `S-TM`, `S-BSRS`.

**Livrable** : module auth, tests d’isolation, `docs/securite.md`, modèle de menace initial.

#### O0.6 — Tests

**Où c’est traité** : `niveau-0/nestjs/B06`, `B07`, `niveau-0/fil-rouge/01` et `05`.

**Contenu** : tests unitaires du domaine sans base, tests d’intégration avec PostgreSQL réel (Testcontainers ou instance dédiée), tests e2e HTTP, tests de contrat OpenAPI, tests de charge `k6`, tests de panne simples avec `Toxiproxy` ou `WireMock`.

**Pourquoi** : un test qui mocke tout ne prouve rien sur la base, les migrations ou les transactions. Un test de charge qui n’est pas versionné ne se reproduit pas.

**Pratique** : pyramide de tests sur `atlas-core` ; un test qui échoue doit être ajouté avant chaque correction.

**Sources** : `S-BM2`, `S-TESTCONTAINERS`, `S-K6-DOC`, `S-TOXIPROXY`, `S-WIREMOCK`.

**Livrable** : `npm test`, `npm run test:e2e`, `load/baseline.js`, rapport de couverture raisonnable (pas un concours de pourcentage).

#### O0.7 — Configuration, secrets et douze facteurs

**Où c’est traité** : `niveau-0/nestjs/B08`, `niveau-0/fil-rouge/01`.

**Contenu** : `@nestjs/config` ou équivalent, validation du schéma d’environnement, fichiers `.env.example`, secrets hors dépôt, rotation, configuration par environnement, principes des douze facteurs.

**Pourquoi** : un secret dans Git est un incident. Une configuration non validée échoue au démarrage ou, pire, en production.

**Pratique** : démarrage refusé si une variable critique manque ; aucun secret dans les logs ; `.env` ignoré.

**Sources** : `S-12FACTOR`, `S-BSRS`, `S-SE3`, `S-OWASP-ASVS`.

**Livrable** : `docs/config.md`, schéma d’environnement, procédure de rotation d’un secret.

#### O0.8 — Observabilité de base

**Où c’est traité** : `niveau-0/fil-rouge/02` et `03`, `atlas-core/docs/observabilite.md`.

**Contenu** : logs JSON avec identifiant de corrélation, métriques Prometheus (latence, débit, erreurs, saturation), traces OpenTelemetry, SLI/SLO simple, alertes actionnables.

**Pourquoi** : sans observabilité, on ne sait pas si une brique a amélioré ou dégradé le système. Les logs ne remplacent pas les métriques, et les métriques ne remplacent pas les traces.

**Pratique** : instrumenter `atlas-core` dès la première version ; un dashboard local ; une alerte sur le taux d’erreur et la latence p95.

**Sources** : `S-SRE`, `S-SREW`, `S-PROM`, `S-PROM-DOC`, `S-OTEL`, `S-OTEL-DOC`, `S-JAEGER`.

**Livrable** : `docs/observabilite.md`, dashboard JSON, première définition de SLI/SLO.

#### O0.9 — Conteneurs, CI/CD et déploiement

**Où c’est traité** : `niveau-0/nestjs/B12`, `niveau-0/fil-rouge/05` et `06`.

**Contenu** : Docker multi-étapes, image non privilégié, healthcheck, arrêt propre, `docker compose`, job de migration, CI (lint, tests, build, scan d’image), versionnement d’image, déploiement local bleu/vert.

**Pourquoi** : une application qui ne se déploie pas de façon reproductible n’est pas un système. Le déploiement fait partie du produit.

**Pratique** : `docker compose` sur la machine de laboratoire, limites CPU/mémoire, migration avant démarrage, healthcheck, retour arrière.

**Sources** : `S-12FACTOR`, `S-K8S`, `S-K3S`, `S-BM2`, `S-ARGOCD`.

**Livrable** : `Dockerfile`, `compose.yaml`, pipeline CI, `docs/deploiement.md`, procédure de retour arrière.

#### O0.10 — Mesure et performance

**Où c’est traité** : `niveau-0/fil-rouge/03` et `06`, `atlas-core/load/`, `atlas-core/mesures/`.

**Contenu** : scénarios `k6`, montée en charge, paliers, p50/p95/p99, débit, taux d’erreur, saturation CPU/RAM/disque/réseau, lecture de `docker stats`, fiche de mesure.

**Pourquoi** : c’est la compétence qui distingue un senior : savoir dire **où** est le goulot et **comment** le prouver. Une optimisation sans mesure est une croyance.

**Pratique** : baseline `atlas-core` à 1, 10, 50, 100 utilisateurs virtuels ; identifier le point où la latence décolle.

**Sources** : `S-K6`, `S-K6-DOC`, `S-SP2`, `S-SRE`, `S-SREW`, `S-BPF`.

**Livrable** : `load/` versionné, `mesures/baseline.md`, graphique ou tableau avant/après.

### 2.4 Projet de sortie du niveau 0 : `atlas-core` v0

Le niveau 0 contient deux projets distincts :

- `niveau-0/projet-01/` : premier projet complet, un raccourcisseur d’URL avec conception et API en SQL direct. Il sert à vivre tout le cycle une première fois.
- `atlas-core/` : fil rouge du niveau 0 et du niveau 1, une API de gestion de tâches mesurée. C’est le projet de sortie décrit ci-dessous.

**Produit** : un SaaS de gestion de tâches multi-tenant. Workspaces, projets, tâches, commentaires, pièces jointes, notifications, activité, recherche simple.

**Périmètre v0** :

- authentification email/mot de passe et JWT ;
- CRUD workspaces, projets, tâches ;
- commentaires et activité ;
- upload d’une pièce jointe sur disque local ;
- recherche simple par titre ;
- notifications dans l’application (pas encore de file) ;
- tests, OpenAPI, Docker, CI, métriques, traces.

**Architecture v0** :

```mermaid
flowchart LR
    U["Navigateur"] --> N["NestJS<br/>monolithe modulaire"]
    N --> PG[("PostgreSQL")]
    N --> FS["Disque local<br/>(pièces jointes)"]
    N --> LOG["Logs JSON"]
    N --> MET["Métriques Prometheus"]
    N --> TR["Traces OpenTelemetry"]
    K6["k6"] --> N
```

**Expériences de baseline** :

| Expérience | Charge | Métrique | Cible de décision |
|---|---|---|---|
| Lecture de tâches | 100 000 tâches, 10→100 VU | p50/p95/p99, débit, erreurs | Identifier le genou de latence |
| Écriture de tâches | 10→50 VU | p95, CPU base, connexions | Savoir si la base ou l’application sature |
| Recherche `LIKE` | 100 000 tâches | p95, lignes lues | Prouver le besoin d’index ou de recherche |
| Upload | 10 Mo × 20 en parallèle | p95, disque, mémoire | Vérifier la limite du disque local |

**Critères de sortie** :

- l’application démarre avec une configuration validée ;
- les migrations passent sur une base vide ;
- les tests unitaires, d’intégration et e2e passent ;
- un utilisateur ne peut pas lire les données d’un autre tenant ;
- un test `k6` reproductible produit un fichier de résultats ;
- le goulot de la v0 est nommé avec des chiffres.

---

## 3. Niveau 1 — Le fil rouge `atlas-core`

### 3.1 Le produit qui grandit

`atlas-core` est la **même application** du début à la fin. On ne change pas de projet à chaque pattern. On ajoute une brique, on mesure, puis on continue.

Fonctions : workspaces, projets, tâches, commentaires, pièces jointes, notifications, activité, recherche, tableaux de bord, exports.

Le fil rouge traverse exactement la séquence demandée :

```mermaid
flowchart LR
    A["0. Une machine"] --> B["1. Load balancer"]
    B --> C["2. Cache"]
    C --> D["3. Réplicas"]
    D --> E["4. Stockage objet<br/>+ CDN"]
    E --> F["5. Files"]
    F --> G["6. Sharding"]
    G --> H["7. Microservices"]
    H --> I["8. Kubernetes"]
    I --> J["9. Multi-région<br/>simulée"]
    J --> K["10. Stabilisation<br/>SLO, coût, chaos"]
```

> **Important** : les colonnes « avant » et « après » des tableaux ci-dessous sont des **cibles de travail**, pas des mesures. Elles servent à formuler une hypothèse et un critère d’abandon. Chaque campagne réelle remplace ces valeurs par les chiffres observés.

### 3.2 Étape 0 — Une seule machine

**Problème à mesurer** : on ne connaît pas la capacité de la version simple. Sans baseline, toute brique est une croyance.

**Plus petite brique** : aucune. On mesure d’abord.

**Expérience** : PostgreSQL et NestJS sur la même machine, limites Docker, 100 000 tâches, 10 000 utilisateurs, montée `k6` de 10 à 150 utilisateurs virtuels.

| Métrique | Avant | Après | Critère de décision |
|---|---|---|---|
| p95 | inconnu | à mesurer | Noter le palier où p95 double |
| Débit | inconnu | à mesurer | Noter le débit maximal stable |
| CPU application | inconnu | à mesurer | Distinguer CPU app et CPU base |
| Connexions base | inconnu | à mesurer | Vérifier la saturation du pool |

**Pannes à simuler** : aucune au début. On observe seulement.

**Livrables** : `mesures/000-baseline.md`, scénario `k6`, capture des métriques, nom du premier goulot.

**Sortie** : on peut dire « à X req/s, le goulot est Y, avec p95 = Z ». Sinon, on ne passe pas à l’étape suivante.

### 3.3 Étape 1 — Load balancer et service sans état

**Problème mesuré** : une instance sature son CPU, un redémarrage coupe le service, et les sessions locales empêchent de répartir les requêtes.

**Plus petite brique** : deux instances NestJS sans état derrière Traefik, avec health checks, drainage et sessions externalisées (`§1.2`, `§1.3`, `§1.4`).

**Expérience** : même charge qu’à l’étape 0, une instance puis deux ; tuer une instance pendant la charge ; vérifier qu’aucune requête en cours n’est perdue au drainage.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Débit | 1 instance | +70 % à 2 instances | Le gain est réel, pas seulement du CPU |
| p95 | référence | −30 % | La queue baisse, pas seulement la moyenne |
| Erreurs à la panne | 100 % des requêtes de l’instance | 0 pendant le drainage | Les health checks et le drain fonctionnent |
| Reprise | manuelle | < 10 s | Une instance retirée puis remise sert à nouveau |

**Pannes à simuler** : arrêt brutal d’une instance, health check trop strict, health check trop laxiste, session locale oubliée, proxy saturé.

**Livrables** : `compose.lb.yaml` avec deux instances, configuration HAProxy, ADR « sessions sans état » et « drainage », tests croisés et de readiness.

**Sortie** : le service survit à la perte d’une instance sans erreur visible pour l’utilisateur.

### 3.4 Étape 2 — Cache

**Problème mesuré** : la base reçoit les mêmes lectures de tâches et de projets ; son CPU monte alors que les données changent peu.

**Plus petite brique** : cache-aside Redis avec TTL, invalidation explicite sur écriture, verrou de type singleflight contre la ruée (`§3.1`, `§3.3`, `§3.4`, `§3.5`).

**Expérience** : charge 80 % lecture / 20 % écriture ; mesurer taux de succès, QPS base, p95 ; faire expirer une clé chaude ; couper Redis ; provoquer une écriture puis relire.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Taux de succès cache | 0 % | > 80 % | Le cache sert vraiment |
| QPS lecture base | référence | −60 % | La base respire |
| p95 lecture | référence | −40 % | Le gain est perceptible |
| Lectures périmées | 0 | < 1 s après invalidation | Le métier accepte ce retard |
| Pic base à l’expiration | 1× | < 1,1× avec verrou/jitter | Pas de stampede |

**Variante à mesurer** : comparer cache-aside et write-through sur une lecture de tâche ; mesurer la latence d’écriture, les lectures périmées et le comportement après arrêt du cache (`§3.2`).

**Pannes à simuler** : Redis indisponible, invalidation perdue, clé chaude expirée, latence réseau vers Redis, redémarrage Redis.

**Livrables** : module cache, métriques de succès, ADR cache et TTL, test de stampede.

**Sortie** : on peut retirer le cache et voir la différence ; on sait aussi dans quelles conditions il sert des données fausses.

### 3.5 Étape 3 — Réplicas de lecture

**Problème mesuré** : même avec le cache, les lectures analytiques et les tableaux de bord saturent la primaire ; les écritures commencent à attendre.

**Plus petite brique** : un réplica PostgreSQL en streaming, routage lecture/écriture, surveillance du retard, repli sur la primaire (`§2.5`).

**Expérience** : charge de lecture forte ; mesurer le retard de réplication ; lire immédiatement après écriture ; tuer le réplica ; mesurer le basculement.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Débit lecture | primaire seule | +100 % | Le réplica absorbe les lectures |
| CPU primaire | référence | −40 % | La primaire reste pour les écritures |
| Retard réplication | 0 | < 100 ms en régime stable | Le métier accepte ce retard |
| Lectures périmées | 0 | < 1 % | Mesuré, pas supposé |
| Reprise après perte réplica | manuelle | < 30 s | Le trafic continue sur la primaire |

**Variante à mesurer** : envoyer la même lecture à deux réplicas après un délai (hedged request, `§A.10`) et comparer p99 et charge totale.

**Pannes à simuler** : retard de réplication, réplica arrêté, réseau lent, lecture après écriture, basculement de primaire (plus tard).

**Livrables** : configuration de réplication, routeur de lecture, dashboard de retard, ADR « cohérence de lecture ».

**Sortie** : le système tient plus de lectures sans dégrader les écritures, et le taux de lectures périmées est connu.

### 3.6 Étape 4 — Stockage objet et CDN

**Problème mesuré** : les pièces jointes sur disque local ne sont pas partagées entre instances, le disque se remplit, et les téléchargements consomment la bande passante de l’application.

**Plus petite brique** : stockage objet compatible S3 (SeaweedFS ou MinIO), URL présignées, métadonnées en base, cache local ou CDN devant les fichiers publics (`§3.6`, `§A.8`).

**Expérience** : upload/download de fichiers de 10 Mo, 100 téléchargements simultanés ; mesurer p95, bande passante origine, taux de succès du cache ; purger un objet.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| p95 download LAN | référence disque local | < 200 ms | Le stockage objet n’ajoute pas de latence excessive |
| Bande passante origine | 100 % | −80 % avec cache | Le cache/CDN absorbe les répétitions |
| Taux de succès cache | 0 % | > 90 % | Les fichiers publics sont bien cacheables |
| Fichiers perdus | 0 | 0 | Aucune perte au redémarrage |
| URL expirée | — | refus propre | La sécurité des accès fonctionne |

**Pannes à simuler** : stockage objet indisponible, URL présignée expirée, cache purgé, disque local plein, objet supprimé alors qu’une référence existe.

**Livrables** : adaptateur de stockage, politique de cycle de vie, ADR stockage objet, modèle de menace des URL présignées.

**Sortie** : aucune instance ne dépend plus de son disque local pour servir un fichier.

### 3.7 Étape 5 — Files, outbox et DLQ

**Problème mesuré** : l’envoi d’emails, les exports et les notifications bloquent la requête HTTP ; un pic remplit la mémoire ou fait échouer l’utilisateur.

**Plus petite brique** : file SQS émulée par LocalStack ou NATS, outbox transactionnelle, consommateur idempotent, DLQ, backpressure (`§4.1`, `§4.4`, `§4.6`, `§4.8`, `§4.9`).

**Expérience** : rafale de 10 000 jobs ; mesurer la latence HTTP, la profondeur de file, l’âge du plus vieux message, le débit de consommation ; tuer le worker ; envoyer un message invalide.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| p95 requête HTTP | augmente avec la tâche lente | < 200 ms stable | La requête n’attend plus le travail long |
| Vidage de file | — | < 60 s pour 10 000 jobs | Le consommateur suit |
| Messages perdus | — | 0 | L’outbox couvre la coupure |
| Effets en double | — | 0 | Le consommateur est idempotent |
| DLQ | absente | alerte + rejeu | Un message empoisonné ne bloque pas la file |

**Variante à mesurer** : isoler les workers email et export dans des pools séparés (bulkhead, `§6.4`) et vérifier qu’un export lent ne bloque pas les emails.

**Pannes à simuler** : broker indisponible, worker tué avant publication, message dupliqué, message empoisonné, consommateur lent, file qui grossit sans limite.

**Livrables** : outbox, worker, DLQ, alerte, runbook de rejeu, ADR « asynchrone plutôt que synchrone ».

**Sortie** : on peut perdre le worker sans perdre un événement, et un message invalide ne bloque pas les autres.

### 3.8 Étape 6 — Partitionnement puis sharding

**Problème mesuré** : la table d’activité et les tâches deviennent trop grosses ; la primaire sature en écriture ; un gros tenant concentre la charge.

**Plus petite brique** : d’abord le partitionnement (par date ou par tenant) dans une seule base (`§2.6`) ; seulement si la mesure l’exige, deux shards PostgreSQL avec routeur et hachage cohérent (`§2.7`, `§2.8`).

**Expérience** : deux tenants, dont un qui génère 80 % de la charge ; mesurer CPU par shard, requêtes inter-shards, temps de rééquilibrage ; déplacer un tenant ; tuer le routeur.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| CPU du shard le plus chaud | > 90 % | < 70 % | Le shard chaud n’est plus le plafond |
| Déséquilibre | > 2× | < 1,5× | Le placement est réellement équilibré |
| Requêtes inter-shards | — | < 5 % | La clé de shard est bonne |
| Rééquilibrage | — | < 10 min, 0 perte | Le déplacement est sûr |
| Routeur indisponible | — | dégradation contrôlée | Le routeur n’est pas un point unique silencieux |

**Pannes à simuler** : shard chaud, routeur arrêté, transaction inter-shards, rééquilibrage interrompu, clé de shard mal choisie.

**Livrables** : carte de shards, routeur, procédure de migration, ADR « clé de shard », runbook de rééquilibrage.

**Sortie** : le sharding est justifié par une mesure, pas par la mode ; on sait quel tenant irait où et comment le déplacer.

### 3.9 Étape 7 — Microservices

**Problème mesuré** : la recherche et les notifications ont des profils de charge et de déploiement différents ; un changement de recherche ralentit tout le build et le déploiement du monolithe.

**Plus petite brique** : extraire **search** et **notifications** par le pattern strangler (`§A.3`), avec contrats gRPC ou HTTP, événements, API composition, saga pour les opérations multi-services (`§8.4`, `§8.7`, `§4.5`, `§7.3`, `§A.2`).

**Expérience** : mesurer le temps de build et de déploiement avant/après ; le p95 de bout en bout ; le taux d’échec partiel quand un service tombe ; le nombre d’appels réseau par parcours.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Temps de déploiement | référence monolithe | −50 % | L’extraction a un bénéfice mesuré |
| p95 recherche | référence | < 100 ms | Le service extrait tient sa promesse |
| Échec partiel | panne totale | dégradation | Une panne de recherche ne bloque pas les tâches |
| Saga bloquée | — | 0 | Toute saga a une compensation ou une alerte |
| Traces | monolithiques | bout en bout | On sait où le temps est passé |

**Pannes à simuler** : service de recherche indisponible, latence réseau, version de contrat incompatible, événement dupliqué, compensation de saga, service qui répond lentement.

**Livrables** : contrats, services extraits, saga, traces distribuées, ADR « pourquoi extraire maintenant », plan de retour au monolithe si nécessaire.

**Sortie** : chaque service extrait a une raison mesurée et un propriétaire clair. Un microservice sans frontière de domaine est refusé.

### 3.10 Étape 8 — Kubernetes

**Problème mesuré** : plusieurs services, plusieurs instances, des déploiements fréquents et des pannes de pod ne sont plus gérables à la main.

**Plus petite brique** : `k3d` ou `k3s`, Deployments, Services, Ingress, HPA, probes, PodDisruptionBudget, limites de ressources, GitOps avec Argo CD, déploiement bleu/vert et canari, feature flag pour basculer la recherche sans redéployer, sidecar Envoy pour le maillage (`§13.1` à `§13.6`, `§8.5`, `§A.4`, `§A.11`).

**Expérience** : montée en charge ; mesurer le temps de démarrage d’un pod, la réaction du HPA, le temps de déploiement, les erreurs pendant un drainage de nœud ; tuer un pod ; provoquer un OOM.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Démarrage pod | — | < 30 s | Le déploiement reste rapide |
| Réaction HPA | manuelle | < 60 s | L’autoscaling absorbe le pic |
| Erreurs au déploiement | selon procédure | 0 | Le drainage et les probes fonctionnent |
| Retour arrière | manuel | < 2 min | Le retour est testé |
| Nœud drainé | indisponible | 0 requête perdue | Le PDB et le drain protègent |

**Pannes à simuler** : pod tué, nœud drainé, sonde mal réglée, OOM kill, image non disponible, dérive de configuration, certificat expiré.

**Livrables** : manifestes ou chart, GitOps, HPA, PDB, dashboards, runbook, ADR « Kubernetes est-il justifié ? ».

**Sortie** : on peut déployer, faire un canari, revenir arrière et perdre un nœud sans incident majeur.

### 3.11 Étape 9 — Multi-région simulée

**Problème mesuré** : les utilisateurs éloignés subissent la latence d’une seule région ; une panne de région rend le service indisponible.

**Plus petite brique** : deux « régions » simulées sur la machine de labo (deux clusters ou deux namespaces isolés), réplication asynchrone, routeur global, latence injectée par Toxiproxy, politique de conflit et basculement (`§6.8`, `§6.7`, `§5.1`, `§5.4`).

**Expérience** : 80 ms de RTT entre régions ; mesurer lecture locale, écriture inter-région, retard de réplication, perte de région, partition réseau, conflit d’écriture.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| p95 lecture locale | référence | < 100 ms | La région rapproche la lecture |
| p95 écriture inter-région | référence | < 300 ms | Le compromis est acceptable |
| Retard de réplication | — | < 5 s | Le RPO est connu |
| Reprise de région | — | < 5 min | Le RTO est testé |
| Conflit d’écriture | — | politique claire | Aucun conflit silencieux |

**Pannes à simuler** : perte d’une région, partition réseau, retard de réplication, DNS qui ne bascule pas, conflit de dernière écriture, retour de la région après partition.

**Livrables** : topologie, politique de cohérence, runbook de basculement, rapport de game day, ADR « multi-région : pourquoi maintenant ? ».

**Sortie** : on connaît le RTO, le RPO et le comportement en cas de partition. On sait aussi dire pourquoi on ne ferait **pas** de multi-région actif-actif.

### 3.12 Étape 10 — Stabilisation

**Problème mesuré** : la complexité a augmenté ; il faut prouver que le système reste exploitable, pas seulement rapide.

**Plus petite brique** : SLO et budget d’erreur, tableaux de bord, alertes actionnables, game day de chaos, modèle de coût, documentation de reprise (`§12.4`, `§12.5`, `§6.9`, `§13.3`).

**Expérience** : injecter une panne de dépendance, une perte de nœud et un pic de charge ; mesurer la détection, le MTTR, le budget d’erreur consommé et le coût par 1 000 requêtes.

| Métrique | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Détection | à la plainte utilisateur | < 1 min | L’alerte précède l’utilisateur |
| MTTR | inconnu | < 10 min | L’équipe sait quoi faire |
| SLO | absent | 99,9 % sur 30 jours | Le SLO est mesuré, pas espéré |
| Coût par 1 000 requêtes | inconnu | connu et suivi | La complexité est justifiée |
| Alertes | bruyantes | actionnables | Chaque alerte a un propriétaire |

**Pannes à simuler** : game day complet avec plusieurs pannes simultanées, mais un blast radius limité.

**Livrables** : SLO, dashboards, runbooks, rapport d’incident, modèle de coût, README final.

**Sortie** : le fil rouge est terminé. Il peut servir de modèle, pas seulement de code.

### 3.13 Architecture finale du fil rouge

```mermaid
flowchart TB
    subgraph RegionA["Région A (simulée)"]
        CDN["CDN / cache périphérique"]
        GW["Traefik / API gateway"]
        APP["Instances NestJS<br/>sans état"]
        REDIS[("Redis")]
        PG[("PostgreSQL primaire")]
        REP[("Réplica lecture")]
        OBJ[("Stockage objet S3")]
        Q["File / broker"]
        W["Workers"]
        SRCH["Service recherche"]
        NOTIF["Service notifications"]
        OBS["Prometheus / OTel / Jaeger"]
    end

    subgraph RegionB["Région B (simulée)"]
        GW2["Traefik / API gateway"]
        APP2["Instances NestJS"]
        PG2[("PostgreSQL réplica")]
        OBJ2[("Stockage objet répliqué")]
    end

    U["Utilisateurs"] --> CDN
    CDN --> GW
    GW --> APP
    APP --> REDIS
    APP --> PG
    PG --> REP
    APP --> OBJ
    APP --> Q
    Q --> W
    APP --> SRCH
    Q --> NOTIF
    APP --> OBS
    PG -.->|réplication| PG2
    OBJ -.->|réplication| OBJ2
    GW -.->|bascule| GW2
    GW2 --> APP2
```

### 3.14 ADR attendues pour le fil rouge

Chaque ADR suit le même format : contexte, problème mesuré, options, décision, conséquences, condition de retrait.

1. `0001-monolithe-modulaire.md`
2. `0002-postgresql-plutot-que-nosql.md`
3. `0003-orm-et-sql.md`
4. `0004-sessions-externalisees.md`
5. `0005-cache-aside-et-ttl.md`
6. `0006-replicas-et-coherence-de-lecture.md`
7. `0007-stockage-objet-et-url-presignees.md`
8. `0008-outbox-plutot-que-double-ecriture.md`
9. `0009-cle-de-shard.md`
10. `0010-extraction-search-notifications.md`
11. `0011-kubernetes-et-gitops.md`
12. `0012-multi-region-simulee.md`
13. `0013-slo-et-budget-derreur.md`

### 3.15 Definition of Done du fil rouge

- [ ] Chaque étape a une fiche de mesure datée avec machine, charge, version du code.
- [ ] Chaque brique a une ADR avec problème mesuré, coût, condition de retrait.
- [ ] Les pannes principales sont simulées et documentées.
- [ ] Un test de charge reproductible existe pour l’état final.
- [ ] Les dashboards et alertes sont versionnés.
- [ ] Le README permet à un autre développeur de lancer le projet.
- [ ] La procédure de retour arrière est testée.
- [ ] Le coût et la complexité sont assumés, pas cachés.

---

## 4. Niveau 2 — Les capstones

### 4.1 Contrat commun à tous les capstones

Chaque dépôt `atlas-*` doit contenir :

| Livrable | Contenu attendu |
|---|---|
| **README** | Problème, utilisateurs, architecture, démarrage rapide, résultats de mesure, limites |
| **C4** | Contexte, conteneurs, composants ; Mermaid `C4Context`/`C4Container` ou flowchart si le rendu C4 n’est pas disponible |
| **ADR** | Au moins 5 décisions structurantes, avec problème mesuré et alternative rejetée |
| **OpenAPI** | Contrat 3.1, erreurs RFC 9457, pagination, idempotence |
| **Tests** | Domaine, intégration, e2e, contrat ; tests de panne |
| **Scripts de charge** | `k6` versionné, profils et paliers |
| **Tableau de résultats** | Avant/après, p50/p95/p99, débit, erreurs, saturation |
| **Pannes** | Scénarios Toxiproxy, WireMock, LocalStack ou Chaos Mesh |
| **Runbook** | Démarrage, arrêt, incident, retour arrière |
| **Sécurité** | Modèle de menace, secrets, isolation, dépendances |
| **`docs/patterns.md`** | Correspondance entre le code et les fiches de `CATALOGUE.md` |
| **`mesures/`** | Une fiche par campagne, jamais un chiffre sans contexte |

**Licence** : MIT par défaut, sauf dépendance ou composant qui impose une autre licence. La licence est indiquée dans chaque dépôt, pas seulement dans le programme.

**Règle** : un capstone n’est pas terminé quand « ça marche ». Il est terminé quand on peut **prouver** ce qui a été mesuré, ce qui a échoué et ce qui reste fragile.

### 4.2 Tableau des capstones

| Code | Dépôt | Cas de référence | Durée plein temps | Patterns dominants |
|---|---|---|---:|---|
| CAP-C | `atlas-commerce` | E-commerce type Amazon / Shopify | 6 semaines | Index, cache, stock, outbox, saga, recherche |
| CAP-R | `atlas-ride` | VTC type Uber / Yango | 6 semaines | Géospatial, matching, sharding, WebSocket |
| CAP-S | `atlas-stream` | Streaming type Netflix / YouTube | 5 semaines | Encodage, HLS/DASH, CDN, stockage objet |
| CAP-V | `atlas-visio` | Visioconférence type Zoom | 5 semaines | WebRTC, SFU, TURN, signalisation |
| CAP-H | `atlas-chat` | Chat type Discord / WhatsApp | 6 semaines | WebSocket à grande échelle, partitions, coalescing |
| CAP-A | `atlas-assistant` | Assistant conversationnel temps réel | 5 semaines | Files GPU, batching, streaming, RAG |
| CAP-P | `atlas-pay` | Paiements | 5 semaines | Idempotence, grand livre, outbox, saga, webhooks |
| CAP-Q | `atlas-search` | Recherche | 4 semaines | Index inversé, CDC, pertinence, cache |
| CAP-T | `atlas-tickets` | Billetterie à forte demande | 4 semaines | Verrou, hold, file d’attente, fair queuing |
| CAP-D | `atlas-feed` | Réseau social et fil | 5 semaines | Fan-out, cache de fil, CQRS, CRDT |
| CAP-O | `atlas-platform` | Socle d’exploitation | 3 semaines | Kubernetes, GitOps, observabilité, chaos |
| CAP-M | `atlas-mega` | Synthèse à très grande échelle | 6–8 semaines | Composition, SLO, multi-région, coût |

**Parcours minimum** : C + R + H (ou C + P + T selon l’objectif). **Parcours complet** : tous les dépôts, dans l’ordre qui convient.

---

### 4.3 `atlas-commerce` — mini e-commerce

**Cas réel de référence** : e-commerce type Amazon / Shopify (`CAS-REELS.md` §1). Sources : `S-AMZ`, `S-SHOP`, `S-EBAY`, `S-ZALANDO`, `S-BOOKING`, `S-SDI1`, `S-MP`, `S-STRIPE-IDEM`.

**Objectifs** :

- catalogue, variantes, prix, disponibilité ;
- recherche et facettes ;
- panier et checkout ;
- stock avec réservation et expiration ;
- paiement simulé avec idempotence et webhooks ;
- commandes, emails et fulfillment asynchrones ;
- BFF web/mobile, avec une variante GraphQL comparée à REST ;
- connexion OAuth/OIDC au back-office via un fournisseur simulé ;
- langage ubiquitaire et frontières de domaine (catalogue, panier, commande, stock) ;
- back-office minimal.

**Architecture cible** :

```mermaid
flowchart LR
    W["Web / mobile"] --> CDN["CDN"]
    CDN --> GW["API gateway / BFF"]
    GW --> CAT["Catalogue"]
    GW --> SEARCH["Recherche"]
    GW --> CART["Panier"]
    GW --> CHECK["Checkout"]
    CHECK --> STOCK[("Stock")]
    CHECK --> PAY["Paiement / PSP simulé"]
    CHECK --> ORD[("Commandes")]
    CAT --> CACHE[("Cache")]
    CAT --> PG[("PostgreSQL")]
    ORD --> OUT["Outbox"]
    OUT --> Q["File"]
    Q --> EMAIL["Email / fulfillment"]
    SEARCH --> IDX[("Index de recherche")]
    PG -.->|CDC / outbox| IDX
```

**Patterns couverts** : `§1.1`–`§1.5`, `§2.1`–`§2.5`, `§2.6`, `§2.9`, `§2.12`, `§2.15`, `§2.16`, `§3.1`, `§3.3`–`§3.6`, `§4.1`, `§4.4`–`§4.8`, `§6.1`–`§6.5`, `§7.1`, `§7.2`, `§7.6`, `§7.7`, `§7.9`, `§7.10`, `§8.1`, `§8.3`, `§8.7`, `§11.1`, `§11.2`, `§11.3`, `§11.4`, `§12.1`–`§12.5`, `§13.3`–`§13.5`, `§A.2`, `§A.5`, `§A.6`, `§A.7`, `§A.10`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Catalogue 100 000 produits, lecture | p95 > 500 ms sans index | p95 < 80 ms avec index | L’index sert la requête réelle |
| Fiches produit répétées | base à 100 % | cache hit > 85 %, QPS base −70 % | Le cache réduit la charge |
| Checkout deux acheteurs, dernier article | risque de survente | 0 survente | La contrainte atomique gagne |
| Paiement rejoué 10 fois | risque de double débit | 0 double effet | L’idempotence est prouvée |
| PSP lent / timeout | requête bloquée | p95 < 2 s, erreur contrôlée, retry idempotent | Le checkout dégrade proprement |
| Email / fulfillment | dans la requête | p95 checkout stable, file vidée < 60 s | L’asynchrone protège le checkout |
| Recherche après écriture | index immédiat | retard < 5 s avec CDC/outbox | Le métier accepte ce retard |
| BFF GraphQL vs REST | 3 appels REST par écran | 1 requête GraphQL | Appels et taille mesurés, N+1 maîtrisé |
| OAuth/OIDC simulé | login maison | jeton validé, mauvaises audiences refusées | Chaque cas de refus est testé |
| Projection CQRS de suivi | lecture dans les tables d’écriture | projection dédiée | Retard < 1 s, lecture plus simple |
| Migration de schéma en ligne | downtime | 0 downtime | Double écriture + backfill mesurés |
| Pic Black Friday simulé | 100 req/s | p95 < 300 ms, erreurs < 0,1 % | La protection tient |

**Pannes à simuler** : base lente, index absent, cache froid, stampede, Redis down, PSP timeout, webhook dupliqué, file saturée, consommateur mort, stock négatif, migration de schéma en cours.

**Livrables spécifiques** : schéma de stock avec contrainte, table d’idempotence, faux PSP WireMock, scénario de checkout concurrent, rapport de survente, tableau de fret.

**Durée** : 6 semaines plein temps. **Sortie** : aucune survente, aucun double paiement, une recherche mesurée et un checkout qui dégrade proprement.

---

### 4.4 `atlas-ride` — VTC et géolocalisation temps réel

**Cas réel de référence** : VTC type Uber / Yango (`CAS-REELS.md` §2). Sources : `S-H3`, `S-H3-REPO`, `S-S2`, `S-POSTGIS`, `S-UBER`, `S-GRAB`, `S-SDI2`.

**Objectifs** :

- ingestion des positions GPS ;
- index géospatial et requêtes de proximité ;
- matching et attribution d’un trajet ;
- suivi temps réel du chauffeur et du passager ;
- ETA et prix dynamique simple ;
- historique et facturation ;
- gestion des villes et des shards ;
- un registre d’ownership des shards (etcd) avec élection de leader.

**Architecture cible** :

```mermaid
flowchart LR
    DRV["App chauffeur"] -->|positions| ING["Ingestion"]
    RID["App passager"] -->|demande| DISP["Dispatch"]
    ING --> K["Flux / file"]
    K --> GEO["Index géospatial H3 / PostGIS"]
    K --> AGG["Agrégats offre / demande"]
    DISP --> GEO
    DISP --> MATCH["Matching et scoring"]
    MATCH --> LOCK["Lease / verrou"]
    LOCK --> TRIP[("Trajets")]
    TRIP --> WS["WebSocket suivi"]
    TRIP --> PAY["Paiement"]
    GEO --> CACHE[("Cache chaud")]
    AGG --> PRICE["Prix dynamique"]
```

**Patterns couverts** : `§1.2`–`§1.4`, `§2.7`, `§2.8`, `§2.13`, `§2.14`, `§3.1`, `§3.3`, `§4.1`–`§4.3`, `§5.2`, `§5.3`, `§6.1`, `§6.2`, `§6.5`, `§6.7`, `§6.8`, `§7.3`, `§7.4`, `§8.1`, `§8.7`, `§9.1`–`§9.3`, `§12.1`–`§12.3`, `§A.1`, `§A.9`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Recherche « tous les points » | scan complet | PostGIS/GiST ou H3 | p95 < 50 ms sur 100 000 points |
| Candidats lus | tous | < 500 par requête | Le rayon est correct |
| Résultats manqués à la frontière | inconnu | < 1 % | Les cellules voisines suffisent |
| Ingestion 1 000 chauffeurs / 1 s | 1 écriture SQL par point | batch + flux | 5 000 positions/s, p95 < 100 ms |
| Deux passagers, même chauffeur | double attribution possible | 0 double attribution | Le lease/écriture conditionnelle gagne |
| Ville avec 80 % des chauffeurs | shard chaud | déséquilibre < 1,5× après déplacement | Le placement est mesuré |
| Suivi WebSocket | polling | latence < 200 ms | Le temps réel est perceptible |
| Panne d’un shard | perte de dispatch | bascule < 60 s | Le service continue |
| Élection de leader | — | etcd 3 nœuds | Reprise < 10 s, zéro double owner |

**Pannes à simuler** : latence GPS, positions en double, perte de paquets, shard chaud, verrou expiré, deux acceptations simultanées, index géospatial indisponible, WebSocket qui se reconnecte en masse.

**Livrables spécifiques** : jeu de 100 000 points, requêtes PostGIS et H3 comparées, simulateur de chauffeurs, test de double attribution, dashboard par ville.

**Durée** : 6 semaines. **Sortie** : aucun trajet attribué deux fois, une recherche de proximité mesurée et un shard chaud déplacé sans perte.

---

### 4.5 `atlas-stream` — streaming vidéo

**Cas réel de référence** : streaming type Netflix / YouTube (`CAS-REELS.md` §3). Sources : `S-NETFLIX-OC`, `S-NETFLIX`, `S-DASHIF`, `S-RFC8216`, `S-SPOTIFY`, `S-HPBN`.

**Objectifs** :

- ingérer une petite vidéo de test ;
- produire plusieurs qualités avec `ffmpeg` ;
- packager HLS (et variante DASH documentée) ;
- servir les segments via stockage objet et cache ;
- mesurer démarrage, rebuffering et changement de qualité ;
- catalogue et métadonnées ;
- télémétrie de lecture.

**Architecture cible** :

```mermaid
flowchart LR
    SRC["Vidéo source"] --> ENC["Encodage ffmpeg"]
    ENC --> LAD["Échelle de débits"]
    LAD --> PACK["Packaging HLS / DASH"]
    PACK --> OBJ[("Stockage objet")]
    OBJ --> ORIGIN["Origine"]
    ORIGIN --> CACHE["Cache / CDN local"]
    CACHE --> PLAYER["Lecteur"]
    META[("Catalogue")] --> PLAYER
    PLAYER --> TEL["Télémétrie"]
    TEL --> OBS["Métriques"]
```

**Patterns couverts** : `§2.11`, `§2.13`, `§3.1`, `§3.6`, `§4.1`, `§4.3`, `§6.6`, `§6.8`, `§8.6`, `§9.5`, `§12.1`–`§12.3`, `§13.1`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Encodage 3 qualités | une seule qualité | 360p / 720p / 1080p | Le temps et la taille sont connus |
| Démarrage | origine directe | cache local | < 2 s en LAN |
| Rebuffering sous 2 Mbps | débit fixe | variante adaptée | < 1 % du temps de lecture |
| Bande passante origine | 100 % | cache hit > 90 % | −80 % de bande passante origine |
| Purge d’un segment | — | propagation mesurée | Le retard est acceptable |
| Perte réseau | lecture continue | changement de qualité | Le lecteur ne bloque pas |

**Pannes à simuler** : segment manquant, cache froid, origine lente, bande passante limitée, playlist invalide, stockage objet indisponible, purge non propagée.

**Livrables spécifiques** : scripts `ffmpeg`, playlists, petit lecteur de test, rapport de bande passante, calcul du coût pour N lecteurs simultanés.

**Durée** : 5 semaines. **Sortie** : on sait calculer la bande passante nécessaire et prouver qu’un cache réduit la charge origine.

---

### 4.6 `atlas-visio` — visioconférence

**Cas réel de référence** : visioconférence type Zoom (`CAS-REELS.md` §4). Sources : `S-WEBRTC`, `S-RFC8825`, `S-RFC8826`, `S-RFC6455`, `S-LIVEKIT`, `S-JITSI`, `S-PION`, `S-MEDIASOUP`.

**Objectifs** :

- signalisation (créer, rejoindre, quitter) ;
- salle à 2, puis 4 participants ;
- média via SFU open source ;
- TURN quand le NAT l’exige ;
- chat et présence pendant la réunion ;
- mesure de latence, perte, gigue et bande passante ;
- enregistrement simple ou trace de qualité.

**Architecture cible** :

```mermaid
flowchart LR
    A["Client A"] <-->|média SRTP| SFU["SFU"]
    B["Client B"] <-->|média SRTP| SFU
    C["Client C"] <-->|média SRTP| SFU
    A -->|signalisation| SIG["Signalisation"]
    B -->|signalisation| SIG
    C -->|signalisation| SIG
    A -.->|NAT difficile| TURN["TURN"]
    B -.->|NAT difficile| TURN
    SFU --> OBS["Qualité et métriques"]
    SIG --> OBS
```

**Patterns couverts** : `§1.4`, `§1.5`, `§4.2`, `§6.1`, `§6.8`, `§7.4`, `§9.1`, `§9.2`, `§9.4`, `§11.1`, `§11.3`, `§12.2`, `§12.3`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| 2 participants P2P | — | latence < 100 ms LAN | Le P2P suffit pour deux |
| 4 participants SFU | P2P ne tient pas | latence < 150 ms | Le SFU est justifié |
| Perte de paquets 5 % | audio coupé | audio utilisable | La priorité audio fonctionne |
| Perte 20 % | vidéo inutilisable | vidéo dégradée, session maintenue | La dégradation est contrôlée |
| Bande passante par client | inconnue | mesurée | Le coût réseau est connu |
| TURN forcé | NAT bloqué | session établie | Le repli fonctionne |
| Coupure de zone | session perdue | nouvelles sessions routées | Le routage de zone fonctionne |

**Pannes à simuler** : perte de paquets, gigue, NAT restrictif, TURN indisponible, SFU surchargé, coupure de zone, reconnexion client.

**Livrables spécifiques** : configuration SFU, page de test, scénarios réseau, rapport de qualité, runbook TURN.

**Durée** : 5 semaines. **Sortie** : on sait choisir P2P, SFU ou MCU avec des mesures, pas par intuition.

---

### 4.7 `atlas-chat` — chat temps réel

**Cas réel de référence** : chat type Discord / WhatsApp (`CAS-REELS.md` §5). Sources : `S-DISCORD-B`, `S-DISCORD-T`, `S-SLACK`, `S-SIGNAL`, `S-MATRIX`, `S-RFC6455`.

**Objectifs** :

- messages directs et de groupe ;
- historique et recherche ;
- présence et « en train d’écrire » ;
- pièces jointes ;
- synchronisation après déconnexion ;
- fan-out vers les clients ;
- clé de partition et hot partitions ;
- stockage de messages dans une base NoSQL émulée (DynamoDB LocalStack, ou ScyllaDB si disponible).

**Architecture cible** :

```mermaid
flowchart LR
    C1["Client 1"] <-->|WebSocket| GW["Gateway temps réel"]
    C2["Client 2"] <-->|WebSocket| GW
    C3["Client 3"] <-->|WebSocket| GW
    GW --> MSG["Service messages"]
    MSG --> DS["Data service / coalescing"]
    DS --> DB[("Messages partitionnés")]
    DS --> CACHE[("Cache chaud")]
    MSG --> FAN["Fan-out / pub-sub"]
    FAN --> GW
    MSG --> IDX[("Index de recherche")]
    MSG --> OBJ[("Pièces jointes")]
    PRES["Présence"] --> GW
```

**Patterns couverts** : `§1.2`–`§1.4`, `§2.6`–`§2.8`, `§2.11`, `§3.1`, `§3.3`, `§3.5`, `§4.1`–`§4.3`, `§4.9`, `§5.1`, `§5.5`, `§6.5`, `§7.4`, `§7.7`, `§8.7`, `§9.1`, `§9.2`, `§11.4`, `§12.1`–`§12.3`, `§A.8`, `§A.9`, `§A.13`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| 1 million de messages, lecture récente | scan / mauvaise clé | p95 < 50 ms | La clé de partition est bonne |
| Lecture historique | p95 > 300 ms | p95 < 100 ms | Le bucket temporel est correct |
| 10 000 WebSocket | une instance | plusieurs gateways | Mémoire par connexion mesurée |
| Canal très actif | une partition chaude | coalescing | QPS base −80 % pour les mêmes clients |
| Canal de 10 000 membres | fan-out écriture | fan-out lecture ou hybride | Latence < 1 s, coût mesuré |
| Reconnexion de masse | tempête | backoff/jitter | Le registre ne sature pas |
| Présence | polling | bail TTL | Détection < 30 s |
| Stockage messages NoSQL | PostgreSQL | DynamoDB/Scylla émulé | p95 récent < 50 ms, coût mesuré |

**Pannes à simuler** : hot partition, gateway tuée, reconnexion en masse, message dupliqué, message dans le désordre, cache de présence faux, pièce jointe orpheline.

**Livrables spécifiques** : schéma de partition, test de charge WebSocket, simulateur de canal chaud, rapport de fan-out, politique de présence.

**Durée** : 6 semaines. **Sortie** : une hot partition ne bloque plus le cluster, et le coût du fan-out est chiffré.

---

### 4.8 `atlas-assistant` — assistant conversationnel temps réel

**Cas réel de référence** : assistant conversationnel temps réel (`CAS-REELS.md` §6). Sources : `S-VLLM`, `S-PAGED`, `S-ANYSCALE`, `S-HF`, `S-MLS`, `S-RAY`.

**Objectifs** :

- passerelle ML avec auth et quotas ;
- faux modèle pour mesurer sans GPU lourd ;
- file et ordonnanceur de requêtes ;
- streaming de tokens en SSE ;
- RAG sur un petit corpus ;
- cache sémantique avec seuil mesuré ;
- annulation et backpressure.

**Architecture cible** :

```mermaid
flowchart LR
    U["Utilisateur"] --> GW["Passerelle du modèle"]
    GW --> AUTH["Auth / quotas"]
    AUTH --> Q["File / ordonnanceur"]
    Q --> W1["Worker inférence 1"]
    Q --> W2["Worker inférence 2"]
    W1 --> TOK["Streaming tokens"]
    W2 --> TOK
    TOK --> GW
    GW --> RAG["RAG"]
    RAG --> VDB[("Index vectoriel")]
    RAG --> DOC[("Documents")]
    GW --> CACHE[("Cache sémantique")]
    GW --> OBS["TTFT, tokens/s, coût"]
```

**Patterns couverts** : `§4.1`, `§4.8`, `§4.9`, `§6.1`, `§6.2`, `§6.3`, `§6.4`, `§6.5`, `§6.6`, `§7.5`, `§7.9`, `§8.6`, `§10.1`–`§10.5`, `§12.1`–`§12.4`, `§A.12`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Faux modèle, 1 worker | FIFO simple | ordonnanceur | TTFT < 300 ms en faible charge |
| Longue requête + requêtes courtes | p99 court explose | priorité / limite | p99 court < 1 s |
| File saturée | mémoire illimitée | backpressure | 429 clair, file bornée |
| Streaming SSE | attente complète | tokens progressifs | Premier token < 300 ms |
| RAG | réponse sans contexte | rappel@k > 80 % sur jeu étiqueté | Le contexte est utile |
| Cache sémantique | 0 % hit | hit > 30 %, 0 réponse fausse critique | Le seuil est mesuré |
| Annulation | calcul continue | arrêt effectif | Les ressources sont libérées |

**Pannes à simuler** : worker lent, worker mort, file saturée, client qui se déconnecte, modèle qui renvoie une erreur au milieu du flux, cache sémantique faux, quota dépassé.

**Livrables spécifiques** : faux modèle à latence contrôlée, ordonnanceur, SSE, jeu de questions RAG, rapport TTFT/tokens/s, analyse de coût.

**Durée** : 5 semaines. **Sortie** : la file reste bornée, le premier token est mesuré et le cache sémantique est désactivé si son taux d’erreur est inacceptable.

---

### 4.9 `atlas-pay` — paiements et grand livre

**Cas réel de référence** : paiements (`CAS-REELS.md` §7). Sources : `S-STRIPE-IDEM`, `S-STRIPE-MIG`, `S-STRIPE-RL`, `S-PCI`, `S-MP`, `S-DDIA`.

**Objectifs** :

- autoriser, capturer, rembourser, annuler ;
- grand livre en double écriture ;
- clés d’idempotence et rejeu ;
- webhooks de PSP signés et dédupliqués ;
- outbox et réconciliation ;
- migration de schéma en ligne ;
- audit et quotas marchands ;
- grand livre event-sourced (journal immuable + snapshots) ;
- saga de paiement multi-étapes avec compensation ;
- adaptateur/ambassador PSP (timeouts, retries, signature).

**Architecture cible** :

```mermaid
flowchart LR
    M["Marchand"] --> API["API paiement"]
    API --> IDEM[("Clés d'idempotence")]
    API --> PAY["Service paiement"]
    PAY --> LEDGER[("Grand livre")]
    PAY --> PSP["PSP simulé"]
    PAY --> FRAUD["Anti-fraude simple"]
    PAY --> VAULT["Tokenisation"]
    PSP -->|webhook signé| WH["Webhooks"]
    WH --> LEDGER
    PAY --> OUT["Outbox"]
    OUT --> Q["Broker"]
    Q --> RECON["Réconciliation"]
    Q --> NOTIF["Notifications"]
```

**Patterns couverts** : `§2.10`, `§2.15`, `§4.1`, `§4.4`–`§4.8`, `§5.1`, `§5.3`, `§5.4`, `§6.1`–`§6.3`, `§6.5`, `§6.7`, `§7.1`, `§7.3`, `§7.6`, `§8.2`, `§8.3`, `§8.7`, `§11.1`, `§11.3`, `§11.4`, `§12.1`–`§12.5`, `§A.5`, `§A.11`, `§A.12`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Même requête 10 fois | double débit possible | 0 double effet | La clé d’idempotence gagne |
| Coupure après écriture, avant réponse | état inconnu | rejeu renvoie le résultat initial | Le client peut réessayer |
| Webhook dupliqué | double crédit | 0 double crédit | Déduplication par identifiant |
| Worker outbox tué | événement perdu | 0 perte après reprise | L’outbox couvre la coupure |
| PSP lent | checkout bloqué | timeout + retry idempotent | Le système reste utilisable |
| Migration en ligne | downtime | 0 downtime | Double écriture + backfill |
| Grand livre incohérent | non détecté | réconciliation alerte | Le solde est vérifiable |
| Grand livre event-sourced | état courant seul | journal + snapshot | Reconstruction < 5 s |
| Saga paiement | échec étape | compensation | Aucune saga bloquée |

**Pannes à simuler** : PSP timeout, webhook dupliqué, webhook hors ordre, worker mort, base lente, migration interrompue, double soumission, clé d’idempotence réutilisée avec d’autres paramètres.

**Livrables spécifiques** : schéma du grand livre, table d’idempotence, faux PSP WireMock, scénario de migration, rapport de réconciliation, modèle de menace PCI simplifié.

**Durée** : 5 semaines. **Sortie** : zéro double débit, zéro perte de mouvement, migration sans downtime et webhooks idempotents.

---

### 4.10 `atlas-search` — recherche

**Cas réel de référence** : recherche (`CAS-REELS.md` §8). Sources : `S-LUCENE`, `S-ELASTIC`, `S-ES`, `S-OS`, `S-MEILI`, `S-TYPESENSE`, `S-SDI1`, `S-SHOP`.

**Objectifs** :

- recherche plein texte avec tolérance aux fautes ;
- synonymes, accents, langues ;
- facettes, filtres, tri ;
- autocomplétion ;
- indexation asynchrone ;
- évaluation de pertinence sur un jeu étiqueté ;
- isolation multi-tenant ;
- recherche fédérée (scatter/gather) sur deux index, avec fusion des scores.

**Architecture cible** :

```mermaid
flowchart LR
    U["Client"] --> QS["Service de recherche"]
    QS --> CACHE[("Cache de requêtes")]
    QS --> ENGINE["Moteur de recherche"]
    ENGINE --> INV[("Index inversé")]
    ENGINE --> VEC[("Index vectoriel (option)")]
    DB[("Base source")] --> CDC["CDC / outbox"]
    CDC --> IDX["Indexeur"]
    IDX --> ENGINE
    RANK["Ranking"] --> QS
    LOG["Clics et requêtes"] --> RANK
    QS --> SUG["Autocomplétion"]
```

**Patterns couverts** : `§2.1`, `§2.2`, `§2.3`, `§2.5`, `§2.12`, `§2.16`, `§3.1`, `§3.4`, `§3.5`, `§4.1`, `§7.3`, `§7.7`, `§8.4`, `§10.4`, `§11.4`, `§12.2`, `§A.7`, `§A.9`, `§A.10`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| `LIKE '%mot%'` sur 100 000 documents | p95 > 1 s | p95 < 50 ms avec index inversé | Le moteur séparé est justifié |
| Fraîcheur de l’index | recherche immédiate | retard < 2 s | Le métier accepte ce retard |
| Requête très fréquente | base sollicitée | cache hit > 70 % | Le cache réduit la charge |
| Jeu de 50 requêtes étiquetées | non mesuré | rappel@10 > 80 % | La pertinence est évaluée |
| Deux tenants | fuite possible | 0 fuite | Le filtre tenant est prouvé |
| Autocomplétion | lente | p95 < 100 ms | Le debounce et le cache suffisent |
| Panne du moteur | recherche indisponible | dégradation ou message clair | Le reste du site fonctionne |
| Recherche fédérée | un index | deux index + fusion | p95 < 150 ms, rappel mesuré |

**Pannes à simuler** : indexeur arrêté, index périmé, moteur indisponible, requête très chaude, document supprimé, fuite multi-tenant, migration de moteur.

**Livrables spécifiques** : jeu de documents, jeu de requêtes étiqueté, rapport rappel/précision, dashboard de retard d’indexation, test d’isolation tenant.

**Durée** : 4 semaines. **Sortie** : on ne confond plus vitesse et pertinence ; le moteur est ajouté seulement si l’index de la base ne suffit plus.

---

### 4.11 `atlas-tickets` — billetterie à forte demande

**Cas réel de référence** : billetterie (`CAS-REELS.md` §9). Sources : `S-QUEUEIT`, `S-SEATGEEK`, `S-BOOKING`, `S-STRIPE-RL`, `S-SDI2`.

**Objectifs** :

- catalogue d’événements et plan de salle ;
- inventaire des places ;
- réservation temporaire avec expiration ;
- paiement et émission du billet ;
- salle d’attente virtuelle ;
- anti-bot simple ;
- audit des ventes.

**Architecture cible** :

```mermaid
flowchart LR
    U["Acheteur"] --> EDGE["Edge / WAF simple"]
    EDGE --> WR["Salle d'attente virtuelle"]
    WR -->|jeton d'admission| TIX["Service billetterie"]
    TIX --> INV[("Stock et places")]
    TIX --> LOCK["Verrou / hold"]
    LOCK --> INV
    TIX --> PAY["Paiement"]
    PAY --> ORD[("Commandes")]
    TIX --> BOT["Anti-bot simple"]
    WR --> Q[("File FIFO / loterie")]
    ADMIN["Équipe événement"] --> WR
    ORD --> AUDIT[("Audit")]
```

**Patterns couverts** : `§1.5`, `§2.6`, `§3.1`, `§4.1`, `§4.5`, `§4.6`, `§4.9`, `§5.3`, `§5.4`, `§6.5`, `§6.6`, `§6.9`, `§7.1`, `§7.4`, `§7.5`, `§7.6`, `§7.9`, `§8.3`, `§11.1`, `§11.4`, `§12.1`–`§12.5`, `§A.12`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| 1 000 réservations simultanées | double vente possible | 0 double vente | La contrainte/verrou gagne |
| Hold expiré | stock bloqué | libération automatique | Le stock revient |
| Pic d’ouverture | système aval saturé | admission 100 req/s | La salle d’attente protège |
| Paiement lent | place bloquée | hold prolongé ou libéré | Le compromis est mesuré |
| Bot simple | stock épuisé | limite et vérification | Les bots ne prennent pas tout |
| Panne paiement | places perdues | mode dégradé clair | L’expérience reste explicable |
| File | arrivée massive | jeton d’admission | Attente perçue comme équitable |

**Pannes à simuler** : double clic, deux acheteurs même place, hold expiré, paiement indisponible, file contournée, bot, pic de 10×, redémarrage pendant la vente.

**Livrables spécifiques** : schéma des places, test de double vente, simulateur de pic, salle d’attente, rapport d’équité, audit des ventes.

**Durée** : 4 semaines. **Sortie** : aucune place vendue deux fois, et le système aval n’est jamais exposé au pic complet.

---

### 4.12 `atlas-feed` — réseau social et fil d’actualité

**Cas réel de référence** : réseau social et fil (`CAS-REELS.md` §10). Sources : `S-SDI1`, `S-DDIA`, `S-DISCORD-T`, `S-SLACK` ; les chiffres publics et les références détaillées du cas sont dans `CAS-REELS.md` §10.

**Objectifs** :

- profils et graphe social ;
- publications, médias, likes, commentaires ;
- fil personnalisé ;
- fan-out écriture et lecture ;
- cache de fil et invalidation ;
- compteurs distribués et CRDT simple ;
- confidentialité par audience ;
- réplicas de lecture pour le graphe et les posts ;
- CQRS entre écriture des posts et projections de fil.

**Architecture cible** :

```mermaid
flowchart LR
    U["Utilisateur"] --> API["API fil"]
    API --> AGG["Agrégateur de fil"]
    AGG --> GRAPH[("Graphe social")]
    AGG --> POST[("Posts")]
    AGG --> CAND["Candidats"]
    CAND --> PRED["Score simple"]
    PRED --> RANK["Classement"]
    RANK --> CACHE[("Cache de fil")]
    CACHE --> API
    POST --> MEDIA[("Stockage média")]
    POST --> SEARCH[("Index de recherche")]
    API --> NOTIF["Notifications"]
```

**Patterns couverts** : `§2.5`, `§2.7`, `§2.11`, `§2.12`, `§3.1`, `§3.4`, `§3.6`, `§4.2`, `§4.3`, `§5.1`, `§5.5`, `§7.2`, `§7.4`, `§7.7`, `§8.4`, `§8.7`, `§9.1`, `§9.2`, `§11.4`, `§12.2`, `§A.2`, `§A.7`, `§A.9`, `§A.13`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Fil d’un utilisateur qui suit 1 000 personnes | fan-out lecture lourd | p95 < 100 ms | Le modèle de fan-out est choisi |
| Compte à forte audience | fan-out écriture explose | fan-out hybride | Le coût par abonné est borné |
| Cache de fil | base sollicitée | hit > 80 % | Le cache est rentable |
| Nouveau post | invalidation | retard < 1 s | Le fil reste frais |
| Likes concurrents | compteur faux | convergence CRDT | Aucun compteur négatif |
| Confidentialité | fuite possible | 0 accès non autorisé | Le test le prouve |
| Médias | base surchargée | CDN | La base ne transporte plus les médias |
| Lecture du fil sur réplica | primaire | réplica | CPU primaire −40 %, retard < 1 s |
| Projection CQRS du fil | lecture dans les tables d’écriture | projection dédiée | Retard < 1 s, lecture plus simple |

**Pannes à simuler** : compte célèbre, cache froid, invalidation perdue, post supprimé encore en cache, compteur divergent, partition réseau, fuite de confidentialité.

**Livrables spécifiques** : schéma du graphe, simulateur de fan-out, cache de fil, test CRDT, test de confidentialité, rapport de coût par lecture.

**Durée** : 5 semaines. **Sortie** : le fil est rapide pour un compte normal et ne s’effondre pas pour un compte célèbre.

---

### 4.13 `atlas-platform` — socle d’exploitation

**Cas réel de référence** : pratiques SRE et plateforme ; `CAS-REELS.md` §13 donne le plan de mesure sur la machine de labo. Sources : `S-K8S`, `S-K3S`, `S-ARGOCD`, `S-CHAOS-MESH`, `S-LITMUS`, `S-PROM`, `S-OTEL`, `S-SRE`, `S-SREW`, `S-CE`.

**Objectifs** :

- cluster `k3d` ou `k3s` reproductible ;
- GitOps avec Argo CD ;
- observabilité centralisée ;
- politiques de ressources et quotas ;
- déploiement bleu/vert et canari ;
- feature flags ;
- chaos engineering contrôlé ;
- secrets et isolation réseau ;
- une fonction serverless émulée (Lambda LocalStack ou Knative) pour un job simple, avec cold start mesuré ;
- etcd pour l’élection de leader et l’état de configuration ;
- deux régions de cluster simulées et une bascule testée.

**Architecture cible** :

```mermaid
flowchart LR
    GIT["Git"] --> ARGO["Argo CD"]
    ARGO --> K8S["k3s / k3d"]
    K8S --> APPS["Applications atlas-*"]
    APPS --> OTEL["OpenTelemetry Collector"]
    OTEL --> PROM["Prometheus"]
    OTEL --> JAEGER["Jaeger / Tempo"]
    PROM --> GRAF["Grafana"]
    CHAOS["Chaos Mesh / Litmus"] --> K8S
    K8S --> SECRETS["Secrets"]
    K8S --> NET["NetworkPolicy"]
```

**Patterns couverts** : `§1.5`, `§6.7`–`§6.9`, `§8.5`, `§8.6`, `§11.3`, `§12.1`–`§12.5`, `§13.1`–`§13.6`, `§A.1`, `§A.4`, `§A.11`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Déploiement GitOps | manuel | < 5 min | La dérive est corrigée |
| Canari 1 % → 100 % | bascule brutale | erreurs par version comparées | Le canari est observable |
| Pod tué | indisponibilité | 0 requête perdue | Les probes et le PDB fonctionnent |
| Nœud drainé | coupure | 0 perte | Le drain est testé |
| Chaos Mesh | panne non testée | détection < 1 min | L’alerte et le runbook existent |
| Certificat expiré | panne silencieuse | alerte avant expiration | La rotation est planifiée |
| Serverless cold start | service toujours allumé | Lambda émulée | Cold start mesuré, coût comparé |
| Élection de leader etcd | — | 3 nœuds | Reprise < 10 s, zéro double leader |
| Bascule de région | indisponibilité | deux régions simulées | RTO < 5 min, RPO connu |
| Coût du cluster | inconnu | mesuré | Les quotas sont justifiés |

**Pannes à simuler** : pod kill, node drain, OOM, mauvaise probe, image pull error, certificate expiry, network policy trop stricte, secret manquant, dérive GitOps.

**Livrables spécifiques** : dépôt d’infrastructure, manifests, dashboards, politiques, runbooks, rapport de game day.

**Durée** : 3 semaines. **Sortie** : la plateforme est reproductible, observable et testée par panne, pas seulement installée.

---

## 5. Niveau 3 — Synthèse à très grande échelle

### 5.1 `atlas-mega` — le projet de synthèse

**But** : assembler plusieurs capstones en un système cohérent, comme un marketplace temps réel : catalogue et recherche, paiement, chat support, billetterie d’événements, feed de vendeurs, notifications.

**Ce n’est pas** un nouveau monolithe géant. C’est une **composition par contrats** : chaque service garde son dépôt, son OpenAPI ou son proto, ses données et son runbook. `atlas-mega` fournit le routeur, l’identité, l’observabilité, les SLO, les scénarios de charge et les game days.

**Architecture cible** :

```mermaid
flowchart TB
    CDN["CDN / WAF"] --> GW["API gateway"]
    GW --> BFF["BFF web / mobile"]
    BFF --> CAT["atlas-commerce"]
    BFF --> SEARCH["atlas-search"]
    BFF --> PAY["atlas-pay"]
    BFF --> TICK["atlas-tickets"]
    BFF --> CHAT["atlas-chat"]
    BFF --> FEED["atlas-feed"]
    BFF --> ASSIST["atlas-assistant"]
    CAT --> Q["Broker / événements"]
    PAY --> Q
    TICK --> Q
    CHAT --> Q
    FEED --> Q
    Q --> NOTIF["Notifications"]
    Q --> OBS["Observabilité"]
    OBS --> SLO["SLO / alertes"]
    PLATFORM["atlas-platform"] --> GW
    PLATFORM --> BFF
    PLATFORM --> CAT
    PLATFORM --> SEARCH
    PLATFORM --> PAY
    PLATFORM --> TICK
    PLATFORM --> CHAT
    PLATFORM --> FEED
    PLATFORM --> ASSIST
```

**Patterns couverts** : tous ceux du parcours complet, avec une priorité sur `§5.1`, `§5.2`, `§5.4`, `§6.7`–`§6.9`, `§8.4`, `§8.5`, `§8.7`, `§12.4`, `§12.5`, `§13.2`–`§13.6`, `§A.1`–`§A.13`.

**Expériences de mesure** :

| Expérience | Avant (cible) | Après (cible) | Critère |
|---|---|---|---|
| Parcours achat complet | services séparés | p95 < 500 ms | La composition reste utilisable |
| Panne de `atlas-search` | achat bloqué | achat dégradé, recherche absente | L’isolation fonctionne |
| Panne de `atlas-pay` | commande perdue | commande en attente, rejeu | La saga compense |
| Pic de billetterie | services saturés | salle d’attente protège | Le blast radius est limité |
| Perte de région | indisponibilité | RTO < 5 min | Le basculement est testé |
| Game day | inconnu | MTTR < 15 min | L’équipe sait réagir |
| Coût | inconnu | coût par parcours | La complexité est justifiée |

**Pannes à simuler** : perte d’un service, perte d’une région, broker saturé, paiement lent, recherche périmée, chat indisponible, pic de billetterie, certificat expiré, dérive de configuration.

**Livrables** : README d’ensemble, C4 contexte et conteneurs, contrats inter-services, SLO global, dashboards, runbooks, rapport de game day, modèle de coût, analyse de sécurité.

**Durée** : 6–8 semaines. **Sortie** : le système composite tient un SLO, dégrade proprement et ne dépend d’aucun point unique non documenté.

---

## 6. Matrice pattern × projet

### 6.1 Comment lire la matrice

- **●** : pattern **principal**, implémenté, mesuré et documenté dans ce dépôt.
- **○** : pattern **secondaire**, pratiqué ou observé dans ce dépôt, sans être le sujet principal.
- **—** : non ciblé par ce dépôt.

Un pattern est considéré comme **couvert** dès qu’il a au moins un **●** dans le parcours complet. La matrice est un contrat de couverture, pas une obligation de tout coder dans chaque projet. Un **●** engage le dépôt à implémenter et mesurer le pattern ; les tableaux d’expériences des fiches projet donnent le minimum, pas une liste exhaustive.

| Code | Projet |
|---|---|
| **FIL** | `atlas-core` |
| **CAP-C** | `atlas-commerce` |
| **CAP-R** | `atlas-ride` |
| **CAP-S** | `atlas-stream` |
| **CAP-V** | `atlas-visio` |
| **CAP-H** | `atlas-chat` |
| **CAP-A** | `atlas-assistant` |
| **CAP-P** | `atlas-pay` |
| **CAP-Q** | `atlas-search` |
| **CAP-T** | `atlas-tickets` |
| **CAP-D** | `atlas-feed` |
| **CAP-O** | `atlas-platform` |
| **CAP-M** | `atlas-mega` |

Pour rester lisible, les tableaux de la matrice utilisent l'abréviation courte
`F`, `C`, `R`, etc. Ces lettres désignent les projets ci-dessus, jamais les
chapitres NestJS ni les fiches de conception.

**Répartition par famille** (nombre de fiches de `CATALOGUE.md` ; projets concernés, principal ou secondaire) :

| Famille | Fiches | Projets concernés |
|---|---:|---|
| 1. Passage à l’échelle | 5 | F, C, R, H, T, D, O, M |
| 2. Données | 16 | F, C, R, H, P, Q, T, D, M |
| 3. Cache | 6 | F, C, R, S, Q, D, M |
| 4. Messagerie et asynchrone | 9 | F, C, R, S, H, A, P, Q, T, D, M |
| 5. Cohérence | 5 | F, R, H, P, T, D, M |
| 6. Résilience | 9 | F, C, R, S, A, P, T, O, M |
| 7. API | 10 | F, C, R, V, H, A, P, Q, T, D, O, M |
| 8. Architecture | 7 | F, C, R, H, A, P, O, M |
| 9. Temps réel | 5 | R, S, V, H, D, M |
| 10. ML | 5 | A, M |
| 11. Sécurité | 4 | F, C, P, Q, T, D, O, M |
| 12. Observabilité | 5 | F, C, R, A, P, T, O, M |
| 13. Déploiement | 6 | F, C, O, M |
| Annexe A | 13 | F, C, R, V, H, A, P, Q, T, D, O, M |
| **Total** | **105** | **Matrice de 105 lignes, une par fiche de `CATALOGUE.md`** |

### 6.2 Famille 1 — Passage à l’échelle

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.1 Vertical | ● | ○ | — | — | — | — | — | — | — | — | — | — | ○ |
| 1.2 Horizontal | ● | ● | ● | ○ | — | ● | ○ | ○ | — | ● | ● | — | ● |
| 1.3 Load balancing | ● | ● | ○ | — | — | ○ | — | — | — | ○ | — | ○ | ● |
| 1.4 Stateless | ● | ● | ● | — | ○ | ○ | ○ | ● | — | ○ | — | — | ● |
| 1.5 Autoscaling | ● | — | — | — | — | — | ○ | — | — | ● | — | ● | ● |

### 6.3 Famille 2 — Données

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 2.1 Index | ● | ● | ○ | — | — | ○ | — | ○ | ● | ○ | ● | — | ○ |
| 2.2 Plans de requête | ● | ● | — | — | — | — | — | — | ○ | — | ○ | — | — |
| 2.3 Optimisation SQL | ● | ● | — | — | — | — | — | ○ | ● | — | ○ | — | — |
| 2.4 Pool de connexions | ● | ● | — | — | — | — | — | ○ | — | — | — | — | ○ |
| 2.5 Réplicas de lecture | ● | ● | — | — | — | — | — | — | ○ | — | ● | — | ● |
| 2.6 Partitionnement | ○ | ● | — | — | — | ● | — | — | — | ● | ○ | — | ● |
| 2.7 Sharding | ● | — | ● | — | — | ● | — | — | — | — | ○ | — | ● |
| 2.8 Hachage cohérent | ○ | — | ● | — | — | ● | — | — | — | — | — | — | ○ |
| 2.9 CQRS | ○ | ● | — | — | — | — | — | ○ | — | — | ● | — | ○ |
| 2.10 Event sourcing | ○ | — | — | — | — | — | — | ● | — | — | — | — | ○ |
| 2.11 Bases NoSQL | — | — | ○ | — | — | ● | — | — | — | — | ○ | — | ○ |
| 2.12 Recherche plein texte | — | ● | — | — | — | — | — | — | ● | — | ○ | — | ○ |
| 2.13 Séries temporelles | — | — | ○ | — | — | — | ○ | — | — | — | — | ● | ○ |
| 2.14 Géospatial | — | — | ● | — | — | — | — | — | — | — | — | — | ○ |
| 2.15 Migration de schéma en ligne | — | ● | — | — | — | — | — | ● | — | — | — | — | ○ |
| 2.16 CDC | — | ○ | — | — | — | — | — | — | ● | — | ○ | — | ○ |

### 6.4 Famille 3 — Cache

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 3.1 Cache-aside | ● | ● | ● | — | — | — | — | — | ● | — | ● | — | ● |
| 3.2 Write-through / write-behind | ● | ○ | — | — | — | — | — | ○ | — | — | ○ | — | — |
| 3.3 TTL | ● | ○ | ● | — | — | ○ | — | — | ○ | — | ○ | — | ○ |
| 3.4 Invalidation | ● | ● | — | — | — | — | — | — | ○ | — | ● | — | ○ |
| 3.5 Stampede | ● | ○ | — | — | — | — | — | — | ○ | — | ● | — | ○ |
| 3.6 CDN | ○ | ● | — | ● | — | — | — | — | — | — | ● | — | ● |

### 6.5 Famille 4 — Messagerie et asynchrone

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 4.1 Files de messages | ● | ● | — | ● | — | — | ● | ● | ○ | ● | ○ | — | ● |
| 4.2 Pub/sub | ● | — | ● | — | — | ● | — | — | — | — | ● | — | ● |
| 4.3 Streaming de logs | — | — | ● | — | — | ○ | — | — | — | — | ● | ○ | ● |
| 4.4 Outbox | ● | ● | — | — | — | — | — | ● | ○ | — | — | — | ● |
| 4.5 Saga | ○ | ● | — | — | — | — | — | ● | — | ● | — | — | ● |
| 4.6 Idempotence | ○ | ● | — | — | — | — | — | ● | — | ● | — | — | ● |
| 4.7 Exactly-once / effet unique | — | ○ | — | — | — | — | — | ● | — | — | — | — | ○ |
| 4.8 DLQ | ● | ● | — | — | — | — | ○ | ● | — | — | — | — | ● |
| 4.9 Backpressure | ● | ○ | — | — | — | ○ | ● | — | — | ● | — | — | ● |

### 6.6 Famille 5 — Cohérence

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 5.1 CAP / PACELC | ○ | — | ○ | — | — | ● | — | ● | — | — | ● | — | ● |
| 5.2 Consensus | ○ | — | ● | — | — | — | — | — | — | — | — | ● | ● |
| 5.3 Verrous distribués | ○ | — | ● | — | — | — | — | ○ | — | ● | — | — | ○ |
| 5.4 Transactions distribuées | — | ○ | — | — | — | — | — | ● | — | ○ | — | — | ○ |
| 5.5 CRDT | — | — | — | — | — | ○ | — | — | — | — | ● | — | ○ |

### 6.7 Famille 6 — Résilience

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 6.1 Timeouts | ● | ● | ● | — | — | — | ● | ● | — | — | — | — | ● |
| 6.2 Retries avec backoff | ● | ● | ● | — | — | — | ○ | ● | — | — | — | — | ● |
| 6.3 Circuit breaker | ● | ● | — | — | — | — | ○ | ● | — | — | — | — | ● |
| 6.4 Bulkhead | ● | ○ | — | — | — | — | ● | — | — | — | — | — | ● |
| 6.5 Rate limiting / load shedding | ● | ● | ○ | — | — | — | ● | ● | — | ● | — | — | ● |
| 6.6 Dégradation | ● | ● | — | ○ | — | — | ● | ○ | — | ● | — | — | ● |
| 6.7 Failover | ● | ○ | ● | — | — | — | — | ● | — | — | — | ● | ● |
| 6.8 Multi-région | ● | ○ | ○ | ● | — | — | — | ○ | — | — | — | ● | ● |
| 6.9 Chaos engineering | ○ | ○ | — | — | — | — | — | ○ | — | — | — | ● | ● |

### 6.8 Famille 7 — API

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 7.1 REST | ● | ● | — | — | — | — | — | ● | ● | ● | — | — | ○ |
| 7.2 GraphQL | ○ | ● | — | — | — | — | — | — | — | — | ○ | — | ○ |
| 7.3 gRPC | ● | — | ○ | — | — | — | — | ○ | ○ | — | — | — | ● |
| 7.4 WebSocket | ○ | — | ● | — | ● | ● | — | — | — | — | ● | — | ○ |
| 7.5 SSE | ○ | — | — | — | — | — | ● | — | — | ○ | — | — | ○ |
| 7.6 Webhooks | — | ● | — | — | — | — | — | ● | — | ○ | — | — | ○ |
| 7.7 Pagination | ● | ● | — | — | — | ○ | — | — | ○ | — | ● | — | ○ |
| 7.8 Versionnement | ● | ● | — | — | — | — | — | ○ | — | — | — | — | ○ |
| 7.9 API gateway | ● | ● | ○ | — | — | — | ○ | — | — | ○ | — | ○ | ● |
| 7.10 BFF | ○ | ● | — | — | — | — | — | — | — | — | ○ | — | ○ |

### 6.9 Famille 8 — Architecture

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 8.1 Monolithe modulaire | ● | ● | ○ | — | — | — | — | ○ | — | — | — | — | ○ |
| 8.2 Hexagonale | ● | ○ | — | — | — | — | — | ● | — | — | — | — | ○ |
| 8.3 DDD | ○ | ● | — | — | — | — | — | ● | — | ○ | — | — | ○ |
| 8.4 Microservices | ● | — | ○ | — | — | ○ | ○ | ○ | — | — | — | — | ● |
| 8.5 Service mesh | — | — | — | — | — | — | — | — | — | — | — | ● | ● |
| 8.6 Serverless | ○ | ○ | — | ○ | — | — | ○ | — | — | — | — | ● | — |
| 8.7 Event-driven | ● | ● | ● | — | — | ● | — | ● | — | — | ● | — | ● |

### 6.10 Famille 9 — Temps réel

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 9.1 WebSocket à grande échelle | — | — | — | — | ○ | ● | — | — | — | — | ● | — | ○ |
| 9.2 Présence | — | — | — | — | ○ | ● | — | — | — | — | ● | — | ○ |
| 9.3 Géolocalisation temps réel | — | — | ● | — | — | — | — | — | — | — | — | — | ○ |
| 9.4 WebRTC SFU / MCU | — | — | — | — | ● | — | — | — | — | — | — | — | ○ |
| 9.5 Streaming adaptatif HLS / DASH | — | — | — | ● | — | — | — | — | — | — | — | — | ○ |

### 6.11 Famille 10 — ML

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 10.1 Inférence | — | — | — | — | — | — | ● | — | — | — | — | — | ○ |
| 10.2 Streaming de tokens | — | — | — | — | — | — | ● | — | — | — | — | — | ○ |
| 10.3 Files GPU | — | — | — | — | — | — | ● | — | — | — | — | — | ○ |
| 10.4 RAG | — | — | — | — | — | — | ● | — | ○ | — | — | — | ○ |
| 10.5 Cache sémantique | — | — | — | — | — | — | ● | — | — | — | — | — | ○ |

### 6.12 Famille 11 — Sécurité

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11.1 Authentification / autorisation | ● | ● | — | — | — | — | — | ● | — | ○ | — | — | ● |
| 11.2 OAuth / OpenID Connect | ○ | ● | — | — | — | — | — | ○ | — | — | — | — | ○ |
| 11.3 Gestion des secrets | ● | ● | — | — | — | — | — | ● | — | — | — | ● | ● |
| 11.4 Multi-tenant | ● | ○ | — | — | — | — | — | — | ● | ● | ○ | — | ● |

### 6.13 Famille 12 — Observabilité

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 12.1 Logs | ● | ● | ● | — | — | — | — | ● | — | — | — | ● | ● |
| 12.2 Métriques | ● | ● | ● | — | — | — | ● | — | — | — | — | ● | ● |
| 12.3 Traces | ● | ● | ○ | — | — | — | ○ | — | — | — | — | ● | ● |
| 12.4 SLI / SLO | ● | ● | — | — | — | — | — | ● | — | ● | — | ● | ● |
| 12.5 Alertes | ● | ● | — | — | — | — | — | ● | — | — | — | ● | ● |

### 6.14 Famille 13 — Déploiement

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 13.1 Conteneurs | ● | ● | — | — | — | — | — | — | — | — | — | ● | ● |
| 13.2 Kubernetes | ● | — | — | — | — | — | — | — | — | — | — | ● | ● |
| 13.3 Blue/green | ● | ○ | — | — | — | — | — | — | — | — | — | ● | ● |
| 13.4 Canary | ● | ○ | — | — | — | — | — | — | — | — | — | ● | ● |
| 13.5 Feature flags | ● | ○ | — | — | — | — | — | ○ | — | — | — | ● | ● |
| 13.6 Infrastructure as Code | ○ | — | — | — | — | — | — | — | — | — | — | ● | ● |

### 6.15 Annexe A — Patterns transverses

| Pattern | F | C | R | S | V | H | A | P | Q | T | D | O | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A.1 Élection de leader | ○ | — | ● | — | — | — | — | — | — | — | — | ● | ○ |
| A.2 API composition | ○ | ● | — | — | — | — | — | — | — | — | ○ | — | ● |
| A.3 Strangler fig | ● | ○ | — | — | — | — | — | — | — | — | — | — | ○ |
| A.4 Sidecar | — | — | — | — | — | — | — | — | — | — | — | ● | ○ |
| A.5 Ambassador | — | ○ | — | — | — | — | — | ● | — | — | — | — | ○ |
| A.6 Adapter | ● | ○ | — | — | — | — | — | ○ | — | — | — | — | ○ |
| A.7 Scatter / gather | — | ○ | — | — | — | — | — | — | ● | — | ○ | — | ○ |
| A.8 Claim check | ● | ○ | — | — | — | ○ | — | — | — | — | — | — | ○ |
| A.9 Request coalescing | — | — | — | — | — | ● | — | — | ○ | — | ● | — | ○ |
| A.10 Hedged requests | ● | — | — | — | — | — | — | — | ○ | — | — | — | ○ |
| A.11 Health check / draining | ● | — | — | — | — | — | — | — | — | — | — | ● | ● |
| A.12 Quota et fairness | — | ○ | — | — | — | — | ● | ○ | — | ● | — | — | ● |
| A.13 Fan-out écriture / lecture | — | — | — | — | — | ○ | — | — | — | — | ● | — | ○ |

### 6.16 Preuves minimales pour les patterns faciles à « cocher »

| Pattern | Preuve minimale attendue | Où |
|---|---|---|
| Consensus | `etcd` à 3 nœuds, tuer le leader, mesurer l’élection et l’indisponibilité | R, O, M |
| CRDT | Deux clients hors ligne, modifier, reconnecter, vérifier la convergence et la taille des métadonnées | D, H |
| Service mesh | Sidecar Envoy, mTLS, rotation de certificat, latence ajoutée mesurée | O, M |
| Serverless | Lambda LocalStack, cold start mesuré, comparaison avec un service toujours allumé | F, C, S, A |
| Hedged requests | Toxiproxy ralentit un réplica, comparer p95/p99 et charge totale | F, Q |
| Exactly-once | Rejeu après coupure, compter les effets métier, pas les messages réseau | P |
| Multi-région | Deux régions simulées, 80 ms de RTT, perte de région, RTO/RPO mesurés | F, S, O, M |
| Feature flags | Activation à 1 %, erreurs par groupe, désactivation en quelques secondes | F, O, M |

**Règle de lecture** : si une ligne de la matrice n’a aucune marque, le programme est incomplet. Si une ligne n’a qu’un `○`, le pattern est observé mais pas encore maîtrisé : il faut le promouvoir en `●` dans un projet avant de considérer la couverture terminée.

---

## 7. Niveau 4 — Le futur site d'apprentissage

### 7.1 L'idée

Les dépôts `atlas-*` ne servent pas seulement à apprendre. Ils peuvent devenir la matière première d'un **site d'apprentissage** : `atlas-academy` (nom de travail). Le site ne réécrit pas les cours à la main. Il lit les dépôts, extrait leurs métadonnées et construit des parcours.

Chaque dépôt publie un manifeste `atlas.yaml` :

```yaml
repo: atlas-ride
title: VTC et géolocalisation temps réel
level: N2
duration_weeks: 6
patterns:
  - 2.14
  - 2.7
  - 2.8
  - 5.3
  - 9.3
measurements:
  - id: proximite-100k
    before: "p95 > 500 ms (cible)"
    after: "p95 < 50 ms (cible)"
    metric: "p95, candidats lus"
failures:
  - shard-chaud
  - double-attribution
sources:
  - S-H3
  - S-POSTGRES
  - S-UBER
```

Le site agrège ces manifestes. Il peut afficher « ce dépôt pratique ces patterns », « cette mesure a été faite avec cette charge », « cette panne a été simulée avec cet outil ».

### 7.2 Fonctions du site

| Fonction | Ce qu'elle apporte | Pattern réutilisé |
|---|---|---|
| **Parcours guidés** | N0 → N1 → N2 → N3, avec prérequis | Contenu statique, CDN |
| **Index des patterns** | Chaque fiche de `CATALOGUE.md` renvoie aux dépôts et aux mesures | Recherche plein texte, index |
| **Mesures rejouables** | Un bouton lance un labo isolé et rejoue un scénario `k6` | Files, workers, quotas, isolation |
| **Tableaux avant/après** | Graphiques générés à partir des fiches de mesure | Séries temporelles, cache |
| **Carte de dépendances** | Montre quel pattern dépend d'un autre | Graphe, recherche |
| **Parcours personnel** | Progression, exercices, revues de code | Auth, multi-tenant |
| **Portfolio** | Chaque apprenant publie ses dépôts et ses résultats | Stockage objet, CDN |
| **Contribution** | Ajouter un pattern, une panne, une mesure | Git, revue, CI |

### 7.3 Architecture cible du site

```mermaid
flowchart LR
    L["Apprenant"] --> CDN["CDN / site statique"]
    CDN --> API["API atlas-academy"]
    API --> SEARCH["Recherche de contenus"]
    API --> PG[("PostgreSQL<br/>contenus et progression")]
    API --> OBJ[("Stockage objet<br/>vidéos, diagrammes")]
    API --> Q["File de labs"]
    Q --> RUNNER["Runner de labs<br/>conteneurs éphémères"]
    RUNNER --> RES[("Résultats et métriques")]
    RES --> PG
    API --> AUTH["OAuth / OIDC"]
    API --> OBS["Observabilité"]
    OBS --> SLO["SLO et coût par lab"]
```

**Dogfooding** : le site doit lui-même pratiquer ce qu'il enseigne : CDN pour les contenus, cache pour les fiches, recherche pour l'index, file pour les labs, quotas par apprenant, isolation des conteneurs, secrets, SLO, coût par lab, observabilité, sauvegarde.

### 7.4 Roadmap du site

| Version | Contenu | Complexité |
|---|---|---|
| **v0** | Site statique généré depuis les README et les manifestes | Faible |
| **v1** | Index des patterns, recherche, parcours, tableaux de mesures | Moyenne |
| **v2** | Labs rejouables, runner isolé, quotas, résultats | Élevée |
| **v3** | Cohortes, revues, portfolio, contributions, certification interne | Très élevée |

**Règle** : ne pas construire la v2 avant que trois dépôts aient des mesures reproductibles et des manifestes stables. Un site qui enseigne la mesure doit d'abord avoir des mesures fiables.

### 7.5 Ce que le site ne doit pas devenir

- une collection de vidéos sans code exécutable ;
- un catalogue de définitions sans mesures ;
- une plateforme qui lance des charges sans isolation ;
- un site qui promet « 10 000 req/s » sans machine, date et charge ;
- un substitut à la lecture des sources et à la pratique.

---

## 8. Sources, vérification et limites

### 8.1 Règle de sources de ce programme

Ce document **n'ajoute aucun lien externe**. Toutes les références renvoient à `SOURCES.md`, vérifié le **1er décembre 2026**. Cela évite trois problèmes :

1. recopier un lien qui meurt ou change ;
2. inventer un titre, un auteur ou une édition ;
3. donner l'illusion d'une source fraîche sans l'avoir rouverte.

Quand `CATALOGUE.md` signale une source **non couverte** ou **non vérifiée**, ce programme conserve la mention. Il ne transforme pas une hypothèse en preuve.

### 8.2 Sources principales par besoin

| Besoin | Codes de `SOURCES.md` |
|---|---|
| Fondations NestJS, TypeScript, Node | `S-NEST`, `S-TS`, `S-NODE` |
| Architecture et découpage | `S-FSA`, `S-SAHP`, `S-SAP4`, `S-CA`, `S-LDDD`, `S-DDD`, `S-M2M`, `S-BM2`, `S-MP` |
| Données et systèmes distribués | `S-DDIA`, `S-DBI`, `S-DDS`, `S-UDS`, `S-SS`, `S-POSTGRES` |
| Fiabilité, SRE, résilience | `S-SRE`, `S-SREW`, `S-BSRS`, `S-RI2`, `S-CE`, `S-AMZ` |
| Performance et réseau | `S-SP2`, `S-BPF`, `S-HPBN` |
| Sécurité | `S-SE3`, `S-TM`, `S-OWASP-ASVS`, `S-OWASP-T10`, `S-OWASP-CS` |
| System design et cas | `S-SDI1`, `S-SDI2`, `S-MLS`, `S-UBER`, `S-H3`, `S-NETFLIX-OC`, `S-DISCORD-T`, `S-VLLM`, `S-STRIPE-IDEM`, `S-STRIPE-MIG`, `S-STRIPE-RL`, `S-QUEUEIT`, `S-ALGOLIA` |
| Outils de mesure et de panne | `S-K6`, `S-K6-DOC`, `S-ARTILLERY`, `S-TOXIPROXY`, `S-WIREMOCK`, `S-LOCALSTACK`, `S-MINIO` |
| Observabilité | `S-PROM`, `S-PROM-DOC`, `S-OTEL`, `S-OTEL-DOC`, `S-JAEGER` |
| Kubernetes, GitOps, chaos | `S-K8S`, `S-K3S`, `S-KIND`, `S-ARGOCD`, `S-CHAOS-MESH`, `S-LITMUS`, `S-CNCF` |
| Temps réel | `S-WEBRTC`, `S-RFC8825`, `S-RFC8826`, `S-RFC6455`, `S-RFC9000`, `S-LIVEKIT`, `S-JITSI`, `S-PION`, `S-MEDIASOUP`, `S-RFC8216`, `S-DASHIF` |

### 8.3 Sujets non couverts ou partiellement couverts

`CATALOGUE.md` §21.2 le dit déjà. Ce programme le répète pour éviter de publier un cours avec une source fragile :

| Sujet | État | Action avant publication |
|---|---|---|
| GraphQL | Non couvert par une entrée dédiée de `SOURCES.md` | Ajouter une source vérifiée |
| Feature flags | Non couvert par une entrée dédiée | Ajouter une source vérifiée |
| Cache sémantique | Non couvert par une entrée dédiée | Ajouter une source vérifiée |
| OAuth / OIDC (RFC) | RFC non listées dans `SOURCES.md` | Vérifier les RFC avant de citer un numéro |
| PACELC | Non couvert par une entrée dédiée | Utiliser CAP/PACELC comme grille, sans citer un papier non vérifié |
| CRDT | Couvert par le cours Cambridge | Compléter par une source spécialisée vérifiée |
| Service mesh | Couvert indirectement | Vérifier un article d'entreprise avant un cours public |
| Multi-région | Couvert indirectement | Mesurer avant de promettre |
| Sécurité applicative | Bien couvert | Compléter par une revue de code |

### 8.4 Dépôts `atlas-*` : ce qui est vrai et ce qui ne l'est pas

- Les noms `atlas-core`, `atlas-commerce`, `atlas-ride`, etc. sont des **noms de dépôts proposés**.
- Ils ne sont pas encore créés au moment de la rédaction.
- Aucun chiffre d'étoiles, de forks ou de dernier commit ne leur est associé.
- Une fois créés, chaque dépôt devra publier ses vraies métadonnées : licence, date de création, dernier commit, version, résultats de mesure.
- Les sources externes citées sont celles de `SOURCES.md`, vérifiées le 1er décembre 2026. Ce programme ne prétend pas les avoir revérifiées à une autre date.

### 8.5 Limites du programme

- Une machine de labo partagée n'est pas Amazon, Uber ou Netflix. Les mesures locales servent à comprendre les mécanismes, pas à prouver qu'on tient un Prime Day.
- Les chiffres cibles sont des **hypothèses**. Ils ne doivent jamais être publiés comme des résultats.
- Un capstone de 5 semaines ne reproduit pas un système de production. Il reproduit **un problème** et **une réponse mesurée**.
- La couverture de 105 patterns est une carte, pas une garantie de maîtrise. La maîtrise vient de la répétition, des pannes et des revues.
- Les blogs d'entreprise sont aussi de la communication. Un schéma public n'est pas un schéma de production.

---

## 9. Annexes : modèles et checklists

### 9.1 Modèle de fiche de mesure

À copier dans `mesures/AAAA-MM-JJ-projet.md` :

```markdown
## Campagne : <nom>

- Date :
- Auteur :
- Version du code (commit) :
- Machine / limites (CPU, RAM, disque) :
- Données (volume, distribution) :
- Outil de charge et scénario :
- Durée et paliers :

### Résultat avant

| Métrique | Valeur |
|---|---|
| Débit (req/s) | |
| p50 / p95 / p99 | |
| Taux d'erreur | |
| CPU / RAM / disque | |
| Goulot identifié | |

### Brique ajoutée

- Brique :
- Pourquoi (problème mesuré) :
- Coût attendu :

### Résultat après

| Métrique | Valeur |
|---|---|
| Débit | |
| p50 / p95 / p99 | |
| Taux d'erreur | |
| CPU / RAM / disque | |
| Nouveau goulot | |

### Décision

- Garder / retirer :
- Condition de retrait :
- Source consultée :
```

### 9.2 Arborescence type d'un dépôt

```text
atlas-<projet>/
  README.md
  LICENSE
  CONTRIBUTING.md
  docs/
    c4/
    adr/
    patterns.md
    securite.md
    procedure-exploitation.md
    observabilite.md
  openapi/
    openapi.yaml
  src/
    modules/
    common/
    infra/
  test/
    unit/
    integration/
    e2e/
    contract/
  load/
    baseline.js
    peak.js
    soak.js
  failures/
    toxiproxy/
    wiremock/
    chaos/
  mesures/
    000-baseline.md
    ...
  infra/
    compose.yaml
    k8s/
    gitops/
  .github/
    workflows/
```

### 9.3 Modèle d'ADR

```markdown
# ADR 000X — <décision>

## Contexte

Quel problème mesure-t-on ? Quels chiffres ? Quelle date ? Quelle machine ?

## Options

1. Option A — coût, bénéfice, risque.
2. Option B — coût, bénéfice, risque.
3. Option C — ne rien faire.

## Décision

Option choisie, et pourquoi.

## Conséquences

- Positives :
- Négatives :
- Mesures à refaire :
- Condition de retrait :
- Source(s) :
```

### 9.4 Checklist Definition of Done d'un capstone

- [ ] Le README explique le problème, pas seulement l'installation.
- [ ] Le C4 contexte et conteneurs est présent.
- [ ] Au moins 5 ADR sont écrites.
- [ ] L'OpenAPI est versionné et testé.
- [ ] Les tests unitaires, d'intégration et e2e passent.
- [ ] Un scénario `k6` reproduit la mesure principale.
- [ ] Les résultats avant/après sont dans `mesures/`.
- [ ] Au moins trois pannes sont simulées.
- [ ] Un runbook permet de démarrer, arrêter et revenir arrière.
- [ ] Le modèle de menace et la gestion des secrets sont documentés.
- [ ] Le mapping vers `CATALOGUE.md` est dans `docs/patterns.md`.
- [ ] Les limites et les cas « quand ne pas » sont écrits.
- [ ] Aucun secret n'est dans le dépôt.
- [ ] Aucune mesure n'est publiée sans machine, charge et date.

### 9.5 Checklist avant de lancer une campagne sur la machine de labo

- [ ] Fenêtre creuse validée.
- [ ] RAM libre suffisante (`LABO.md` §0.2).
- [ ] Disque libre suffisant.
- [ ] Conteneurs limités en CPU, mémoire, PID et logs.
- [ ] Réseau et ports isolés.
- [ ] Aucune cible de production.
- [ ] Commande d'arrêt prête.
- [ ] Surveillance des sites voisins.
- [ ] Accord explicite si la charge dépasse le profil de sécurité.
- [ ] Fiche de mesure ouverte avant de commencer.

### 9.6 Ce qu'un senior doit savoir dire

À la fin du programme, tu ne dois pas seulement savoir citer Kafka, Redis ou Kubernetes. Tu dois savoir dire :

- « Ce n'est pas mesuré, donc ce n'est pas une preuve. »
- « Le goulot est ici, pas là ; voici le chiffre. »
- « Cette brique règle ce problème, mais elle coûte ceci. »
- « Voici quand je ne l'utiliserais pas. »
- « Voici comment je la retire si elle ne sert plus. »
- « Voici le SLO, le RTO, le RPO et le coût. »
- « Voici ce que je n'ai pas pu vérifier. »

### 9.7 Le mot de la fin

Le programme ne forme pas des personnes qui connaissent tous les patterns par cœur. Il forme des personnes qui savent :

1. **partir simple** ;
2. **mesurer** ;
3. **trouver le goulot** ;
4. **ajouter la plus petite brique** ;
5. **mesurer de nouveau** ;
6. **documenter le compromis** ;
7. **transmettre** ce qu'elles ont appris.

Les dépôts `atlas-*` sont les modèles. Les mesures sont la preuve. Le site d'apprentissage est la transmission.

---

*Les sources détaillées, dates et statuts de vérification sont dans `SOURCES.md`. Aucun test de charge n'a été lancé et aucune installation n'a été faite sur la machine de labo.*
