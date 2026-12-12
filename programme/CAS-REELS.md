# Atlas — Cas réels d'architecture : ce que les grands systèmes obligent à comprendre

> **But** : relier chaque brique de `CATALOGUE.md` à un système réel, avec le **problème mesuré** qui l'a forcée. On ne cherche pas à copier Amazon, Uber ou Netflix. On cherche à comprendre **quel goulot** a rendu chaque brique nécessaire, **ce qu'elle coûte**, et **à partir de quand** elle devient une mauvaise idée.
>
> **Méthode** : partir simple, **mesurer**, trouver le goulot, ajouter **la plus petite brique** qui le règle, mesurer de nouveau. Les cas réels servent de carte du territoire, pas de recette.
>
> **Date de vérification des liens** : 1er décembre 2026. Chaque lien cité a été ouvert avec `webfetch` ; le statut est dans le journal de vérification en fin de document. Quand une page a bloqué la vérification, c'est écrit **non vérifié**.
>
> **Règle de rigueur** : aucun titre, auteur, date, lien ni chiffre n'est inventé. Les chiffres publics sont recopiés avec leur source et leur contexte. Quand un chiffre n'a pas pu être vérifié directement, il est marqué **non vérifié** et n'est pas utilisé comme preuve principale.
>
> **Périmètre** : e-commerce, VTC et géolocalisation, streaming vidéo, visioconférence, chat, ML temps réel, paiements, recherche, billetterie, réseau social et fil d'actualité.
>
> **Machine de labo** : 8 cœurs, 23 Go de RAM, environ 120 Go de disque libres, **partagée avec des sites en production**. Ce document ne fait qu'écrire : rien n'est installé, aucun test de charge n'est lancé.
>
> **Pas de lien GitHub ici** : les dépôts de référence, leurs étoiles et leur dernier commit sont déjà vérifiés dans `SOURCES.md` §3. Ce document ne cite que des blogs d'ingénierie, des communiqués ou documents investisseurs officiels, des RFC et des articles de conférence.

---

## 0. Comment lire ces cas

### 0.1 Une fiche de cas = sept blocs

| Bloc | Question à laquelle il répond |
|---|---|
| **Exigences** | Que doit faire le système, et quelles qualités doit-il tenir ? |
| **Chiffres publics** | À quelle échelle publique tourne-t-il, et que disent vraiment ces chiffres ? |
| **Architecture** | Quelles briques, quel flux, quel chemin d'erreur ? |
| **Patterns** | Quelles fiches de `CATALOGUE.md` sont réellement convoquées ? |
| **Choix difficiles** | Quels compromis sont incontournables, et pourquoi ? |
| **Reproduire sur la machine de labo** | Quelle plus petite expérience permet de ressentir le problème sans copier l'entreprise ? |
| **Sources** | Quelles sources officielles, à quelle date, avec quel statut de vérification ? |

### 0.2 Trois niveaux de preuve

On garde la grille de `CATALOGUE.md` §1.3 :

| Niveau | Ce qu'on peut dire | Exemple dans ce document |
|---|---|---|
| **Mesuré** | Un chiffre observé sur la machine de labo, à une date et sous une charge données | p95 passe de X à Y après cet index |
| **Documenté** | Un fait lu dans une source officielle vérifiée | Discord stockait 177 nœuds Cassandra début 2022 |
| **Hypothèse** | Une attente non encore mesurée | H3 devrait réduire les candidats lus |

Une phrase du type « Amazon fait X, donc il faut faire X » n'est ni une mesure ni une preuve. C'est au mieux une hypothèse. Les cas réels montrent **un problème et une réponse dans un contexte** ; ils ne prouvent pas que la réponse est bonne pour ton contexte.

### 0.3 Ce que chaque cas nous apprend vraiment

```mermaid
flowchart LR
    P[Pression réelle - pics, lectures, écritures, latence, fan-out, cohérence] --> G[Goulot observé - base, CPU, réseau, mémoire, verrou, file]
    G --> B[Plus petite brique - index, cache, file, shard, CDN, SFU]
    B --> M[Mesure après - p50, p95, p99, erreurs, saturation]
    M --> G
```

### 0.4 Carte des cas

```mermaid
flowchart LR
    E[E-commerce] --> V[VTC et géolocalisation]
    V --> S[Streaming vidéo]
    S --> C[Visioconférence]
    C --> CH[Chat]
    CH --> ASSIST[ML temps réel]
    ASSIST --> P[Paiements]
    P --> R[Recherche]
    R --> T[Billetterie]
    T --> SN[Réseau social et fil]
```

| Cas | Contrainte dominante | Goulot typique | Première brique à mesurer |
|---|---|---|---|
| E-commerce | Pics de lectures et d'écritures | Base, index de recherche, checkout | Index + cache + file |
| VTC | Écritures géospatiales et latence de dispatch | Recherche de proximité, matching, shards | Index géospatial + cache chaud |
| Streaming | Bande passante et distribution | Origine, cache périphérique | CDN ou cache local |
| Visioconférence | Latence et perte de paquets | Serveur média, routage régional | SFU + UDP |
| Chat | Écritures et fan-out | Partition, hot partitions, lectures | Bonne clé de partition + coalescing |
| ML temps réel | Mémoire GPU et débit | KV cache, batching, file GPU | Batching continu + pagination KV |
| Paiements | Cohérence et idempotence | Grand livre, doublons, webhooks | Transaction + clé d'idempotence |
| Recherche | Index et pertinence | Index inversé, fraîcheur, classement | Index inversé + CDC |
| Billetterie | Pic extrême et inventaire | Verrou, stock, bots | Salle d'attente + verrou court |
| Réseau social | Fan-out et classement | Fil, cache, prédicteurs | Cache de fil + fan-out hybride |

---

## 1. E-commerce type Amazon / Shopify

### 1.1 Exigences

**Fonctionnel**

- Catalogue : produits, variantes, prix, disponibilité.
- Recherche et filtres : plein texte, facettes, tri, autocomplétion.
- Panier et checkout : calcul des taxes, frais, promotions.
- Paiement : autorisation, capture, remboursement, webhooks.
- Stock : réservation, décrément, libération après expiration.
- Commandes : création, suivi, livraison, retour, remboursement.

**Non fonctionnel**

- Absorber des pics très courts : Black Friday, Prime Day, lancement.
- Servir beaucoup plus de lectures que d'écritures.
- Ne jamais survendre un article ni perdre un paiement.
- Rester disponible malgré la panne d'une zone ou d'un service.
- Accepter une **cohérence à terme** pour le catalogue et la recherche, mais **pas** pour le stock et le grand livre.
- Pouvoir rejouer une requête sans créer de doublon.

**Ce qui casse en premier**

1. La base de catalogue et l'index de recherche, parce que les lectures explosent.
2. Le checkout et le stock, parce que les écritures deviennent concurrentes.
3. Les appels au prestataire de paiement, parce que la latence et les retries s'additionnent.

### 1.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Ventes Shopify sur le Black Friday–Cyber Monday 2025 | 14,6 milliards USD | week-end complet, +27 % sur 2024 | [S3] |
| Clients Shopify sur ce week-end | 81+ millions | acheteurs uniques | [S3] |
| Pic de ventes Shopify | 5,1 millions USD par minute | 12 h 01 EST le vendredi | [S3] |
| Requêtes edge Shopify 2025 | 2,2 billions | sur le week-end BFCM | [S3] |
| Données servies Shopify 2025 | 90 pétaoctets | sur le week-end BFCM | [S3] |
| Requêtes base Shopify 2025 | 14,8 billions | sur le week-end BFCM | [S3] |
| Écritures base Shopify 2025 | 1,75 billion | sur le week-end BFCM | [S3] |
| Pic edge Shopify 2025 | 489 millions de requêtes par minute | sur le week-end | [S3] |
| Pic serveurs applicatifs Shopify 2025 | 117 millions de requêtes par minute | sur le week-end | [S3] |
| Pic API Shopify 2025 | 31,8 millions de requêtes par minute | sur le week-end | [S3] |
| Requêtes edge Shopify 2024 | 1,19 billion | sur le week-end | [S2] |
| Requêtes base Shopify 2024 | 10,5 billions | sur le week-end | [S2] |
| Écritures base Shopify 2024 | 1,17 billion | sur le week-end | [S2] |
| Pic edge Shopify 2024 | 284 millions de requêtes par minute | sur le week-end | [S2] |
| Test de charge Shopify 2024 | 146 millions de requêtes par minute et 80 000+ checkouts par minute | test de montée | [S2] |
| Test p99 Shopify 2024 | 200 millions de requêtes par minute | dernier test de l'année | [S2] |
| Prime Day 2025 | 4 jours, 35+ catégories, millions d'offres | plus gros Prime Day à ce jour | [S4] |
| Membres Prime | plus de 200 millions | dans le monde | [S4] |
| Articles éligibles à la livraison Prime | plus de 300 millions | sur le marché principal | [S4] |
| Zones de livraison le jour même | plus de 140 zones métropolitaines | sur le marché principal | [S4] |

**Ce que ces chiffres ne disent pas**

- Shopify parle de requêtes **edge** et de requêtes **base** sur un week-end, pas de requêtes par seconde sur un seul service. Un pic de 489 millions de requêtes par minute à la périphérie ne signifie pas 489 millions de requêtes SQL par minute.
- Les 14,8 billions de requêtes base sont agrégées sur plusieurs jours et plusieurs bases. Ce n'est pas un débit constant.
- Amazon communique surtout des ordres de grandeur commerciaux ; les chiffres d'infrastructure détaillés ne sont pas publics.

### 1.3 Architecture simplifiée

Vue simplifiée, inspirée des descriptions publiques. Ce n'est pas le schéma interne exact de Shopify ou d'Amazon.

```mermaid
flowchart LR
    WEB[Client web] --> CDN[CDN et WAF]
    MOB[Client mobile] --> CDN
    CDN --> GW[API Gateway]
    GW --> CAT[Catalogue]
    GW --> SEARCH[Recherche]
    GW --> CART[Panier]
    GW --> CHECKOUT[Checkout]
    CHECKOUT --> STOCK[Stock]
    CHECKOUT --> PAY[Paiement]
    CHECKOUT --> ORDER[Commandes]
    CAT --> CATDB[(PostgreSQL catalogue)]
    STOCK --> STOCKDB[(PostgreSQL stock)]
    ORDER --> ORDERDB[(PostgreSQL commandes)]
    CAT --> CACHE[(Cache Redis)]
    SEARCH --> INDEX[(Index de recherche)]
    ORDER --> OUTBOX[(Outbox)]
    OUTBOX --> BROKER[(Broker)]
    BROKER --> FULFILL[Livraison, email, analytics]
    PAY --> PSP[Prestataire de paiement]
    ORDER --> REPLICA[(Réplica de lecture)]
    CATDB --> REPLICA
```

**Lecture du diagramme**

- La périphérie absorbe les contenus statiques, les images et une partie des réponses catalogue.
- Le catalogue est lu massivement ; il supporte un cache et des réplicas.
- La recherche a son propre index, alimenté en asynchrone. Une écriture produit n'est pas immédiatement visible dans la recherche.
- Le stock et le paiement ne sont **pas** servis depuis un cache comme source de vérité.
- La commande écrit dans une outbox pour publier un événement sans perdre le lien avec la transaction.
- Le prestataire de paiement est un système externe : il faut des timeouts, des retries idempotents et un webhook.

### 1.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Passage à l'échelle horizontal | Applications sans état derrière le load balancer | `CATALOGUE.md` §1.2 |
| Load balancing | Entrée API, répartition des requêtes | §1.3 |
| Service sans état | Sessions et panier externalisés | §1.4 |
| Index | Catalogue, commandes, recherche | §2.1 |
| Réplicas de lecture | Catalogue et lectures analytiques | §2.5 |
| Partitionnement | Commandes par date, catalogue par catégorie | §2.6 |
| CQRS | Écriture commande vs projections de suivi | §2.9 |
| Cache-aside | Fiches produit, catégories | §3.1 |
| TTL et invalidation | Prix, disponibilité, contenu | §3.3, §3.4 |
| CDN | Images, assets, réponses publiques | §3.6 |
| Files de messages | Email, fulfillment, analytics | §4.1 |
| Outbox | Commande + événement atomiques | §4.4 |
| Idempotence | Paiement, création de commande, webhook | §4.6 |
| Rate limiting et load shedding | Protection du checkout | §6.5 |
| Multi-région | Continuité et latence | §6.8 |
| Monolithe modulaire | Première version raisonnable | §8.1 |
| Microservices | Extraction seulement si mesurée | §8.4 |
| Blue/green et canary | Déploiement du checkout | §13.3, §13.4 |
| Logs, métriques, traces | Suivi de bout en bout | §12.1 à §12.3 |

**Sources des patterns** : [S1] couvre notamment les timeouts et retries, l'idempotence, le load shedding, les backlogs de file et l'isolation des dépendances. Les titres exacts sont affichés sur l'index de la Builders' Library ; les dates ne le sont pas.

### 1.5 Choix difficiles et pourquoi

1. **Monolithe modulaire ou microservices ?**

   Le réflexe « e-commerce = microservices » est faux au départ. Un monolithe modulaire avec des frontières de domaine nettes suffit tant que l'équipe est petite et que le déploiement unique ne bloque pas. Uber décrit dans [S7] le coût réel des microservices : environ 2 200 services critiques, 70 domaines, une demi-vie de service de 1,5 an, et des enquêtes qui traversent 50 services et 12 équipes. Ce n'est pas un point de départ ; c'est une réponse à une organisation et à une échelle. **Compromis** : le monolithe est plus simple à mesurer et à déployer ; il devient un goulot quand une partie doit scaler ou être déployée séparément. On extrait alors la partie mesurée, pas l'architecture entière.

2. **Le stock doit-il être fortement cohérent ?**

   Oui pour éviter la survente. Un cache de stock qui répond « disponible » alors que la base ne l'est plus est un mensonge coûteux. La bonne brique est souvent une **contrainte atomique en base** (`UPDATE ... WHERE stock >= n`), une réservation avec durée de vie, puis une libération si le paiement échoue. **Compromis** : on accepte parfois de sous-vendre (refuser une vente alors qu'il restait du stock) plutôt que de survendre. C'est un choix métier, pas un détail technique.

3. **La recherche doit-elle être fraîche ?**

   Pas au point de bloquer le checkout. On indexe en asynchrone via une outbox ou du CDC. Un produit peut mettre quelques secondes à apparaître. **Compromis** : un index asynchrone introduit un retard. Il faut le mesurer et décider quel retard est acceptable pour le métier : nouveauté, rupture, prix.

4. **Comment absorber le pic ?**

   Pré-chauffer la capacité, mettre en file ce qui peut attendre, et **load shedding** ce qui est moins prioritaire. Une salle d'attente peut être la bonne réponse pour un lancement extrême, mais elle change l'expérience. **Compromis** : l'autoscaling seul ne suffit pas si le démarrage est lent ou si la base sature. Shopify décrit des tests de charge et des game days dès le printemps [S2] : la préparation est une brique à part entière.

5. **Multi-région : active-active ou région locale ?**

   Le catalogue et les médias se répliquent bien. Le stock et le paiement sont beaucoup plus difficiles : une même unité de stock ne doit pas être vendue dans deux régions sans arbitrage. **Compromis** : l'active-active réduit la latence et améliore la disponibilité, mais ajoute des conflits et des règles de résolution. Beaucoup de systèmes commencent par une région d'écriture et des réplicas de lecture.

6. **Faut-il un cache pour le prix ?**

   Un prix peut changer ; un cache mal invalidé affiche un prix faux. Une fiche produit peut tolérer quelques secondes de retard ; un checkout, non. **Compromis** : cache court, versionné, avec invalidation explicite. Le cache n'est acceptable que si la durée de péremption est un choix métier assumé.

### 1.6 Reproduire sur la machine de labo

Sans rien installer maintenant, voici les expériences à faire plus tard, dans l'ordre :

1. **Baseline** : un module catalogue NestJS + PostgreSQL, 100 000 produits. Test `k6` en lecture. Relever p50, p95, p99, débit, CPU base, connexions.
2. **Index** : ajouter l'index qui sert la requête lente. Rejouer la même charge. Le goulot a-t-il changé de place ?
3. **Cache** : ajouter Redis devant les fiches produit. Mesurer le taux de succès, la charge base et les lectures périmées après une écriture.
4. **Checkout** : simuler deux acheteurs sur le dernier article. Vérifier la contrainte de stock et l'idempotence. Compter les surventes et les doublons.
5. **Panne PSP** : ajouter `toxiproxy` entre l'API et un faux prestataire. Mesurer les timeouts, les retries et les commandes bloquées.
6. **File** : déplacer email et fulfillment dans une file avec outbox. Mesurer la latence de la requête et l'âge du plus vieux message.

**Critère de décision** : on n'ajoute la brique suivante que si la mesure précédente montre qu'elle traite le goulot. Un cache ajouté « pour plus tard » sans invalidation est une dette, pas une optimisation.

### 1.7 Sources

- **[S1]** Amazon Builders' Library, index des articles, consulté le 01/12/2026 : <https://aws.amazon.com/builders-library/>. Les dates de publication ne sont pas affichées sur l'index.
- **[S2]** Shopify Engineering, « How we prepare Shopify for BFCM », 20 novembre 2025 : <https://shopify.engineering/bfcm-readiness-2025>.
- **[S3]** Shopify, communiqué « Shopify Merchants Achieve Record-Breaking $14.6 Billion in Black Friday-Cyber Monday Sales », 2 décembre 2025 : <https://www.shopify.com/investors/press-releases/shopify-merchants-achieve-record-breaking-14-6-billion-in-black-friday-cyber-monday-sales>.
- **[S4]** Amazon, communiqué « Amazon Prime Day 2025 Delivers Record Sales and Savings in Expanded Four-Day Shopping Event », 12 juillet 2025 : <https://press.aboutamazon.com/2025/7/amazon-prime-day-2025-delivers-record-sales-and-savings-in-expanded-four-day-shopping-event>.

---

## 2. VTC type Uber / Yango : géolocalisation et dispatch temps réel

### 2.1 Exigences

**Fonctionnel**

- Recevoir la position des chauffeurs en continu.
- Trouver les chauffeurs proches d'un point, avec un rayon et des filtres.
- Dispatcher une demande vers un chauffeur, avec acceptation ou refus.
- Calculer un ETA et un prix dynamique.
- Suivre l'état du trajet : demandé, accepté, en route, en cours, terminé, annulé.
- Encaisser le paiement et gérer les reçus.

**Non fonctionnel**

- Le dispatch doit être rapide et **ne jamais attribuer deux fois le même trajet**.
- Les positions arrivent en très grand nombre ; les écrire toutes dans la base primaire est souvent impossible.
- Les villes sont des points chauds : une cellule très dense peut saturer un shard.
- Le système doit rester utilisable si un nœud, un shard ou une zone tombe.
- La localisation est une donnée personnelle : elle doit être minimisée et protégée.

**Ce qui casse en premier**

1. La recherche « qui est proche ? » si elle scanne toute la table.
2. Le matching si les verrous ne sont pas atomiques.
3. Le shard chaud d'une grande ville.
4. L'ingestion des positions si chaque point devient une écriture SQL.

### 2.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Cellules de base H3 | 122 | grille mondiale | [S5] |
| Résolutions H3 | 16 | de la plus grossière à la plus fine | [S5] |
| Surface d'une cellule fine | environ 1/7 de la cellule parente | à chaque résolution | [S5] |
| Pentagones H3 | 12 | aux sommets de l'icosaèdre | [S5] |
| Identifiant H3 | 64 bits | index de cellule | [S5] |
| Réduction CPU du host le plus chaud avec Shard Manager | 38 % | premier service Cadence | [S6] |
| Ratio host chaud / host moyen | environ 2,3× avant, 1,4× après | même service | [S6] |
| Réduction du nombre de hosts | environ 40 % | même service | [S6] |
| Trafic du service Shard Manager | billions of requests every day | à Uber | [S6] |
| Microservices critiques Uber | environ 2 200 | architecture DOMA | [S7] |
| Domaines Uber | 70 | regroupement de services | [S7] |
| Demi-vie d'un microservice Uber | 1,5 an | 50 % de churn | [S7] |
| Trajets Uber au T3 2025 | 3,5 milliards | communiqué investisseurs | [S8] — **non vérifié directement** (HTTP 403) |
| Consommateurs actifs mensuels Uber | 189 millions | communiqué investisseurs | [S8] — **non vérifié directement** (HTTP 403) |

**Note importante** : Yango ne publie pas, dans les sources vérifiées ici, un blog d'ingénierie équivalent. Le cas est donc documenté avec Uber, et le titre « type Uber/Yango » désigne la catégorie de produit, pas une affirmation sur l'architecture interne de Yango.

### 2.3 Architecture simplifiée

```mermaid
flowchart LR
    DRV[App chauffeur] -->|positions GPS| ING[Ingestion positions]
    RID[App passager] -->|demande| DISP[Dispatch]
    ING --> KAFKA[(Kafka)]
    KAFKA --> GEO[Index géospatial H3]
    KAFKA --> ETA[ETA et trafic]
    KAFKA --> AGG[Agrégats offre et demande]
    DISP --> GEO
    DISP --> MATCH[Matching et scoring]
    MATCH --> LEASE[Verrou ou lease]
    LEASE --> TRIP[(État des trajets)]
    TRIP --> NOTIF[Notifications]
    TRIP --> PAY[Paiement]
    GEO --> HOT[(Cache chaud)]
    MATCH --> SHARD[Shard Manager et ownership]
    SHARD --> ETCD[(etcd)]
    AGG --> PRICING[Prix dynamique]
    PRICING --> DISP
```

**Lecture du diagramme**

- Les positions ne vont pas directement dans la base de trajets. Elles passent par un flux (Kafka) et un index géospatial.
- Le matching lit les cellules voisines (`kRing`) et filtre par distance réelle, disponibilité, note, etc.
- L'attribution utilise un **lease** ou une écriture conditionnelle pour qu'un seul chauffeur gagne.
- Le Shard Manager ne traite pas les requêtes ; il décide **qui possède quel shard** et les clients routent directement vers le propriétaire.
- etcd garde l'état d'ownership et l'élection de leader.

### 2.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Passage à l'échelle horizontal | Dispatch et ingestion sans état | `CATALOGUE.md` §1.2 |
| Service sans état | API de dispatch | §1.4 |
| Sharding | Trajets et matching par ville ou région | §2.7 |
| Hachage cohérent | Ancienne distribution Ringpop, shards | §2.8 |
| Géospatial | H3, cellules, `kRing` | §2.14 |
| Cache-aside | Dernière position, chauffeurs chauds | §3.1 |
| Files de messages | Flux de positions et d'événements | §4.1 |
| Streaming de logs | Agrégats temps réel | §4.3 |
| Consensus | etcd, élection de leader | §5.2 |
| Verrous distribués | Attribution d'un trajet | §5.3 |
| Timeouts et retries | Appels dispatch, offres | §6.1, §6.2 |
| Rate limiting | Protection par ville et par client | §6.5 |
| WebSocket | Suivi temps réel du trajet | §7.4 |
| Géolocalisation temps réel | Index et requêtes de proximité | §9.3 |
| Élection de leader | Shard Manager, ownership | §A.1 |
| Request coalescing | Regrouper les lectures d'une même zone | §A.9 |

### 2.5 Choix difficiles et pourquoi

1. **Quel index géospatial ?**

   PostGIS avec un index GiST est le plus simple à démarrer : on reste dans PostgreSQL, on mesure, et on voit si cela suffit. H3 est une grille hexagonale hiérarchique : chaque cellule a le même type de voisin, ce qui simplifie les rayons et les agrégats. Uber l'utilise pour le pricing et le dispatch [S5]. S2 est l'autre grande famille, avec des cellules sur une sphère. **Compromis** : PostGIS est plus flexible pour les polygones et les jointures ; H3 est plus simple pour les agrégats et les rayons. On ne choisit pas sans mesurer le nombre de candidats lus et le taux de résultats manqués à la frontière.

2. **Comment garantir qu'un trajet n'est attribué qu'à un chauffeur ?**

   Il faut une opération atomique : écriture conditionnelle, lease avec expiration, ou transaction courte. Le réseau peut retarder une réponse ; le client peut réessayer. L'offre doit donc être **idempotente** et l'acceptation doit être vérifiée. **Compromis** : un verrou fort protège contre la double attribution mais ajoute de la latence et un point de contention. Un lease plus faible est plus disponible mais demande une gestion des expirations.

3. **Faut-il distribuer les shards au hasard ou selon la charge ?**

   Un anneau de hachage répartit le **nombre** de shards, pas leur **charge**. Une ville dense peut avoir un shard très chaud. Uber décrit Shard Manager : les applications rapportent leur charge, le service décide du placement, et l'ownership est explicite [S6]. Résultat public : 38 % de CPU en moins sur le host le plus chaud et environ 40 % de hosts en moins. **Compromis** : un anneau est simple et sans service central ; un gestionnaire explicite est plus complexe mais permet de déplacer la charge et d'exploiter le cluster.

4. **Faut-il écrire chaque position GPS dans la base ?**

   Non, dans la plupart des cas. On garde la dernière position dans un cache ou un index chaud, et on écrit l'historique en flux, agrégé, pour l'analyse et la facturation. **Compromis** : on perd la possibilité de faire une requête SQL arbitraire sur chaque point. On gagne en débit et on accepte un délai sur l'historique.

5. **Comment gérer les frontières de cellules ?**

   Une requête de proximité lit la cellule et ses voisines (`kRing`). Une cellule frontière peut manquer un point situé juste de l'autre côté. **Compromis** : lire plus de voisines augmente les candidats ; lire moins risque de rater un chauffeur. Il faut mesurer le taux de résultats manqués.

6. **Comment calculer l'ETA ?**

   Le graphe routier et le trafic changent en continu. Un calcul pré-calculé est rapide mais peut être faux ; un calcul dynamique est plus juste mais plus coûteux. **Compromis** : pré-calculer les grands axes, mettre à jour dynamiquement les zones denses, et mesurer l'erreur d'ETA par ville.

### 2.6 Reproduire sur la machine de labo

1. **Index géospatial** : insérer 100 000 points. Comparer une requête « tous les points » à une requête PostGIS GiST et à une requête par cellule H3. Mesurer p95, candidats lus, résultats manqués.
2. **Ingestion** : simuler 1 000 chauffeurs qui envoient une position toutes les secondes. Mesurer le débit, la latence et la taille du cache. Écrire l'historique en batch, pas en une requête par point.
3. **Dispatch** : deux passagers demandent au même moment. Tester une écriture conditionnelle et un lease. Compter les doubles attributions.
4. **Shard chaud** : créer une ville avec 80 % des chauffeurs. Mesurer le déséquilibre. Déplacer une partie des shards et comparer.
5. **Latence réseau** : ajouter `toxiproxy` entre dispatch et index. Mesurer les timeouts et les retries.

**Critère de décision** : on ajoute un shard ou un gestionnaire de shards seulement si la distribution réelle est mauvaise et si le host le plus chaud limite le débit. Un sharding théorique sans mesure est une dette.

### 2.7 Sources

- **[S5]** Uber Engineering, « H3: Uber's Hexagonal Hierarchical Spatial Index », 27 juin 2018 : <https://www.uber.com/blog/h3/>.
- **[S6]** Uber Engineering, « Introducing Shard Manager », 11 novembre 2026 : <https://www.uber.com/blog/introducing-shard-manager/>.
- **[S7]** Uber Engineering, « Introducing Domain-Oriented Microservice Architecture », 23 juillet 2020 : <https://www.uber.com/blog/microservice-architecture/>.
- **[S8]** Uber, « Uber Announces Results for Third Quarter 2025 », 4 novembre 2025 : <https://investor.uber.com/news-events/news/press-release-details/2025/Uber-Announces-Results-for-Third-Quarter-2025/>. **Non vérifié directement** : la page a renvoyé HTTP 403 au robot. Les chiffres de trajets et de MAPC ne sont donc pas utilisés comme preuve principale.

---

## 3. Streaming vidéo type Netflix / YouTube

### 3.1 Exigences

**Fonctionnel**

- Ingérer un fichier source ou un flux live.
- Produire plusieurs qualités (échelle de débits) et plusieurs formats.
- Découper en segments et publier des playlists.
- Servir le contenu au plus près de l'utilisateur.
- Gérer les droits (DRM), les sous-titres, les langues.
- Recommander et afficher un catalogue.
- Mesurer la qualité de lecture : démarrage, rebuffering, changement de qualité.

**Non fonctionnel**

- Le coût dominant est la **bande passante**, pas le calcul.
- Le démarrage doit être rapide et la lecture ne doit pas saccader.
- Le lecteur doit s'adapter au réseau : débit, mobilité.
- Le catalogue et les métadonnées sont lus beaucoup plus que les vidéos ne sont écrites.
- Le système doit tenir un grand nombre de lecteurs simultanés et des pics : sortie d'une série, événement live.

**Ce qui casse en premier**

1. L'origine si tout le monde télécharge depuis un seul endroit.
2. Le stockage si l'on garde toutes les qualités pour toujours.
3. Le lecteur si l'échelle de débits est mal choisie.
4. Le direct si la latence de segment est trop grande.

### 3.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Abonnements payants Netflix | plus de 325 millions | fin 2025 | [S10] |
| Audience mondiale Netflix | approaching one billion people | estimation de l'entreprise | [S10] |
| Heures regardées au second semestre 2025 | 96 milliards | Netflix | [S10] |
| Revenu Netflix 2025 | 45,2 milliards USD | année 2025 | [S10] |
| Centres de données Netflix | 60+ | pour Open Connect | [S9] |
| Fournisseurs d'accès partenaires | plus de 1 000 | Open Connect | [S9] |
| Version HLS décrite | version 7 | RFC 8216 | [S11] |
| Date de la RFC HLS | août 2017 | RFC 8216 | [S11] |

**Ce que ces chiffres ne disent pas**

- Les 325 millions d'abonnements ne sont pas 325 millions de lectures simultanées. Le pic de concurrence est très inférieur au total.
- Les 96 milliards d'heures sont une mesure d'engagement, pas un débit réseau.
- Open Connect parle de 60+ centres de données **Netflix** et de plus de 1 000 FAI partenaires ; cela ne signifie pas 60+ CDN différents.

### 3.3 Architecture simplifiée

```mermaid
flowchart LR
    SRC[Source vidéo] --> ENC[Encodage et transcodage]
    ENC --> LADDER[Échelle de débits]
    LADDER --> PACK[Packaging HLS et DASH]
    PACK --> OBJ[(Stockage objet)]
    OBJ --> ORIGIN[Origine]
    ORIGIN --> OCA[CDN et appliances périphériques]
    OCA --> PLAYER[Lecteur]
    META[(Métadonnées et catalogue)] --> PLAYER
    DRM[DRM] --> PLAYER
    RECO[Recommandation] --> PLAYER
    PLAYER --> TEL[Télémétrie de lecture]
    TEL --> OBS[Métriques et alertes]
```

**Lecture du diagramme**

- L'encodage produit plusieurs versions : basse, moyenne, haute, parfois par titre ou par scène.
- Le packaging découpe en segments et écrit des playlists HLS ou DASH. Le lecteur choisit la variante selon son débit.
- Le stockage objet garde les segments ; l'origine les sert ; le CDN ou les appliances les rapprochent de l'utilisateur.
- Netflix Open Connect va plus loin : des appliances sont installées chez les FAI, avec un peering et un remplissage nocturne [S9].
- La télémétrie est essentielle : sans elle, on ne sait pas si le problème vient de l'encodage, du CDN ou du réseau de l'utilisateur.

### 3.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| CDN | Distribution des segments | `CATALOGUE.md` §3.6 |
| Cache | Appliance périphérique, cache HTTP | §3.1 |
| Files de messages | Encodage asynchrone | §4.1 |
| Streaming de logs | Traitement des événements de lecture | §4.3 |
| Stockage objet | Segments et masters | §2.11 (concepts) |
| Séries temporelles | Métriques de qualité | §2.13 |
| Streaming adaptatif | HLS et DASH, variantes de débit | §9.5 |
| Observabilité | Démarrage, rebuffering, erreurs | §12.1 à §12.3 |
| Conteneurs | Encodeurs et services | §13.1 |

### 3.5 Choix difficiles et pourquoi

1. **CDN ou origine unique ?**

   La vidéo est un problème de **distribution**. Une origine centrale coûte cher en bande passante et ajoute de la latence pour les utilisateurs éloignés. Open Connect montre l'extrême : des appliances chez les FAI, un peering, et un remplissage proactif [S9]. **Compromis** : un CDN réduit la latence et le coût d'origine, mais ajoute un cache à purger, des règles de sécurité et une dépendance à un fournisseur. Pour un petit projet, un cache local devant un serveur de fichiers suffit à comprendre le mécanisme.

2. **Combien de qualités encoder ?**

   Plus de variantes donnent une meilleure adaptation, mais plus de stockage, plus de calcul et plus de complexité de packaging. **Compromis** : une échelle simple, par exemple 360p, 720p et 1080p, suffit pour apprendre. L'encodage par titre ou par scène est une optimisation à mesurer, pas un prérequis.

3. **HLS ou DASH ?**

   HLS est très compatible : Apple, navigateurs, appareils. DASH est un standard ouvert, utilisé par de nombreux lecteurs. **Compromis** : supporter les deux multiplie le packaging et les tests. On choisit en fonction des appareils cibles, pas de la mode.

4. **Direct ou VOD ?**

   Le direct impose des segments courts, une fenêtre DVR, une latence maîtrisée et une gestion des coupures. La VOD peut se permettre des segments plus longs et un encodage différé. **Compromis** : un segment court réduit la latence mais augmente le nombre de requêtes et la sensibilité aux pertes. Un segment long est plus robuste mais plus lent à démarrer.

5. **DRM ou pas ?**

   Un DRM multi-plateformes est complexe et coûteux. Pour un projet d'apprentissage, un chiffrement simple ou pas de DRM suffit. **Compromis** : la protection du contenu est un besoin métier ; elle ne doit pas être ajoutée « au cas où » sans comprendre les clés, les licences et les appareils.

6. **Recommandation dans le chemin de lecture ?**

   Non. La recommandation peut être lente ou indisponible ; elle ne doit pas empêcher la lecture. Elle est chargée à côté. **Compromis** : une recommandation asynchrone peut être périmée, mais elle ne casse pas la lecture.

### 3.6 Reproduire sur la machine de labo

1. **Encodage** : avec `ffmpeg`, produire trois qualités et des segments HLS de quelques secondes. Mesurer le temps d'encodage et la taille.
2. **Lecture** : servir les segments avec un serveur local et un cache. Mesurer le temps de démarrage, le nombre de requêtes et le rebuffering sous limitation de bande passante.
3. **Cache** : purger un segment et mesurer le retard de propagation. Comparer un cache local et une origine directe.
4. **Qualité** : dégrader le réseau avec `toxiproxy` et vérifier que le lecteur change de variante.
5. **Coût** : calculer la bande passante nécessaire pour N lecteurs simultanés à un débit donné. C'est souvent le vrai goulot.

**Critère de décision** : on ajoute un CDN ou une appliance seulement si l'origine ou la bande passante devient le goulot mesuré. Pour un petit catalogue, un cache local et une bonne échelle de débits suffisent.

### 3.7 Sources

- **[S9]** Netflix Open Connect, page officielle, consultée le 01/12/2026 : <https://openconnect.netflix.com/en/>.
- **[S10]** Netflix, lettre aux actionnaires du quatrième trimestre 2025, 20 janvier 2026, PDF : <https://s22.q4cdn.com/959853165/files/doc_financials/2025/q4/FINAL-Q4-25-Shareholder-Letter.pdf>. **PDF accessible** ; le texte n'a pas été extrait localement par `webfetch`, les chiffres ont été recoupés avec l'extrait texte indexé du même PDF.
- **[S11]** RFC 8216, « HTTP Live Streaming », août 2017 : <https://www.rfc-editor.org/rfc/rfc8216.html>.
- **[S12]** DASH Industry Forum, page officielle, consultée le 01/12/2026 : <https://dashif.org/>.

---

## 4. Visioconférence type Zoom

### 4.1 Exigences

**Fonctionnel**

- Audio et vidéo multi-participants.
- Partage d'écran.
- Chat textuel pendant la réunion.
- Enregistrement.
- Signalisation : créer, rejoindre, quitter, inviter.
- Gestion des coupures et de la reprise.

**Non fonctionnel**

- La latence perçue doit rester faible, de l'ordre de la centaine de millisecondes pour l'interaction.
- Le système doit tolérer la perte de paquets et la gigue.
- Le média doit passer par le chemin le plus direct possible.
- Les participants doivent être routés vers le centre de données le plus proche.
- Le service doit rester disponible en cas de panne d'une zone.
- La sécurité, le chiffrement, l'identité et l'autorisation font partie du produit.

**Ce qui casse en premier**

1. Le serveur média si tous les flux passent par un MCU qui transcode.
2. Le réseau si l'on utilise TCP là où UDP est possible.
3. Le routage si un participant éloigné est envoyé vers un centre de données lointain.
4. La signalisation si les connexions WebSocket ne sont pas réparties.

### 4.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Disponibilité des réunions Zoom | 99,9 % | objectif de disponibilité | [S15] |
| Capacité excédentaire Zoom | 50 % | dans toutes les couches d'infrastructure | [S15] |
| RTO Zoom | objectif inférieur à 5 minutes | reprise après sinistre | [S15] |
| RPO Zoom | objectif sans perte de données | réplication multi-zones | [S15] |
| Perte de paquets supportée | jusqu'à environ 45 % | sessions maintenues, audio prioritaire | [S15] |
| Version WebRTC | RFC 8825, janvier 2021 | vue d'ensemble | [S14] |

**Ce que ces chiffres ne disent pas**

- Le RTO et le RPO sont des **objectifs**, pas des garanties contractuelles. Zoom le précise dans le document.
- « 50 % de capacité excédentaire » ne veut pas dire que chaque réunion utilise 50 % de marge ; c'est une marge globale.
- La perte de paquets supportée ne signifie pas que la qualité est parfaite à 45 % de perte ; l'audio est priorisé et la vidéo se dégrade.

### 4.3 Architecture simplifiée

```mermaid
flowchart LR
    A[Client A] <-->|média SRTP| SFU[SFU ou MMR]
    B[Client B] <-->|média SRTP| SFU
    C[Client C] <-->|média SRTP| SFU
    A -->|signalisation| SIG[Signalisation]
    B -->|signalisation| SIG
    C -->|signalisation| SIG
    SFU --> REC[Enregistrement]
    SFU --> ZC[Contrôleur de zone]
    ZC --> GCC[Contrôleur global]
    A -.->|NAT difficile| TURN[TURN]
    B -.->|NAT difficile| TURN
```

**Lecture du diagramme**

- Les clients échangent de la signalisation, offre/réponse et candidats ICE, via HTTPS ou WebSocket.
- Le média passe par un SFU (Selective Forwarding Unit) : le serveur ne mixe pas, il **redirige** les flux. C'est moins coûteux qu'un MCU qui décode et ré-encode.
- Si deux participants seulement, Zoom peut utiliser une connexion pair-à-pair [S15].
- TURN relaie le média quand le NAT ou le pare-feu empêche la connexion directe.
- Les contrôleurs de zone et le contrôleur global équilibrent les ressources et gèrent les pannes.

### 4.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Service sans état | Signalisation et API | `CATALOGUE.md` §1.4 |
| Autoscaling | Zones de réunion | §1.5 |
| Timeouts | Établissement et reprise | §6.1 |
| Multi-région | Routage géographique, active-active | §6.8 |
| WebSocket | Signalisation et événements | §7.4 |
| Présence | Participants, mute, main levée | §9.2 |
| WebRTC SFU et MCU | Média multi-participants | §9.4 |
| Sécurité | Chiffrement, identité, autorisation | §11.1, §11.2 |
| Métriques | Qualité, perte, gigue, MOS | §12.2 |
| Traces | Chemin d'établissement | §12.3 |

### 4.5 Choix difficiles et pourquoi

1. **Pair-à-pair, SFU ou MCU ?**

   Le pair-à-pair est excellent pour deux participants : pas de serveur média, latence minimale. Le SFU est le bon compromis pour les groupes : il redirige les flux sans les décoder. Zoom décrit une commutation par abonnement, sans transcodage ni mixage côté serveur [S15]. Le MCU décode et mixe : il produit un seul flux par participant, mais coûte cher en CPU et limite l'échelle. **Compromis** : le SFU consomme de la bande passante, un flux par récepteur ; le MCU consomme du CPU. On choisit selon le nombre de participants et le matériel.

2. **UDP ou TCP ?**

   Le temps réel préfère UDP : une perte de paquet ne bloque pas les suivants. TCP peut créer des retards en cascade. Zoom utilise UDP quand il est disponible, avec repli TCP/TLS dans les réseaux restrictifs [S15]. **Compromis** : UDP peut être bloqué par certains réseaux ; il faut un plan de repli et un TURN.

3. **Comment tolérer la perte de paquets ?**

   Codec adaptatif, flux multiples, priorité à l'audio, ajustement de la résolution et de la fréquence. **Compromis** : on ne peut pas garantir la qualité vidéo à 45 % de perte ; on garantit que la session reste utilisable et que l'audio passe.

4. **Où placer les serveurs média ?**

   Au plus près des utilisateurs, avec un routage géographique et des zones active-active. **Compromis** : multiplier les zones réduit la latence mais augmente le coût et la complexité de cohérence. Une panne de zone doit pouvoir déplacer les nouvelles sessions, mais les sessions en cours peuvent nécessiter une reconnexion.

5. **Peut-on rendre un SFU sans état ?**

   Non au niveau de la connexion média. On peut externaliser la présence, le routage et l'authentification, mais pas le flux lui-même. **Compromis** : il faut accepter des serveurs avec état et prévoir le drain, la reprise et la capacité de réserve.

### 4.6 Reproduire sur la machine de labo

1. **Deux clients** : un serveur SFU open source, deux navigateurs, une salle. Mesurer le temps d'établissement et la latence.
2. **Perte** : ajouter `toxiproxy` ou un contrôle de perte entre un client et le SFU. Observer la dégradation audio et vidéo.
3. **Trois clients** : comparer pair-à-pair et SFU. Mesurer la bande passante par client.
4. **Routage** : simuler deux zones avec des latences différentes. Vérifier que le client est routé vers la zone la plus proche.
5. **Reprise** : couper une zone et mesurer le temps de reprise.

**Critère de décision** : on ajoute un SFU seulement si le pair-à-pair ne tient pas le nombre de participants. On ajoute une deuxième zone seulement si la latence mesurée ou la disponibilité l'exigent.

### 4.7 Sources

- **[S13]** WebRTC, page officielle, consultée le 01/12/2026 : <https://webrtc.org/>.
- **[S14]** RFC 8825, « Overview: Real-Time Protocols for Browser-Based Applications », janvier 2021 : <https://www.rfc-editor.org/rfc/rfc8825.html>.
- **[S15]** Zoom, « Business Continuity and Disaster Recovery Whitepaper », page consultée le 01/12/2026, date de publication non affichée : <https://library.zoom.com/admin-corner/architecture-and-design/bcdr-whitepaper>.
- **[S16]** RFC 6455, « The WebSocket Protocol », décembre 2011 : <https://www.rfc-editor.org/rfc/rfc6455.html>.

---

## 5. Chat type Discord / WhatsApp

### 5.1 Exigences

**Fonctionnel**

- Messages directs et de groupe.
- Historique persistant et recherche.
- Présence : en ligne, en train d'écrire.
- Pièces jointes.
- Notifications.
- Synchronisation après une déconnexion.
- Chiffrement de bout en bout pour certains produits.

**Non fonctionnel**

- Les écritures de messages sont nombreuses et régulières.
- Les lectures sont très aléatoires : un petit serveur et un très gros serveur n'ont pas le même profil.
- L'ordre des messages dans un canal doit être stable.
- Les hot partitions ne doivent pas faire tomber tout le cluster.
- Le fan-out vers les clients doit tenir des millions de connexions.
- La latence de lecture d'un message historique doit rester bornée.

**Ce qui casse en premier**

1. La clé de partition si un canal devient trop gros.
2. Les lectures si chaque message déclenche une requête aléatoire.
3. Le fan-out si chaque message est copié pour chaque abonné.
4. Le cache si une annonce `@everyone` crée une ruée.

### 5.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Messages stockés par Discord en 2017 | 100 millions | avant la migration Cassandra | [S18] |
| Messages par jour Discord en 2017 | 120+ millions | à la date de l'article | [S18] |
| Nœuds Cassandra Discord en 2017 | 12 | cluster de messages | [S18] |
| Données compressées par nœud | environ 1 To | Cassandra en 2017 | [S18] |
| Nœuds Cassandra Discord début 2022 | 177 | cluster de messages | [S17] |
| Nœuds ScyllaDB après migration | 72 | cluster de messages | [S17] |
| Disque par nœud ScyllaDB | 9 To | contre environ 4 To par nœud Cassandra | [S17] |
| p99 lecture historique Cassandra | 40 à 125 ms | avant migration | [S17] |
| p99 lecture historique ScyllaDB | 15 ms | après migration | [S17] |
| p99 insertion Cassandra | 5 à 70 ms | avant migration | [S17] |
| p99 insertion ScyllaDB | 5 ms | après migration | [S17] |
| Débit de migration | jusqu'à 3,2 millions de messages par seconde | migration vers ScyllaDB | [S17] |
| Connexions simultanées Slack Flannel | 4 millions au pic | cache de bord | [S19] |
| Requêtes clientes Slack Flannel | 600 000 par seconde | cache de bord | [S19] |
| Réduction du payload de démarrage Slack | 7× pour une équipe de 1 500 utilisateurs | avec Flannel | [S19] |
| Réduction du payload de démarrage Slack | 44× pour une équipe de 32 000 utilisateurs | avec Flannel | [S19] |

### 5.3 Architecture simplifiée

```mermaid
flowchart LR
    C1[Client 1] <-->|WebSocket| GW[Gateway temps réel]
    C2[Client 2] <-->|WebSocket| GW
    C3[Client 3] <-->|WebSocket| GW
    GW --> MSG[Service messages]
    MSG --> DS[Data service]
    DS --> DB[(Messages partitionnés)]
    DS --> CACHE[(Cache chaud)]
    MSG --> FAN[Fan-out et pub-sub]
    FAN --> GW
    MSG --> IDX[(Index de recherche)]
    MSG --> OBJ[(Stockage objet)]
    PRES[Présence] --> GW
```

**Lecture du diagramme**

- Le gateway garde les connexions WebSocket. Il est le point d'entrée du temps réel.
- Le service messages écrit dans un data service, qui applique la clé de partition et éventuellement le coalescing.
- La table des messages est partitionnée par canal et par fenêtre de temps. Les messages d'un canal sont contigus sur le disque.
- Le fan-out envoie le message aux abonnés. Pour les gros canaux, il faut éviter de copier le message pour chaque utilisateur.
- La recherche est un index séparé, alimenté en asynchrone.
- Les pièces jointes vont dans un stockage objet, pas dans la base de messages.

### 5.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Partitionnement | Messages par canal et fenêtre | `CATALOGUE.md` §2.6 |
| Hachage cohérent | Routage des data services | §2.8 |
| Bases NoSQL | Cassandra puis ScyllaDB | §2.11 |
| Cache-aside | Messages récents, métadonnées | §3.1 |
| Stampede | Annonce `@everyone` | §3.5 |
| Pub/sub | Fan-out vers les clients | §4.2 |
| Streaming de logs | Flux d'événements | §4.3 |
| Backpressure | Gateway et data services | §4.9 |
| Rate limiting | Envoi de messages | §6.5 |
| WebSocket | Connexions persistantes | §7.4 |
| WebSocket à grande échelle | Millions de connexions | §9.1 |
| Présence | En ligne, en train d'écrire | §9.2 |
| Request coalescing | Une seule lecture pour plusieurs clients | §A.9 |
| Fan-out écriture et lecture | Choix de diffusion | §A.13 |

### 5.5 Choix difficiles et pourquoi

1. **Quelle clé de partition ?**

   Discord partitionne par `channel_id` et par **bucket temporel**. Un bucket trop grand crée une partition lourde ; trop petit, il multiplie les requêtes. L'article de 2017 explique que le cluster importait des partitions de plus de 100 Mo ; Discord a choisi environ 10 jours de messages par bucket pour rester sous cette limite [S18]. **Compromis** : la clé de partition est structurante. La changer plus tard est une migration lourde.

2. **Cassandra, ScyllaDB ou autre ?**

   Cassandra est un choix AP, disponibilité et tolérance au partitionnement, avec des écritures rapides et des lectures plus coûteuses. Discord a migré vers ScyllaDB pour supprimer les pauses du garbage collector et améliorer les lectures inverses [S17]. **Compromis** : une base compatible Cassandra réduit la migration, mais les performances et l'exploitation changent. Le choix dépend des lectures réelles, pas du modèle théorique.

3. **Fan-out à l'écriture ou à la lecture ?**

   À l'écriture, chaque message est copié dans la boîte de chaque abonné : lecture rapide, écriture coûteuse. À la lecture, on assemble le fil au moment de la demande : écriture simple, lecture plus lourde. **Compromis** : les gros canaux et les célébrités rendent le fan-out à l'écriture dangereux. Un modèle hybride est souvent nécessaire.

4. **Comment éviter les hot partitions ?**

   Discord décrit des canaux très actifs qui frappent une seule partition. Il a ajouté des data services en Rust avec **request coalescing** et un routage par hash cohérent, pour qu'une seule requête base serve plusieurs clients [S17]. **Compromis** : le coalescing ajoute un service et une latence d'attente. Il ne supprime pas la hot partition ; il la rend supportable.

5. **Comment garantir l'ordre ?**

   Un identifiant trié, Snowflake, permet de trier les messages dans un canal. L'ordre global entre canaux n'a généralement pas de sens. **Compromis** : un identifiant global strictement ordonné est un goulot ; un identifiant par canal est plus simple.

6. **Chiffrement de bout en bout ou recherche serveur ?**

   Le chiffrement de bout en bout protège le contenu, mais le serveur ne peut pas indexer ni modérer le texte en clair. **Compromis** : il faut choisir entre certaines fonctionnalités serveur et la confidentialité. Ce n'est pas un choix technique neutre.

### 5.6 Reproduire sur la machine de labo

1. **Partition** : créer une table de messages avec `(channel_id, bucket, message_id)`. Charger plusieurs canaux, dont un très actif. Mesurer les lectures récentes et historiques.
2. **Bucket** : comparer des buckets de 1 jour, 10 jours et 30 jours. Mesurer la taille des partitions et la latence.
3. **Coalescing** : simuler 1 000 clients qui lisent le même canal au même moment. Mesurer le nombre de requêtes base avec et sans coalescing.
4. **Fan-out** : simuler un canal de 10 000 membres. Comparer fan-out à l'écriture et à la lecture.
5. **Cache** : ajouter un cache pour les derniers messages. Mesurer le taux de succès et les lectures périmées.

**Critère de décision** : on ajoute un data service ou un cache seulement si la mesure montre une hot partition ou un excès de lectures. Un sharding de messages sans profil de lecture est un pari.

### 5.7 Sources

- **[S17]** Discord, « How Discord Stores Trillions of Messages », 6 mars 2023 : <https://discord.com/blog/how-discord-stores-trillions-of-messages>.
- **[S18]** Discord, « How Discord Stores Billions of Messages », 13 janvier 2017 : <https://discord.com/blog/how-discord-stores-billions-of-messages>.
- **[S19]** Slack Engineering, « Flannel: An Application-Level Edge Cache to Make Slack Scale », 31 mai 2017, mis à jour le 26 juin 2020 : <https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/>.
- **[S16]** RFC 6455, « The WebSocket Protocol », décembre 2011 : <https://www.rfc-editor.org/rfc/rfc6455.html>.

---

## 6. ML temps réel type assistant conversationnel

### 6.1 Exigences

**Fonctionnel**

- Recevoir une conversation et produire une réponse.
- Streamer les tokens au fur et à mesure.
- Utiliser des outils : recherche, calcul, API.
- Récupérer du contexte (RAG).
- Gérer l'historique et les sessions.
- Appliquer des filtres de sécurité.

**Non fonctionnel**

- Le **temps jusqu'au premier token** doit être faible.
- Le débit doit être élevé pour amortir le coût GPU.
- La mémoire GPU est la ressource la plus contrainte.
- Le service doit être multi-tenant et équitable.
- Les requêtes doivent pouvoir être annulées.
- Le système doit rester observable : latence, tokens par seconde, erreurs, coût.

**Ce qui casse en premier**

1. La mémoire GPU si le KV cache est mal géré.
2. Le batching si le serveur attend la fin d'une génération pour en démarrer une autre.
3. La file GPU si les requêtes longues monopolisent les workers.
4. Le streaming si le client ne peut pas suivre le débit de tokens.

### 6.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Gain de débit vLLM vs HuggingFace Transformers | jusqu'à 24× | PagedAttention, benchmarks publics | [S20] |
| Gain de débit vLLM vs TGI | jusqu'à 3,5× | mêmes benchmarks | [S20] |
| Mémoire gaspillée dans les systèmes existants | 60 à 80 % | fragmentation et sur-réservation | [S20] |
| Mémoire gaspillée avec PagedAttention | moins de 4 % | seulement dans le dernier bloc | [S20] |
| Taille du KV cache pour une séquence LLaMA-13B | jusqu'à 1,7 Go | une seule séquence | [S20] |
| Réduction du nombre de GPU | 50 % | LMSYS avec vLLM | [S20] |
| Requêtes quotidiennes Chatbot Arena | 30 000 en moyenne, 60 000 au pic | avec vLLM | [S20] |
| Gain de débit avec continuous batching | jusqu'à 23× | Anyscale, benchmark | [S21] |
| Gain vs batching naïf | 8× | continuous batching | [S21] |
| Taille du cluster Kubernetes OpenAI | 7 500 nœuds | article de 2021 | [S22] |
| Adresses IP possibles | environ 200 000 | plus grand cluster | [S22] |
| Heap par serveur API Kubernetes | jusqu'à 70 Go | cluster de 7 500 nœuds | [S22] |
| Bande passante Internet agrégée | plus de 40 Go/s | pic observé | [S22] |

**Ce que ces chiffres ne disent pas**

- Les gains vLLM et Anyscale sont des **benchmarks** sur un matériel et un modèle donnés. Ils ne se reproduisent pas forcément sur un autre GPU ou un autre modèle.
- Le cluster OpenAI de 7 500 nœuds est un cluster de recherche, avec des pods qui occupent souvent un nœud entier. Ce n'est pas le cluster Kubernetes d'une API web classique.
- « 50 % de GPU en moins » pour LMSYS ne signifie pas 50 % de coût en moins pour tout le monde.

### 6.3 Architecture simplifiée

```mermaid
flowchart LR
    U[Client] --> GW[API Gateway]
    GW --> AUTH[Auth et quotas]
    AUTH --> Q[File et ordonnanceur]
    Q --> W1[Worker inférence 1]
    Q --> W2[Worker inférence 2]
    W1 --> GPU1[(GPU et KV cache)]
    W2 --> GPU2[(GPU et KV cache)]
    GW --> RAG[RAG et outils]
    RAG --> VDB[(Base vectorielle)]
    RAG --> TOOLS[Outils externes]
    W1 -->|tokens en flux| GW
    W2 -->|tokens en flux| GW
    GW --> OBS[Métriques et traces]
```

**Lecture du diagramme**

- Le gateway applique l'authentification, les quotas et les limites de débit.
- La file ou l'ordonnanceur décide quel worker prend la requête. Une file FIFO simple est rarement suffisante : il faut des priorités, des timeouts et parfois de la préemption.
- Chaque worker garde un KV cache en mémoire GPU. La pagination du cache permet de ne pas réserver toute la longueur maximale à l'avance.
- Le RAG et les outils sont des appels séparés ; ils ne doivent pas bloquer le streaming.
- Les tokens sont renvoyés en flux, en SSE ou WebSocket. Le client peut annuler.

### 6.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Files de messages | Ordonnancement des requêtes | `CATALOGUE.md` §4.1 |
| Backpressure | Limiter les requêtes en vol | §4.9 |
| Rate limiting | Quotas par tenant | §6.5 |
| Server-Sent Events | Streaming de tokens | §7.5 |
| Inférence | Serving du modèle | §10.1 |
| Streaming de tokens | Réponse progressive | §10.2 |
| Files GPU | Priorités et lots | §10.3 |
| RAG | Contexte récupéré | §10.4 |
| Cache sémantique | Réponses proches | §10.5 |
| Observabilité | Latence, tokens par seconde, coût | §12.1 à §12.3 |

### 6.5 Choix difficiles et pourquoi

1. **Batching statique ou continu ?**

   Le batching statique attend que toutes les séquences du lot soient terminées : le GPU reste sous-utilisé si les longueurs varient. Le batching continu insère une nouvelle requête dès qu'une séquence se termine [S21]. Il améliore le débit et souvent la latence médiane. **Compromis** : le batching continu complique l'ordonnanceur et peut augmenter la latence de queue si le lot est trop agressif.

2. **Comment gérer le KV cache ?**

   Le KV cache est grand, dynamique et imprévisible. Une allocation contiguë de la longueur maximale gaspille de la mémoire. PagedAttention découpe le cache en blocs non contigus, comme la mémoire virtuelle [S20]. Le gaspillage tombe sous 4 %. **Compromis** : la pagination ajoute une indirection et de la complexité. Elle est indispensable quand la mémoire GPU est le goulot.

3. **Faut-il une file GPU ou plusieurs modèles ?**

   Un petit modèle rapide pour les requêtes simples, un grand modèle pour les requêtes complexes : c'est du routage de modèles. **Compromis** : le routage ajoute de la complexité et peut dégrader la qualité. Il doit être mesuré sur des cas réels.

4. **Comment streamer sans bloquer ?**

   SSE est simple et suffit pour un flux serveur vers client. WebSocket est utile si le client doit aussi envoyer des événements pendant la génération. **Compromis** : le streaming garde une connexion ouverte et consomme des ressources. Il faut des timeouts, une annulation et une limite de durée.

5. **RAG ou fine-tuning ?**

   Le RAG apporte du contexte frais sans réentraîner le modèle. Le fine-tuning change le comportement, pas la connaissance instantanée. **Compromis** : le RAG ajoute un index, une recherche et un risque de contexte périmé. Le fine-tuning coûte cher et se met à jour lentement.

6. **Comment facturer et limiter ?**

   Par tokens d'entrée et de sortie, par requête, ou par tenant. Il faut mesurer le coût réel par requête. **Compromis** : un quota trop strict protège le GPU mais frustre les utilisateurs ; trop laxiste, il crée des files infinies.

### 6.6 Reproduire sur la machine de labo

Sans GPU, on peut déjà mesurer l'ordonnancement et le streaming avec un faux modèle.

1. **Faux modèle** : un worker qui dort un temps proportionnel au nombre de tokens. Mesurer le temps jusqu'au premier token, le débit et la latence de queue.
2. **File** : comparer FIFO, priorité et limite de concurrence. Mesurer le p99 des requêtes courtes quand une longue requête arrive.
3. **Streaming** : servir des tokens via SSE. Mesurer le temps de premier token et le débit perçu.
4. **Backpressure** : saturer la file et vérifier que le gateway renvoie une erreur claire ou ralentit.
5. **Si un petit GPU est disponible plus tard** : mesurer tokens par seconde, mémoire KV et latence avec et sans batching continu.

**Critère de décision** : on ajoute un ordonnanceur ou un cache sémantique seulement si la mesure montre une file ou un coût de calcul excessif. Un GPU mal utilisé ne se règle pas avec plus de GPU.

### 6.7 Sources

- **[S20]** vLLM Blog, « vLLM: Easy, Fast, and Cheap LLM Serving with PagedAttention », 20 juin 2023 : <https://blog.vllm.ai/2023/06/20/vllm.html>.
- **[S21]** Anyscale, « How continuous batching enables 23x throughput in LLM inference while reducing p50 latency », 22 juin 2023 : <https://www.anyscale.com/blog/continuous-batching-llm-inference>.
- **[S22]** OpenAI, « Scaling Kubernetes to 7,500 nodes », 25 janvier 2021 : <https://openai.com/index/scaling-kubernetes-to-7500-nodes/>.
- **[S23]** Anthropic Engineering, index des articles, consulté le 01/12/2026 ; dernier article visible daté du 25 novembre 2026 : <https://www.anthropic.com/engineering>.

---

## 7. Paiements

### 7.1 Exigences

**Fonctionnel**

- Autoriser, capturer, rembourser, annuler.
- Tenir un grand livre des mouvements.
- Gérer les webhooks du prestataire.
- Réconcilier les paiements avec les relevés.
- Détecter la fraude.
- Gérer plusieurs devises et moyens de paiement.
- Fournir un historique auditable.

**Non fonctionnel**

- Ne jamais débiter deux fois la même commande.
- Ne jamais perdre un mouvement du grand livre.
- Rester disponible même si un prestataire est lent.
- Résister aux pics et aux abus.
- Minimiser le périmètre PCI.
- Permettre la migration de schéma sans interruption.

**Ce qui casse en premier**

1. Les doublons de paiement si les retries ne sont pas idempotents.
2. Le grand livre si une écriture est perdue ou appliquée deux fois.
3. Le webhook si l'ordre ou la livraison n'est pas garanti.
4. La migration si le schéma change sous une charge vive.

### 7.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Volume total traité par les entreprises sur Stripe en 2025 | 1 900 milliards USD | +34 % sur 2024, environ 1,6 % du PIB mondial | [S27], [S28] |
| Entreprises utilisant Stripe | plus de 5 millions | directement ou via des plateformes | [S28] |
| Utilisateurs de Link | plus de 200 millions | moyen de paiement | [S28] |
| Objets Subscriptions migrés par Stripe | des centaines de millions | migration en ligne | [S25] |
| Types de rate limiters décrits par Stripe | 4 | request, concurrent, fleet, worker | [S24] |
| Durée de conservation des clés d'idempotence (API v1) | au moins 24 heures | documentation Stripe | [S26] |
| Longueur maximale d'une clé d'idempotence | 255 caractères | documentation Stripe | [S26] |

**Ce que ces chiffres ne disent pas**

- 1 900 milliards USD de volume ne signifie pas 1 900 milliards de transactions unitaires ni un débit constant.
- Les quatre rate limiters sont un choix de Stripe à un moment donné, pas un standard.
- La conservation de 24 heures des clés d'idempotence est une règle de l'API v1 ; l'API v2 a un comportement différent.

### 7.3 Architecture simplifiée

```mermaid
flowchart LR
    M[Marchand] --> API[API paiement]
    API --> IDEM[(Clés d'idempotence)]
    API --> PAY[Service paiement]
    PAY --> LEDGER[(Grand livre)]
    PAY --> PSP[PSP ou acquéreur]
    PAY --> FRAUD[Anti-fraude]
    PAY --> VAULT[Coffre et tokenisation]
    PSP -->|webhook| WH[Webhooks]
    WH --> LEDGER
    PAY --> OUTBOX[(Outbox)]
    OUTBOX --> BROKER[(Broker)]
    BROKER --> RECON[Réconciliation]
    BROKER --> NOTIF[Notifications]
```

**Lecture du diagramme**

- La clé d'idempotence est vérifiée avant toute écriture. Une requête rejouée avec la même clé renvoie le résultat initial.
- Le grand livre est la source de vérité. On n'y applique pas de cache de solde comme source principale.
- Le PSP est externe : on lui parle avec des timeouts, des retries et un webhook signé.
- L'outbox publie les événements après le commit. La réconciliation compare le grand livre et les relevés du PSP.
- Le coffre ou la tokenisation évite de stocker le numéro de carte.

### 7.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Migration de schéma en ligne | Migration des abonnements Stripe | `CATALOGUE.md` §2.15 |
| Files de messages | Webhooks, notifications | §4.1 |
| Outbox | Paiement et événement | §4.4 |
| Saga | Étapes de paiement et compensation | §4.5 |
| Idempotence | Clé sur les POST sensibles | §4.6 |
| Exactly-once, effet unique | Grand livre | §4.7 |
| Dead Letter Queue | Webhooks en échec | §4.8 |
| Transactions distribuées | Débit, crédit, réconciliation | §5.4 |
| Retries avec backoff | PSP instable | §6.2 |
| Rate limiting | Protection de l'API | §6.5 |
| Webhooks | Notifications du PSP | §7.6 |
| Gestion des secrets | Clés PSP, signatures | §11.3 |
| Multi-tenant | Comptes marchands | §11.4 |

### 7.5 Choix difficiles et pourquoi

1. **Exactly-once ou idempotence ?**

   Le « exactly-once » de bout en bout entre plusieurs systèmes est un mythe. On obtient un **effet unique** avec une clé d'idempotence et un grand livre qui rejette les doublons. Stripe documente ce comportement : une requête rejouée avec la même clé renvoie la réponse initiale, et des paramètres différents produisent une erreur [S26]. **Compromis** : il faut stocker les clés et les réponses, définir une durée de rétention, et gérer les conflits de paramètres.

2. **Le grand livre peut-il être à terme ?**

   Non pour le solde courant. Le grand livre est la source de vérité ; il doit être transactionnel et auditable. **Compromis** : les vues analytiques et les notifications peuvent être à terme, mais pas les écritures comptables.

3. **Faut-il limiter les requêtes ou laisser passer ?**

   Un paiement est critique : on ne veut pas perdre un client légitime à cause d'un rate limiter trop strict. Stripe décrit plusieurs limiteurs : requêtes par seconde, requêtes concurrentes, réservation de flotte, utilisation des workers [S24]. Le but est de protéger le service, pas de punir. **Compromis** : un limiteur trop strict perd du revenu ; trop laxiste, il laisse un incident saturer tout le monde.

4. **Comment migrer sans downtime ?**

   Stripe décrit quatre phases : double écriture, bascule des lectures, bascule des écritures, suppression de l'ancien [S25]. Le backfill se fait hors du chemin critique. **Compromis** : plusieurs déploiements, du code qui lit les deux formats, et une vérification continue. La migration est plus longue mais réversible.

5. **Comment réduire le périmètre PCI ?**

   Ne pas stocker le numéro de carte. Utiliser des champs hébergés par le PSP, des tokens, et un coffre. **Compromis** : on dépend du PSP et de son interface, mais on réduit fortement le risque et les obligations.

6. **Comment gérer les webhooks ?**

   Les webhooks peuvent arriver en retard, en double ou dans le désordre. Il faut vérifier la signature, dédupliquer par identifiant d'événement, et réconcilier. **Compromis** : un webhook perdu doit être rejoué ; un webhook en double ne doit pas débiter deux fois.

### 7.6 Reproduire sur la machine de labo

1. **Grand livre** : deux tables, débit et crédit, avec une transaction qui refuse un solde incohérent. Tester un double débit.
2. **Idempotence** : une table `idempotency_key` avec la réponse. Rejouer la même requête et vérifier qu'aucun second paiement n'est créé.
3. **Outbox** : écrire le paiement et l'événement dans la même transaction. Un worker publie l'événement. Couper le worker et vérifier la reprise.
4. **Webhook** : un faux PSP envoie deux fois le même événement. Vérifier la déduplication et la signature.
5. **Migration** : ajouter une colonne, double écriture, backfill, bascule des lectures. Mesurer le temps et le taux d'erreur.

**Critère de décision** : on ajoute une saga ou un broker seulement si le paiement touche plusieurs services. Un monolithe transactionnel avec outbox est plus simple et plus sûr au départ.

### 7.7 Sources

- **[S24]** Stripe, « Scaling your API with rate limiters », 30 mars 2017 : <https://stripe.com/blog/rate-limiters>.
- **[S25]** Stripe, « Online migrations at scale », 2 février 2017 : <https://stripe.com/blog/online-migrations>.
- **[S26]** Stripe, « Idempotent requests », documentation vivante, consultée le 01/12/2026, date non affichée : <https://stripe.com/docs/api/idempotent_requests>.
- **[S27]** Stripe, « Stripe's 2025 annual letter », consulté le 01/12/2026 : <https://stripe.com/annual-updates/2025>.
- **[S28]** Stripe, communiqué « Stripe publishes 2025 annual letter and announces tender offer... », 24 février 2026 : <https://stripe.com/newsroom/news/stripe-2025-update>.
- **[S29]** PCI Security Standards Council, page officielle, consultée le 01/12/2026 : <https://www.pcisecuritystandards.org/>.

---

## 8. Recherche

### 8.1 Exigences

**Fonctionnel**

- Recherche plein texte avec tolérance aux fautes.
- Synonymes, langues, accents.
- Facettes et filtres.
- Tri par pertinence, prix, popularité.
- Autocomplétion.
- Indexation des nouveaux documents.
- Personnalisation éventuelle.

**Non fonctionnel**

- La latence de recherche doit rester faible, même à très fort QPS.
- L'index doit pouvoir grandir sans réindexer tout le corpus.
- La pertinence se mesure sur un jeu de requêtes étiqueté.
- L'indexation est asynchrone : un document peut être visible avec un léger retard.
- Le système doit être multi-tenant sans fuite entre locataires.

**Ce qui casse en premier**

1. Le `LIKE '%mot%'` sur une grande table.
2. L'index unique si les documents changent souvent.
3. Le classement si l'on confond vitesse et pertinence.
4. Le multi-tenant si un locataire peut voir l'index d'un autre.

### 8.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Recherches Algolia sur le Cyber Weekend 2025 | 33,5 milliards | Black Friday à Cyber Monday | [S30] |
| Recherches Algolia en novembre 2025 | 184 milliards | +61,1 % sur un an | [S30] |
| Pic Algolia le Black Friday 2025 | 119 680 requêtes par seconde | +17 % sur un an | [S30] |
| Pic Algolia une semaine avant | 118 374 requêtes par seconde | presque le même niveau | [S30] |
| Recherches Algolia le Black Friday 2025 | 9,3 milliards | +40 % sur un an | [S30] |
| Recherches Algolia par an | plus de 1,75 billion | sur l'année | [S30] |
| Entreprises utilisant Algolia | plus de 18 000 | annonce 2025 | [S30] |
| Disponibilité Algolia pendant le pic | plus de 99,999 % | annonce 2025 | [S30] |
| Recherches Shopify pendant BFCM | billions of queries | infrastructure de recherche produit | [S33] |
| Gain de calcul de ranking Shopify | 48 % | moteur TurboDSL | [S33] |
| Version Lucene | 10.6.0 | annoncée le 29 octobre, année non affichée | [S31] |
| Dernière version OpenSearch visible | 3.10 | 17 novembre 2026 | [S32] |

**Ce que ces chiffres ne disent pas**

- Un QPS de 119 680 chez Algolia est un **pic global** sur une plateforme hébergée, pas le débit d'un seul index client.
- Les 33,5 milliards de recherches sur un week-end ne disent rien de la latence p99 ni de la qualité des résultats.
- Le gain de 48 % chez Shopify concerne le calcul des features de ranking, pas la latence de bout en bout.

### 8.3 Architecture simplifiée

```mermaid
flowchart LR
    U[Client] --> QS[Service de recherche]
    QS --> CACHE[(Cache de requêtes)]
    QS --> ENGINE[Moteur de recherche]
    ENGINE --> INV[(Index inversé)]
    ENGINE --> VEC[(Index vectoriel)]
    DB[(Base source)] --> CDC[CDC ou outbox]
    CDC --> IDX[Indexeur]
    IDX --> ENGINE
    RANK[Ranking et ML] --> QS
    LOG[Clics et requêtes] --> RANK
    QS --> SUG[Autocomplétion]
```

**Lecture du diagramme**

- La base source reste la vérité ; l'index est une copie spécialisée.
- Le CDC ou l'outbox alimente l'indexeur. On ne fait pas de double écriture fragile depuis le service métier.
- Le moteur combine un index inversé, pour les mots, et parfois un index vectoriel, pour le sens. Les deux peuvent être fusionnés.
- Le service de recherche applique les filtres, la pagination et le classement.
- Le cache de requêtes réduit la charge pour les requêtes très fréquentes, mais il doit être invalidé ou avoir un TTL court.
- Les clics et les requêtes alimentent l'évaluation de la pertinence.

### 8.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Recherche plein texte | Index inversé, analyse | `CATALOGUE.md` §2.12 |
| CDC | Alimentation de l'index | §2.16 |
| Cache-aside | Requêtes fréquentes | §3.1 |
| Stampede | Requête très demandée après expiration | §3.5 |
| Files de messages | Indexation asynchrone | §4.1 |
| Pagination | Résultats et curseurs | §7.7 |
| Microservices | Service de recherche séparé | §8.4 |
| RAG et vectoriel | Recherche sémantique | §10.4 |
| Observabilité | Latence, taux de clics, pertinence | §12.2 |

### 8.5 Choix difficiles et pourquoi

1. **Index inversé ou vectoriel ?**

   L'index inversé est précis sur les mots, rapide et explicable. Le vectoriel capture le sens mais peut être plus coûteux et moins prévisible. **Compromis** : la recherche hybride combine les deux, mais ajoute un modèle, un index et une fusion de scores. On commence par l'inversé, puis on mesure le manque de rappel.

2. **Quelle fraîcheur ?**

   Indexer en temps réel coûte cher. Indexer par lots est plus simple mais retarde la visibilité. **Compromis** : le CDC réduit le retard sans bloquer les écritures. Il faut mesurer le délai entre le commit et la recherche.

3. **Pertinence ou latence ?**

   Un modèle de ranking lourd améliore la pertinence mais ajoute de la latence. Une cascade « récupérer peu, classer, reranker » est souvent le bon compromis. **Compromis** : on ne peut pas optimiser les deux sans mesurer. Un moteur rapide mais non pertinent est un échec.

4. **Un index par locataire ou un index partagé ?**

   Un index par locataire isole mieux mais coûte plus cher et complique l'exploitation. Un index partagé avec un filtre de locataire est plus simple mais risque une fuite. **Compromis** : la sécurité et le coût sont les deux critères. On isole les gros locataires, on partage les petits avec des filtres stricts.

5. **Comment gérer l'autocomplétion ?**

   Un index de préfixes, un cache et un debounce suffisent souvent. Les suggestions personnalisées ajoutent de la complexité. **Compromis** : l'autocomplétion est très demandée et peut créer un pic. Il faut la limiter et la mettre en cache.

6. **Comment migrer un moteur de recherche ?**

   Double index, double écriture, comparaison de résultats, bascule progressive. **Compromis** : la migration est longue et coûteuse, mais elle évite une coupure. On mesure la pertinence avant et après.

### 8.6 Reproduire sur la machine de labo

1. **Baseline** : PostgreSQL avec `LIKE '%mot%'` sur 100 000 documents. Mesurer p95 et le nombre de lignes lues.
2. **Index inversé** : ajouter un index plein texte PostgreSQL ou un petit moteur, Meilisearch ou Typesense. Comparer la latence et la pertinence.
3. **Fraîcheur** : écrire un document, mesurer le délai avant qu'il soit recherchable.
4. **Cache** : ajouter un cache pour les requêtes fréquentes. Mesurer le taux de succès et la charge.
5. **Pertinence** : construire 50 requêtes avec les résultats attendus. Mesurer le rappel et la précision, pas seulement la latence.

**Critère de décision** : on ajoute un moteur de recherche séparé seulement si l'index de la base ne suffit plus ou si la pertinence l'exige. Un moteur rapide sans jeu d'évaluation est un placebo.

### 8.7 Sources

- **[S30]** Algolia, communiqué « Algolia, Powers 33.5 Billion Searches During Cyber Weekend 2025 », 3 décembre 2025 : <https://www.algolia.com/about/news/algolia-powers-33-5-billion-searches-during-cyber-weekend-2025>.
- **[S31]** Apache Lucene, page officielle, consultée le 01/12/2026 : <https://lucene.apache.org/>.
- **[S32]** OpenSearch Project Blog, index, consulté le 01/12/2026 ; dernier article visible daté du 25 novembre 2026 : <https://opensearch.org/blog/>.
- **[S33]** Shopify Engineering, « Building world-class product search at Shopify », 12 novembre 2025 : <https://shopify.engineering/world-class-product-search>.
- **[S34]** Elastic Blog, index, consulté le 01/12/2026 : <https://www.elastic.co/blog>.

---

## 9. Billetterie à forte demande

### 9.1 Exigences

**Fonctionnel**

- Catalogue d'événements et plan de salle.
- Inventaire des places et des catégories.
- Réservation temporaire, hold, avec expiration.
- Paiement et émission du billet.
- Anti-bot et vérification d'identité.
- Salle d'attente et file équitable.
- Remboursement et annulation.

**Non fonctionnel**

- Le pic est très court et très intense : il faut tenir l'ouverture des ventes.
- Deux acheteurs ne doivent pas obtenir la même place.
- La file doit être perçue comme équitable.
- Les bots ne doivent pas prendre tout le stock.
- Le système doit rester dégradé mais utilisable si une dépendance tombe.
- Toute vente doit être auditable.

**Ce qui casse en premier**

1. Le stock si le verrou n'est pas atomique.
2. L'entrée si le pic dépasse la capacité et que tout le monde arrive en même temps.
3. La file si elle n'est pas équitable ou si elle fuit.
4. Le paiement si les places sont bloquées trop longtemps.

### 9.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Visiteurs vérifiés dans une vente | 138 000 | une vente d'un artiste international | [S35] |
| Tentatives non fiables | 3,2 millions | en 3 h 30 | [S35] |
| Part du trafic non fiable | plus de 95 % | sur cette vente | [S35] |
| Requêtes refusées avec l'invite-only | 8,3 millions | sur 50+ ventes | [S35] |
| Réduction de charge annoncée | 95 % | sur cette vente | [S35] |
| Ouvertures d'un même lien par un scalpeur | 31 325 | une seule place en file | [S35] |
| Visiteurs quotidiens de Queue-it | plus de 100 millions | moyenne | [S36] |
| Économie de scaling base | 37 %+ | enquête 2026, 148 réponses | [S36] |
| Attente moyenne acceptée | 53 minutes | produit à stock limité | [S36] |
| Préférence pour une file avec information | 84 % | plutôt qu'un crash | [S36] |

**Ce que ces chiffres ne disent pas**

- Les 138 000 visiteurs vérifiés ne sont pas 138 000 acheteurs ; tout le monde n'achète pas.
- Les 3,2 millions de tentatives non fiables incluent des bots, des scalpeurs et des visiteurs non invités ; ce n'est pas un nombre d'utilisateurs uniques.
- Les 95 % de réduction de charge sont une mesure de la charge évitée sur le système du client, pas une garantie universelle.

### 9.3 Architecture simplifiée

```mermaid
flowchart LR
    U[Acheteur] --> EDGE[Edge et WAF]
    EDGE --> WR[Salle attente virtuelle]
    WR -->|jeton d'admission| TIX[Service billetterie]
    TIX --> INV[(Stock et places)]
    TIX --> LOCK[Verrou et réservation]
    LOCK --> INV
    TIX --> PAY[Paiement]
    PAY --> ORD[(Commandes)]
    TIX --> BOT[Anti-bot]
    WR --> Q[(File FIFO ou loterie)]
    ADMIN[Équipe événement] --> WR
    ORD --> AUDIT[(Audit)]
```

**Lecture du diagramme**

- La salle d'attente est un **contrôle d'admission**. Elle protège le système en aval et rend l'attente explicite.
- Le service billetterie ne voit que les visiteurs admis. Il peut donc dimensionner son débit.
- Le verrou de réservation est court : on réserve une place, on paie, puis on confirme ou on libère.
- Le paiement est un appel externe ; il ne doit pas tenir le verrou indéfiniment.
- L'anti-bot agit avant et pendant la file : IP de datacenter, CAPTCHA, liens uniques, vérification d'identité.
- La file peut être FIFO ou une loterie pour les ventes programmées. Les deux sont défendables ; il faut choisir et l'expliquer.

### 9.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Autoscaling | Services d'achat | `CATALOGUE.md` §1.5 |
| Partitionnement | Événements, places | §2.6 |
| Cache-aside | Catalogue, plan de salle | §3.1 |
| Files de messages | File d'attente, notifications | §4.1 |
| Idempotence | Paiement, réservation | §4.6 |
| Verrous distribués | Réservation d'une place | §5.3 |
| Rate limiting et load shedding | Admission | §6.5 |
| Dégradation | Mode dégradé si paiement lent | §6.6 |
| Chaos engineering | Tests de panne avant l'ouverture | §6.9 |
| WebSocket | Position dans la file | §7.4 |
| Multi-tenant | Plusieurs événements | §11.4 |
| Quota et fairness | Équité entre acheteurs | §A.12 |

### 9.5 Choix difficiles et pourquoi

1. **Augmenter la capacité ou mettre une salle d'attente ?**

   Un pic de quelques minutes ne justifie pas toujours une infrastructure dimensionnée pour le pic annuel. La salle d'attente est souvent moins chère et plus équitable. **Compromis** : la salle d'attente ajoute une étape, un risque de mauvaise configuration et une expérience d'attente. Elle doit être testée et expliquée.

2. **FIFO ou loterie ?**

   FIFO est simple et prévisible, mais favorise ceux qui arrivent tôt et les bots rapides. La loterie égalise les chances pour les ventes programmées. Queue-it décrit les deux : FIFO pour les pics, randomisation puis FIFO pour les ventes programmées [S36]. **Compromis** : la loterie est perçue comme plus juste par certains, moins prévisible par d'autres. Le choix est aussi un choix de communication.

3. **Combien de temps garder une place réservée ?**

   Trop court : le paiement échoue et l'acheteur perd sa place. Trop long : le stock est bloqué et les autres attendent. **Compromis** : un hold de quelques minutes, avec expiration et libération automatique. Il faut mesurer le taux de conversion et le taux d'expiration.

4. **Comment bloquer les bots ?**

   Multiplier les couches : analyse IP, CAPTCHA, empreinte d'appareil, liens uniques, vérification d'identité, invitation. **Compromis** : chaque couche ajoute de la friction et des faux positifs. Un client légitime bloqué est une vente perdue et un problème de réputation.

5. **Que faire si le paiement est lent ou indisponible ?**

   Garder la place un peu, proposer un autre moyen, ou libérer et la remettre en file. Il faut un mode dégradé explicite. **Compromis** : libérer trop vite frustre l'acheteur ; garder trop longtemps bloque le stock.

6. **Comment tester ?**

   Game days et tests de charge avant l'ouverture, avec des scénarios de panne. Shopify décrit cette préparation pour le BFCM [S2] ; la billetterie a la même exigence, en plus concentré. **Compromis** : tester à pleine échelle coûte cher et peut impacter la production. On teste par paliers, avec un blast radius contrôlé.

### 9.6 Reproduire sur la machine de labo

1. **Stock** : une table de places avec une contrainte d'unicité. Deux transactions réservent la même place. Vérifier qu'une seule gagne.
2. **Hold** : ajouter une colonne `expires_at`. Un worker libère les holds expirés. Mesurer le stock bloqué.
3. **Pic** : `k6` envoie 1 000 réservations simultanées. Mesurer p95, erreurs et surventes.
4. **File** : ajouter un jeton d'admission avec un débit maximal. Mesurer le temps d'attente et le débit en aval.
5. **Panne paiement** : `toxiproxy` ajoute de la latence au faux PSP. Mesurer les holds expirés et les places perdues.

**Critère de décision** : on ajoute une salle d'attente seulement si le système aval ne peut pas tenir le pic ou si l'équité est un objectif produit. Un verrou correct et un hold court sont les premières briques.

### 9.7 Sources

- **[S35]** Queue-it, « Behind-the-scenes of an onsale: How Queue-it blocked 8.3 million ticket bots », publié le 24 octobre 2023, mis à jour le 10 novembre 2025 : <https://queue-it.com/blog/behind-the-scenes-onsale/>.
- **[S36]** Queue-it, « Virtual waiting room », page consultée le 01/12/2026, date de publication non affichée : <https://queue-it.com/virtual-waiting-room/>.
- **[S37]** Booking.com Tech Blog, index, consulté le 01/12/2026 ; dernier article visible daté du 19 octobre 2026 : <https://blog.booking.com/>. Utilisé comme exemple de réservation à forte demande, pas comme source de chiffres de billetterie.

---

## 10. Réseau social et fil d'actualité

### 10.1 Exigences

**Fonctionnel**

- Profils et graphe social : amis, abonnements.
- Publications, photos, vidéos.
- Fil d'actualité personnalisé.
- Likes, commentaires, partages.
- Notifications.
- Recherche de personnes et de contenus.
- Confidentialité par audience.

**Non fonctionnel**

- Le graphe social est lu massivement et écrit moins souvent.
- Le fil doit être personnalisé pour chaque utilisateur.
- Le classement doit rester rapide malgré des milliers de signaux.
- Les médias sont volumineux et doivent être servis par un CDN.
- Les données personnelles et la confidentialité font partie du produit.
- Le système doit tenir des milliards d'utilisateurs et des pics d'actualité.

**Ce qui casse en premier**

1. Le graphe social si chaque lecture traverse plusieurs jointures.
2. Le fil si on le construit entièrement à la lecture pour chaque utilisateur.
3. Le cache si le fil personnalisé ne peut pas être partagé.
4. Le classement si les prédicteurs sont lents ou indisponibles.

### 10.2 Chiffres publics

| Chiffre | Valeur | Contexte | Source |
|---|---:|---|---|
| Personnes actives par jour dans la famille Meta | 3,43 milliards | moyenne mars 2025 | [S39] |
| Personnes dans le fil Facebook | plus de 2 milliards | article de 2021 | [S40] |
| Publications candidates par utilisateur | plus de 1 000 par jour en moyenne | article de 2021 | [S40] |
| Candidats après le premier passage | environ 500 | article de 2021 | [S40] |
| Lectures TAO | 1 milliard par seconde | article USENIX 2013 | [S41] |
| Écritures TAO | millions par seconde | article USENIX 2013 | [S41] |
| Données TAO | plusieurs pétaoctets | article USENIX 2013 | [S41] |
| Machines TAO | des milliers | article USENIX 2013 | [S41] |
| Requêtes Memcache chez Facebook | des milliards par seconde | article USENIX 2013 | [S42] |
| Objets en cache | des billions | article USENIX 2013 | [S42] |
| Utilisateurs servis | plus d'un milliard | article USENIX 2013 | [S42] |

**Ce que ces chiffres ne disent pas**

- Les chiffres TAO et Memcache datent de 2013. Ils montrent un ordre de grandeur et des principes, pas l'état actuel de Meta.
- 3,43 milliards de personnes actives par jour ne signifie pas 3,43 milliards de fils générés par seconde. Les lectures sont réparties dans le temps.
- « Environ 500 candidats » est une étape de l'algorithme décrit en 2021, pas une constante universelle.

### 10.3 Architecture simplifiée

```mermaid
flowchart LR
    U[Utilisateur] --> API[API fil]
    API --> AGG[Agrégateur de fil]
    AGG --> GRAPH[(Graphe social)]
    AGG --> POST[(Posts et objets)]
    AGG --> CAND[Candidats]
    CAND --> PRED[Prédicteurs ML]
    PRED --> RANK[Classement]
    RANK --> CACHE[(Cache de fil)]
    CACHE --> API
    POST --> MEDIA[(Stockage média)]
    POST --> SEARCH[(Index de recherche)]
    API --> NOTIF[Notifications]
```

**Lecture du diagramme**

- L'agrégateur collecte les candidats : publications d'amis, pages, groupes, contenus non vus.
- Le graphe social répond aux questions de relation et d'autorisation.
- Les prédicteurs calculent plusieurs probabilités : like, commentaire, partage, temps passé.
- Le classement combine ces scores. Il peut se faire en plusieurs passes pour réduire le coût.
- Le cache de fil est difficile à partager, car le fil est personnalisé. On cache des fragments ou des candidats, pas toujours le fil complet.
- Les médias passent par un stockage objet et un CDN. Le fil ne transporte que des références.

### 10.4 Patterns utilisés

| Pattern | Où il apparaît | Fiche |
|---|---|---|
| Réplicas de lecture | Graphe et posts | `CATALOGUE.md` §2.5 |
| Sharding | Graphe et données utilisateur | §2.7 |
| Bases NoSQL | Graphe, objets, cache | §2.11 |
| Recherche plein texte | Personnes et contenus | §2.12 |
| Cache-aside | Fragments de fil | §3.1 |
| Invalidation | Nouveaux posts, suppressions | §3.4 |
| Pub/sub | Fan-out et notifications | §4.2 |
| Streaming de logs | Événements et analytics | §4.3 |
| Microservices | Graphe, fil, classement | §8.4 |
| WebSocket | Notifications et présence | §9.1 |
| Observabilité | Latence du fil, taux de clics | §12.2 |
| Fan-out écriture et lecture | Diffusion des posts | §A.13 |

### 10.5 Choix difficiles et pourquoi

1. **Fan-out à l'écriture ou à la lecture ?**

   À l'écriture, on insère le post dans le fil de chaque abonné : lecture très rapide, mais une célébrité avec des millions d'abonnés crée un pic d'écriture. À la lecture, on assemble les posts des personnes suivies : écriture simple, mais lecture plus lourde. **Compromis** : un modèle hybride est souvent utilisé. On pousse les petits comptes à l'écriture et on tire les gros comptes à la lecture.

2. **Graphe spécialisé ou base relationnelle ?**

   TAO est un magasin spécialisé pour le graphe social, avec un ensemble fixe de requêtes. Il remplace memcache pour beaucoup de types de données et sert un milliard de lectures par seconde [S41]. Une base relationnelle est plus flexible mais plus coûteuse à cette échelle. **Compromis** : un magasin spécialisé est très efficace pour les requêtes prévues, mais moins flexible pour les requêtes ad hoc.

3. **Comment garder le cache cohérent ?**

   Un fil peut contenir des posts supprimés, des profils modifiés ou des autorisations changées. Une invalidation trop tardive affiche du contenu incorrect. **Compromis** : on accepte un petit retard sur les compteurs et les contenus publics, mais pas sur les autorisations. La confidentialité doit être vérifiée au moment de la lecture.

4. **Pourquoi plusieurs passes de classement ?**

   Scorer tous les posts avec un modèle lourd est trop coûteux. Meta décrit un premier passage léger qui garde environ 500 candidats, puis un passage principal et un passage contextuel pour la diversité [S40]. **Compromis** : plusieurs passes réduisent le coût mais peuvent rater un contenu pertinent exclu trop tôt.

5. **Comment personnaliser sans casser la vie privée ?**

   Le fil dépend de signaux personnels. On ne peut pas mettre en cache le fil complet pour tout le monde. **Compromis** : on cache des fragments et on vérifie les autorisations à la lecture. Le coût de la personnalisation est la principale raison pour laquelle le fil n'est pas un simple CDN.

6. **Comment servir les médias ?**

   Les photos et vidéos ne passent pas dans la base de posts. Elles vont dans un stockage objet et un CDN. **Compromis** : le CDN réduit la latence et la charge, mais ajoute une purge et une gestion de versions.

### 10.6 Reproduire sur la machine de labo

1. **Graphe** : PostgreSQL avec une table `follows`. Simuler 1 000 utilisateurs et 100 suivis chacun. Mesurer la requête de fil.
2. **Fan-out lecture** : construire le fil à la demande. Mesurer la latence quand un utilisateur suit 1 000 personnes.
3. **Cache** : mettre en cache les identifiants de posts par utilisateur. Mesurer le taux de succès et l'invalidation après un nouveau post.
4. **Fan-out écriture** : pousser les posts des petits comptes dans une table de fil. Comparer la latence de lecture.
5. **Classement** : un faux modèle de score sur 500 candidats. Mesurer le temps de classement et l'impact d'un modèle plus lourd.

**Critère de décision** : on ajoute un graphe spécialisé ou un système de fan-out seulement si la lecture du fil devient le goulot mesuré. Un fil chronologique avec un index peut suffire très longtemps.

### 10.7 Sources

- **[S39]** Meta, communiqué « Meta Reports First Quarter 2025 Results », 30 avril 2025 : <https://investor.atmeta.com/investor-news/press-release-details/2025/Meta-Reports-First-Quarter-2025-Results/default.aspx>.
- **[S40]** Engineering at Meta, « News Feed ranking, powered by machine learning », 26 janvier 2021 : <https://engineering.fb.com/2021/01/26/core-infra/news-feed-ranking/>.
- **[S41]** USENIX ATC 2013, « TAO: Facebook's Distributed Data Store for the Social Graph » : <https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson>.
- **[S42]** USENIX NSDI 2013, « Scaling Memcache at Facebook » : <https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala>.
- **[S43]** Engineering at Meta, index, consulté le 01/12/2026 : <https://engineering.fb.com/>.

---

## 11. Synthèse : quel goulot force quelle brique

| Cas | Goulot mesuré | Plus petite brique | Brique suivante | Signal qu'on va trop loin |
|---|---|---|---|---|
| E-commerce | Lectures base et index | Index + cache | Réplicas, partition, file | La base n'est plus le goulot, mais le checkout reste lent |
| VTC | Recherche de proximité et matching | Index géospatial + cache | Shard par ville, load-aware placement | Le host le plus chaud n'est plus le facteur limitant |
| Streaming | Bande passante d'origine | Cache local ou CDN | Appliances, multi-CDN | Le coût de distribution dépasse le budget sans gain de qualité |
| Visioconférence | Serveur média et perte | SFU + UDP | Multi-zone, TURN | La latence réseau domine, pas le serveur |
| Chat | Hot partition et lectures | Bonne clé + coalescing | Data services, ScyllaDB | La base n'est plus chaude, mais la complexité explose |
| ML | Mémoire GPU et queue | Batching continu + KV paginé | Routage de modèles, cache sémantique | Le GPU n'est plus saturé, mais la qualité baisse |
| Paiements | Doublons et cohérence | Transaction + idempotence | Outbox, saga, réconciliation | Le grand livre reste la source de vérité |
| Recherche | Index et pertinence | Index inversé + CDC | Hybride, vectoriel, reranking | Le rappel ne progresse plus, la latence si |
| Billetterie | Pic et inventaire | Verrou court + hold | Salle d'attente, anti-bot | Le système aval tient, l'expérience se dégrade |
| Réseau social | Fan-out et classement | Cache de fil + fan-out hybride | Graphe spécialisé, prédicteurs | Le fil est rapide, mais la confidentialité ou la qualité casse |

**Lecture de la colonne « signal qu'on va trop loin »** : une brique n'est pas un trophée. Si elle ne déplace plus le goulot, elle ajoute de la complexité sans bénéfice. C'est le moment de s'arrêter, de documenter la marge et de re-mesurer.

---

## 12. Ce que ces cas ne prouvent pas

- **Les descriptions publiques sont simplifiées.** Elles omettent souvent les pannes, les outils internes, les coûts, les équipes et les compromis politiques. Un schéma de blog n'est pas un schéma de production.
- **Les chiffres sont des ordres de grandeur d'entreprise.** Un pic global ne dit rien de la latence d'une requête utilisateur. Un volume annuel ne dit rien du débit d'un service.
- **Les blogs d'ingénierie sont aussi de la communication.** Les détails techniques sont utiles ; les conclusions « nous avons résolu le problème » doivent être lues avec recul.
- **Une architecture n'est pas un benchmark.** Copier H3, Kafka ou un SFU ne garantit pas la performance. Le contexte, les données et la charge comptent plus que l'outil.
- **La machine de labo partagée n'est pas une réplique d'Amazon.** Les mesures locales servent à comprendre les mécanismes, pas à prouver qu'on peut tenir un Prime Day.
- **Aucun lien GitHub n'est cité ici.** Les dépôts, leurs étoiles et leur dernier commit sont dans `SOURCES.md` §3. Ce document reste sur les blogs, les conférences, les RFC et les documents officiels.

---

## 13. Plan de mesure sur la machine de labo

Ce plan n'est pas exécuté maintenant. Il décrit ce qu'il faudrait faire plus tard, dans une fenêtre creuse, avec des limites et sans impacter les sites voisins.

| Étape | Projet | Mesure principale | Brique testée | Critère d'arrêt |
|---|---|---|---|---|
| 1 | API CRUD + PostgreSQL | p50, p95, p99, débit, CPU, connexions | Baseline | Le goulot est identifié |
| 2 | Catalogue ou recherche | Temps de requête, pages lues | Index | La latence baisse sans écrire plus vite |
| 3 | Fiches produit | Taux de succès cache, charge base | Cache + TTL | Le cache réduit la charge sans lectures fausses |
| 4 | Commande ou réservation | Doublons, surventes, latence | Transaction + idempotence | Aucun doublon, aucune survente |
| 5 | Email ou fulfillment | Âge du plus vieux message | File + outbox | La requête n'attend plus la tâche lente |
| 6 | Géolocalisation | Candidats lus, résultats manqués | PostGIS ou H3 | Le rayon est correct et la latence tient |
| 7 | Recherche | Rappel, précision, p95 | Index inversé + CDC | La pertinence est mesurée, pas devinée |
| 8 | Chat | Hot partition, requêtes base | Clé de partition + coalescing | La hot partition ne bloque plus le cluster |
| 9 | Visio | Latence, perte, bande passante | SFU + UDP | Le nombre de participants cible tient |
| 10 | ML | Temps premier token, tokens/s, file | Ordonnanceur + faux modèle | La file reste bornée |

**Règles** :

- Une seule variable à la fois. Si on ajoute index + cache + réplica, on ne sait pas ce qui a marché.
- Toujours noter la version du code, la taille des données, la charge, la machine et l'heure.
- Surveiller l'impact sur les sites voisins. Un test de charge qui sature la machine de labo partagée est un incident.
- Arrêter au premier signe de dégradation. Le but est d'apprendre, pas de battre un record.

---

## 14. Journal de vérification des liens

Tous les liens ci-dessous ont été ouverts avec `webfetch` le 1er décembre 2026. `200` signifie que la page a répondu. `403` et `429` signifient que la page a bloqué la vérification ; dans ce cas, le chiffre n'est pas utilisé comme preuve principale.

| Code | Source | URL | Type | Statut | Note |
|---|---|---|---|---|---|
| S1 | Amazon Builders' Library | <https://aws.amazon.com/builders-library/> | Blog d'ingénierie | 200 | Dates de publication non affichées |
| S2 | Shopify Engineering, BFCM 2025 | <https://shopify.engineering/bfcm-readiness-2025> | Blog d'ingénierie | 200 | 20 novembre 2025 |
| S3 | Shopify, résultats BFCM 2025 | <https://www.shopify.com/investors/press-releases/shopify-merchants-achieve-record-breaking-14-6-billion-in-black-friday-cyber-monday-sales> | Communiqué officiel | 200 | 2 décembre 2025 |
| S4 | Amazon, Prime Day 2025 | <https://press.aboutamazon.com/2025/7/amazon-prime-day-2025-delivers-record-sales-and-savings-in-expanded-four-day-shopping-event> | Communiqué officiel | 200 | 12 juillet 2025 |
| S5 | Uber, H3 | <https://www.uber.com/blog/h3/> | Blog d'ingénierie | 200 | 27 juin 2018 |
| S6 | Uber, Shard Manager | <https://www.uber.com/blog/introducing-shard-manager/> | Blog d'ingénierie | 200 | 11 novembre 2026 |
| S7 | Uber, DOMA | <https://www.uber.com/blog/microservice-architecture/> | Blog d'ingénierie | 200 | 23 juillet 2020 |
| S8 | Uber, résultats T3 2025 | <https://investor.uber.com/news-events/news/press-release-details/2025/Uber-Announces-Results-for-Third-Quarter-2025/> | Document investisseurs | 403 | **Non vérifié directement** ; chiffres non utilisés comme preuve principale |
| S9 | Netflix Open Connect | <https://openconnect.netflix.com/en/> | Page officielle | 200 | Date de publication non affichée |
| S10 | Netflix, lettre T4 2025 | <https://s22.q4cdn.com/959853165/files/doc_financials/2025/q4/FINAL-Q4-25-Shareholder-Letter.pdf> | PDF investisseurs | PDF 200 | Texte non extrait localement ; chiffres recoupés avec l'extrait indexé |
| S11 | RFC 8216, HLS | <https://www.rfc-editor.org/rfc/rfc8216.html> | RFC | 200 | Août 2017 |
| S12 | DASH Industry Forum | <https://dashif.org/> | Page officielle | 200 | Copyright 2012-2024 |
| S13 | WebRTC | <https://webrtc.org/> | Page officielle | 200 | Date de publication non affichée |
| S14 | RFC 8825, WebRTC overview | <https://www.rfc-editor.org/rfc/rfc8825.html> | RFC | 200 | Janvier 2021 |
| S15 | Zoom, BCDR whitepaper | <https://library.zoom.com/admin-corner/architecture-and-design/bcdr-whitepaper> | Documentation officielle | 200 | Date de publication non affichée |
| S16 | RFC 6455, WebSocket | <https://www.rfc-editor.org/rfc/rfc6455.html> | RFC | 200 | Décembre 2011 |
| S17 | Discord, trillions of messages | <https://discord.com/blog/how-discord-stores-trillions-of-messages> | Blog d'ingénierie | 200 | 6 mars 2023 |
| S18 | Discord, billions of messages | <https://discord.com/blog/how-discord-stores-billions-of-messages> | Blog d'ingénierie | 200 | 13 janvier 2017 |
| S19 | Slack, Flannel | <https://slack.engineering/flannel-an-application-level-edge-cache-to-make-slack-scale/> | Blog d'ingénierie | 200 | 31 mai 2017, mis à jour le 26 juin 2020 |
| S20 | vLLM, PagedAttention | <https://blog.vllm.ai/2023/06/20/vllm.html> | Blog d'ingénierie | 200 | 20 juin 2023 |
| S21 | Anyscale, continuous batching | <https://www.anyscale.com/blog/continuous-batching-llm-inference> | Blog d'ingénierie | 200 | 22 juin 2023 |
| S22 | OpenAI, Kubernetes 7 500 nœuds | <https://openai.com/index/scaling-kubernetes-to-7500-nodes/> | Blog d'ingénierie | 200 | 25 janvier 2021 |
| S23 | Anthropic Engineering | <https://www.anthropic.com/engineering> | Blog d'ingénierie | 200 | Dernier article visible le 25 novembre 2026 |
| S24 | Stripe, rate limiters | <https://stripe.com/blog/rate-limiters> | Blog d'ingénierie | 200 | 30 mars 2017 |
| S25 | Stripe, online migrations | <https://stripe.com/blog/online-migrations> | Blog d'ingénierie | 200 | 2 février 2017 |
| S26 | Stripe, idempotent requests | <https://stripe.com/docs/api/idempotent_requests> | Documentation officielle | 200 | Documentation vivante, date non affichée |
| S27 | Stripe, lettre annuelle 2025 | <https://stripe.com/annual-updates/2025> | Document officiel | 200 | Contenu tronqué par l'outil ; chiffres recoupés avec S28 |
| S28 | Stripe, communiqué 2025 | <https://stripe.com/newsroom/news/stripe-2025-update> | Communiqué officiel | 200 | 24 février 2026 |
| S29 | PCI Security Standards Council | <https://www.pcisecuritystandards.org/> | Organisme officiel | 200 | Page courante |
| S30 | Algolia, Cyber Weekend 2025 | <https://www.algolia.com/about/news/algolia-powers-33-5-billion-searches-during-cyber-weekend-2025> | Communiqué officiel | 200 | 3 décembre 2025 |
| S31 | Apache Lucene | <https://lucene.apache.org/> | Page officielle | 200 | Version 10.6.0 annoncée le 29 octobre, année non affichée |
| S32 | OpenSearch Blog | <https://opensearch.org/blog/> | Blog d'ingénierie | 200 | Dernier article visible le 25 novembre 2026 |
| S33 | Shopify, product search | <https://shopify.engineering/world-class-product-search> | Blog d'ingénierie | 200 | 12 novembre 2025 |
| S34 | Elastic Blog | <https://www.elastic.co/blog> | Blog d'ingénierie | 200 | Page 2026 |
| S35 | Queue-it, onsale data | <https://queue-it.com/blog/behind-the-scenes-onsale/> | Blog d'entreprise | 200 | Publié le 24 octobre 2023, mis à jour le 10 novembre 2025 |
| S36 | Queue-it, virtual waiting room | <https://queue-it.com/virtual-waiting-room/> | Page officielle | 200 | Date de publication non affichée |
| S37 | Booking.com Tech Blog | <https://blog.booking.com/> | Blog d'ingénierie | 200 | Dernier article visible le 19 octobre 2026 |
| S39 | Meta, résultats T1 2025 | <https://investor.atmeta.com/investor-news/press-release-details/2025/Meta-Reports-First-Quarter-2025-Results/default.aspx> | Document investisseurs | 200 | 30 avril 2025 |
| S40 | Meta, News Feed ranking | <https://engineering.fb.com/2021/01/26/core-infra/news-feed-ranking/> | Blog d'ingénierie | 200 | 26 janvier 2021 |
| S41 | USENIX ATC 2013, TAO | <https://www.usenix.org/conference/atc13/technical-sessions/presentation/bronson> | Conférence | 200 | 2013 |
| S42 | USENIX NSDI 2013, Memcache | <https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala> | Conférence | 200 | 2013 |
| S43 | Engineering at Meta | <https://engineering.fb.com/> | Blog d'ingénierie | 200 | Page 2026 |

**Liens non retenus** : la page investisseurs d'Uber (S8) a renvoyé 403 ; la page T3 2025 de Meta a renvoyé 429 lors d'un essai, mais la page T1 2025 (S39) a répondu 200 et fournit le chiffre utilisé. Aucun chiffre d'un lien bloqué n'est utilisé comme preuve principale. Le code S38 n'est pas utilisé ; la numérotation suit l'ordre de rédaction.

---

## 15. Sources non vérifiées et limites

- **Uber T3 2025 (S8)** : HTTP 403. Les 3,5 milliards de trajets et 189 millions de MAPC sont donc marqués **non vérifiés** et ne servent pas de preuve principale. Les chiffres d'ingénierie vérifiés (H3, Shard Manager, DOMA) suffisent pour comprendre les patterns.
- **Netflix T4 2025 (S10)** : le PDF est accessible, mais `webfetch` n'a pas extrait son texte. Les chiffres ont été recoupés avec l'extrait texte indexé du même PDF. Si tu dois publier ces chiffres, rouvre le PDF et vérifie la page exacte.
- **Stripe 2025 (S27)** : la page a répondu 200 mais son contenu a été tronqué par l'outil. Les chiffres ont été recoupés avec le communiqué S28, qui est plus court et daté.
- **Dates non affichées** : Amazon Builders' Library, Netflix Open Connect, WebRTC, Zoom BCDR, DASH-IF, Stripe idempotent requests, Queue-it virtual waiting room. Ce n'est pas une invention : la page ne montre pas la date.
- **Yango** : aucun blog d'ingénierie officiel équivalent n'a été vérifié. Le cas est documenté avec Uber et le titre indique une catégorie de produit.
- **Aucun lien GitHub** : les dépôts de référence sont dans `SOURCES.md` §3, avec étoiles et dernier commit vérifiés. Ce document ne les duplique pas.
- **Les chiffres publics ne sont pas des SLO** : un pic de requêtes ou un volume annuel ne garantit pas une latence. Les cibles de performance doivent être mesurées sur ton système, avec ta charge et tes données.

---

## 16. Le mot de la fin

Les grands systèmes ne sont pas des catalogues de briques. Ce sont des réponses à des pressions : un pic, une lecture aléatoire, un fan-out, une mémoire GPU, un verrou, une panne. La bonne question n'est jamais « quelle brique utilise Amazon ? », mais « quel problème mesure-t-on, et quelle est la plus petite brique qui le règle ? ».

Choisis un cas. Prends une exigence. Mesure la version simple. Trouve le goulot. Ajoute une brique. Mesure de nouveau. Alors, et seulement alors, tu auras appris quelque chose que le schéma ne pouvait pas t'apprendre.

