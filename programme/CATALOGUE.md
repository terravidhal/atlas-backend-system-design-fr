# Atlas des patterns et techniques — architecture backend, du petit serveur au très grand système

> **But** : devenir senior en sachant **pourquoi** chaque brique existe, **quel problème mesuré** elle règle, **ce qu'elle coûte**, et **quand elle est une mauvaise idée**.
>
> **Méthode imposée** : partir simple, **mesurer**, trouver le goulot, ajouter **la plus petite brique** qui le règle, mesurer de nouveau. Aucune brique ne « tombe du ciel ».
>
> **Périmètre** : backend, du CRUD sur une machine de labo jusqu'aux architectures d'Amazon, Uber, Netflix, Zoom, Discord, WhatsApp, d'un assistant conversationnel, d'un système de paiement, de recherche ou de billetterie.
>
> **Sources** : chaque fiche renvoie à `SOURCES.md`, qui contient les liens, dates, éditions, étoiles et derniers commits vérifiés (vérification du 1er décembre 2026). Ce catalogue n'ajoute **aucun lien externe** : il ne cite que des sources déjà présentes dans `SOURCES.md`. Aucun titre, auteur, édition, lien ni chiffre n'est inventé ici. Quand une source manque, c'est écrit **non vérifié** ou **non couvert par SOURCES.md**.
>
> **Machine de labo** : 8 cœurs, 23 Go de RAM, environ 120 Go de disque libres, **partagée avec des sites en production**. Ce document ne fait qu'écrire : rien n'est installé, aucun test de charge n'est lancé.

---

## 1. Comment lire ce catalogue

### 1.1 Une fiche = six questions

Chaque pattern est décrit avec la même grille :

1. **Problème** : quel symptôme mesuré justifie la brique.
2. **Fonctionnement** : le mécanisme, en français simple.
3. **Compromis** : ce qu'on paie en complexité, latence, coût ou cohérence.
4. **Quand ne pas l'utiliser** : les cas où elle dégrade le système.
5. **Source** : un renvoi à `SOURCES.md` (code `S-…`, section, entrée).
6. **Simuler et mesurer** : le protocole sur la machine de labo, les métriques et le seuil de décision.

Une brique ne s'ajoute que si la mesure précédente montre un goulot. La fiche sert à choisir la **plus petite** brique qui traite ce goulot, pas à tout empiler.

### 1.2 La boucle de mesure

```mermaid
flowchart TD
    A["1. Définir une charge réaliste<br/>utilisateurs, requêtes, taille des données"] --> B["2. Mesurer une base<br/>latence p50/p95/p99, débit, erreurs, saturation"]
    B --> C{"3. Où est le goulot ?<br/>CPU, mémoire, disque, réseau, base, file, verrou"}
    C -->|CPU| D["Ajouter workers, cache ou horizontal"]
    C -->|Base| E["Index, plan, pool, réplica, partition"]
    C -->|File| F["Découpler, backpressure, DLQ"]
    C -->|Latence réseau| G["Cache, CDN, timeout, retry"]
    C -->|Aucun| H["Ne rien ajouter.<br/>Documenter la marge."]
    D --> I["4. Re-mesurer<br/>même charge, mêmes métriques"]
    E --> I
    F --> I
    G --> I
    H --> I
    I --> C
```

**Règles de mesure** :

- Toujours noter la **version du code**, la **taille des données**, la **charge**, la **machine** et le **moment**.
- Une mesure sans **p50, p95, p99**, **taux d'erreur** et **saturation** est incomplète.
- Un test de charge qui sature la machine de labo partagée est un incident. Isoler avec des limites, choisir une plage creuse, prévenir, et arrêter au premier signe d'impact sur les sites voisins.
- Comparer **une seule variable à la fois**. Si on ajoute index + cache + réplica, on ne sait pas ce qui a marché.

### 1.3 Les trois niveaux de preuve

| Niveau | Ce qu'on peut affirmer | Exemple |
|---|---|---|
| **Mesuré** | Un chiffre observé sur cette machine de labo, à une date et sous une charge données | « p95 passe de X à Y avec cet index » |
| **Documenté** | Un fait lu dans une source vérifiée de `SOURCES.md` | « DDIA décrit le partitionnement par plage » |
| **Hypothèse** | Une attente non encore mesurée | « Le cache devrait réduire la charge base » |

Une décision d'architecture doit citer au moins une mesure ou une source documentée. Une hypothèse se transforme en mesure avant de devenir une règle.

### 1.4 Carte des familles

```mermaid
flowchart LR
    F1["1. Passage à l'échelle"] --> F2["2. Données"]
    F2 --> F3["3. Cache"]
    F3 --> F4["4. Messagerie et asynchrone"]
    F4 --> F5["5. Cohérence"]
    F5 --> F6["6. Résilience"]
    F6 --> F7["7. API"]
    F7 --> F8["8. Architecture"]
    F8 --> F9["9. Temps réel"]
    F9 --> F10["10. ML"]
    F10 --> F11["11. Sécurité"]
    F11 --> F12["12. Observabilité"]
    F12 --> F13["13. Déploiement"]

    F0["Fil rouge :<br/>mesurer → goulot →<br/>plus petite brique → mesurer"] -.-> F1
    F0 -.-> F8
    F0 -.-> F13
```

Les familles ne sont pas des étapes obligatoires. Un projet peut rester un **monolithe modulaire** avec un cache et de bonnes métriques. La complexité ne se justifie que par un goulot observé.

### 1.5 Codes de sources

Les fiches renvoient à ces codes. Le détail (lien, édition, date, vérification) est dans `SOURCES.md`.

| Code | Source | Où dans `SOURCES.md` |
|---|---|---|
| `S-FSA` | *Fundamentals of Software Architecture* | §1.1 |
| `S-SAHP` | *Software Architecture: The Hard Parts* | §1.1 |
| `S-SAP4` | *Software Architecture in Practice*, 4e éd. | §1.1 |
| `S-CA` | *Clean Architecture* | §1.1 |
| `S-LDDD` | *Learning Domain-Driven Design* | §1.1 |
| `S-DDD` | *Domain-Driven Design* (Evans) | §1.1 |
| `S-M2M` | *Monolith to Microservices* | §1.1 |
| `S-BM2` | *Building Microservices*, 2e éd. | §1.1 |
| `S-MP` | *Microservices Patterns* | §1.1 |
| `S-DDIA` | *Designing Data-Intensive Applications*, 2e éd. | §1.2 |
| `S-DBI` | *Database Internals* | §1.2 |
| `S-DDS` | *Designing Distributed Systems* | §1.2 |
| `S-UDS` | *Understanding Distributed Systems*, 2e éd. | §1.2 |
| `S-SS` | *Streaming Systems* | §1.2 |
| `S-SRE` | *Site Reliability Engineering* | §1.3 |
| `S-SREW` | *The Site Reliability Workbook* | §1.3 |
| `S-BSRS` | *Building Secure and Reliable Systems* | §1.3 |
| `S-RI2` | *Release It!*, 2e éd. | §1.3 |
| `S-CE` | *Chaos Engineering* | §1.3 |
| `S-SP2` | *Systems Performance*, 2e éd. | §1.4 |
| `S-BPF` | *BPF Performance Tools* | §1.4 |
| `S-HPBN` | *High Performance Browser Networking* | §1.4 |
| `S-SE3` | *Security Engineering*, 3e éd. | §1.5 |
| `S-TM` | *Threat Modeling: Designing for Security* | §1.5 |
| `S-SDI1` | *System Design Interview*, vol. 1 | §1.6 |
| `S-SDI2` | *System Design Interview*, vol. 2 | §1.6 |
| `S-MLS` | *Machine Learning System Design Interview* | §1.6 |
| `S-AMZ` | Amazon Builders' Library | §2.1 |
| `S-SHOP` | Shopify Engineering | §2.1 |
| `S-EBAY` | eBay Tech Blog | §2.1 |
| `S-ZALANDO` | Zalando Engineering | §2.1 |
| `S-BOOKING` | Booking.com Tech Blog | §2.1 |
| `S-QUEUEIT` | Queue-it Blog | §2.1 |
| `S-SEATGEEK` | SeatGeek — ChairNerd | §2.1 |
| `S-UBER` | Uber Engineering | §2.2 |
| `S-H3` | Uber — H3 | §2.2 |
| `S-GRAB` | Grab Tech | §2.2 |
| `S-S2` | S2 Geometry | §2.2 |
| `S-POSTGIS` | PostGIS docs | §2.2 |
| `S-NETFLIX-OC` | Netflix Open Connect | §2.3 |
| `S-NETFLIX` | Netflix Tech Blog | §2.3 |
| `S-DASHIF` | DASH Industry Forum | §2.3 |
| `S-RFC8216` | RFC 8216 (HLS) | §2.3 |
| `S-SPOTIFY` | Spotify Engineering | §2.3 |
| `S-WEBRTC` | WebRTC | §2.4 |
| `S-RFC8825` | RFC 8825 (WebRTC overview) | §2.4 |
| `S-RFC8826` | RFC 8826 (WebRTC security) | §2.4 |
| `S-RFC6455` | RFC 6455 (WebSocket) | §2.4 |
| `S-RFC9000` | RFC 9000 (QUIC) | §2.4 |
| `S-LIVEKIT` | LiveKit | §2.4 |
| `S-JITSI` | Jitsi | §2.4 |
| `S-DISCORD-B` | Discord — billions of messages | §2.5 |
| `S-DISCORD-T` | Discord — trillions of messages | §2.5 |
| `S-SLACK` | Slack — Flannel | §2.5 |
| `S-SIGNAL` | Signal Blog | §2.5 |
| `S-MATRIX` | Matrix Blog | §2.5 |
| `S-VLLM` | vLLM Blog | §2.6 |
| `S-PAGED` | PagedAttention (arXiv) | §2.6 |
| `S-ANYSCALE` | Anyscale — continuous batching | §2.6 |
| `S-ANTHROPIC` | Anthropic Engineering | §2.6 |
| `S-OPENAI-K8S` | OpenAI — Kubernetes à 7 500 nœuds | §2.6 |
| `S-HF` | Hugging Face Blog | §2.6 |
| `S-STRIPE-RL` | Stripe — rate limiters | §2.7 |
| `S-STRIPE-MIG` | Stripe — online migrations | §2.7 |
| `S-STRIPE-IDEM` | Stripe — idempotent requests | §2.7 |
| `S-PCI` | PCI Security Standards Council | §2.7 |
| `S-ELASTIC` | Elastic Blog | §2.8 |
| `S-OPENSEARCH` | OpenSearch Blog | §2.8 |
| `S-ALGOLIA` | Algolia Engineering | §2.8 |
| `S-LUCENE` | Apache Lucene | §2.8 |
| `S-KAFKA` | dépôt `apache/kafka` | §3.6 |
| `S-NATS` | dépôt `nats-io/nats-server` | §3.6 |
| `S-ETCD` | dépôt `etcd-io/etcd` | §3.6 |
| `S-REDIS` | dépôt `redis/redis` | §3.6 |
| `S-VALKEY` | dépôt `valkey-io/valkey` | §3.6 |
| `S-VITESS` | dépôt `vitessio/vitess` | §3.6 |
| `S-COCKROACH` | dépôt `cockroachdb/cockroach` | §3.6 |
| `S-TIDB` | dépôt `pingcap/tidb` | §3.6 |
| `S-MINIO` | dépôt `minio/minio` | §3.6 |
| `S-LOCALSTACK` | dépôt `localstack/localstack` | §3.6 |
| `S-DEBEZIUM` | dépôt `debezium/debezium` | §3.6 |
| `S-REDPANDA` | dépôt `redpanda-data/redpanda` | §3.6 |
| `S-ES` | dépôt `elastic/elasticsearch` | §3.7 |
| `S-OS` | dépôt `opensearch-project/OpenSearch` | §3.7 |
| `S-MEILI` | dépôt `meilisearch/meilisearch` | §3.7 |
| `S-TYPESENSE` | dépôt `typesense/typesense` | §3.7 |
| `S-K6` | dépôt `grafana/k6` | §3.8 |
| `S-ARTILLERY` | dépôt `artilleryio/artillery` | §3.8 |
| `S-PROM` | dépôt `prometheus/prometheus` | §3.8 |
| `S-OTEL` | dépôt `open-telemetry/opentelemetry-js` | §3.8 |
| `S-JAEGER` | dépôt `jaegertracing/jaeger` | §3.8 |
| `S-CHAOS-MESH` | dépôt `chaos-mesh/chaos-mesh` | §3.8 |
| `S-LITMUS` | dépôt `litmuschaos/litmus` | §3.8 |
| `S-TOXIPROXY` | dépôt `Shopify/toxiproxy` | §3.8 |
| `S-TESTCONTAINERS` | dépôt `testcontainers/testcontainers-node` | §3.8 |
| `S-K3S` | dépôt `k3s-io/k3s` | §3.9 |
| `S-KIND` | dépôt `kubernetes-sigs/kind` | §3.9 |
| `S-ARGOCD` | dépôt `argoproj/argo-cd` | §3.9 |
| `S-KNATIVE` | dépôt `knative/serving` | §3.9 |
| `S-OPENFAAS` | dépôt `openfaas/faas` | §3.9 |
| `S-DAPR` | dépôt `dapr/dapr` | §3.9 |
| `S-TEMPORAL` | dépôt `temporalio/temporal` | §3.9 |
| `S-TRAEFIK` | dépôt `traefik/traefik` | §3.10 |
| `S-ENVOY` | dépôt `envoyproxy/envoy` | §3.10 |
| `S-KONG` | dépôt `Kong/kong` | §3.10 |
| `S-APISIX` | dépôt `apache/apisix` | §3.10 |
| `S-WIREMOCK` | dépôt `wiremock/wiremock` | §3.10 |
| `S-NEST` | dépôt `nestjs/nest` | §3.2 |
| `S-NEST-CQRS` | dépôt `nestjs/cqrs` | §3.2 |
| `S-BITLOOPS` | dépôt `bitloops/ddd-hexagonal-cqrs-es-eda` | §3.2 |
| `S-KYHSA93` | dépôt `kyhsa93/nestjs-rest-cqrs-example` | §3.2 |
| `S-H3-REPO` | dépôt `uber/h3` | §3.3 |
| `S-PION` | dépôt `pion/webrtc` | §3.4 |
| `S-LIVEKIT-REPO` | dépôt `livekit/livekit` | §3.4 |
| `S-JITSI-REPO` | dépôt `jitsi/jitsi-meet` | §3.4 |
| `S-MEDIASOUP` | dépôt `versatica/mediasoup` | §3.4 |
| `S-VLLM-REPO` | dépôt `vllm-project/vllm` | §3.5 |
| `S-RAY` | dépôt `ray-project/ray` | §3.5 |
| `S-MIT` | MIT 6.5840 — Distributed Systems | §4.2 |
| `S-CAMBRIDGE` | Cambridge — Concurrent and Distributed Systems | §4.2 |
| `S-12FACTOR` | The Twelve-Factor App | §4.3 |
| `S-FOWLER-MICRO` | Martin Fowler — Microservices | §4.3 |
| `S-FOWLER-BC` | Martin Fowler — Bounded Context | §4.3 |
| `S-MSIO` | microservices.io — Pattern language | §4.3 |
| `S-AIP` | Google API Improvement Proposals | §4.3 |
| `S-ZALANDO-API` | Zalando RESTful API and Event Guidelines | §4.3 |
| `S-RFC9457` | RFC 9457 (Problem Details) | §4.3 |
| `S-CHAOS-PRINCIPLES` | Principles of Chaos Engineering | §4.3 |
| `S-OWASP-ASVS` | OWASP ASVS | §4.4 |
| `S-OWASP-T10` | OWASP Top 10 | §4.4 |
| `S-OWASP-CS` | OWASP Cheat Sheet Series | §4.4 |
| `S-GRPC` | gRPC docs | §4.5 |
| `S-K8S` | Kubernetes docs | §4.5 |
| `S-POSTGRES` | PostgreSQL docs | §4.5 |
| `S-KAFKA-DOC` | Apache Kafka docs | §4.5 |
| `S-OTEL-DOC` | OpenTelemetry docs | §4.5 |
| `S-PROM-DOC` | Prometheus docs | §4.5 |
| `S-K6-DOC` | Grafana k6 docs | §4.5 |
| `S-CNCF` | CNCF Landscape | §4.5 |
| `S-TS` | TypeScript Handbook | §4.5 |
| `S-NODE` | Node.js Docs | §4.5 |
| `S-DEVMAXX` | Devmaxx | §4.1 |
| `S-ROADMAP` | roadmap.sh | §4.1 |
| `S-BYTEBYTEGO` | ByteByteGo | §4.1 |

**Règle de renvoi** : un code seul veut dire « la source couvre le concept ». Un code suivi de « couverture partielle » veut dire que la source parle du problème sans détailler ce pattern. Si aucune source vérifiée ne couvre le pattern, la fiche le dit et renvoie à la source la plus proche.

---

## 2. Famille 1 — Passage à l'échelle

**Question de la famille** : quand une seule machine ne suffit plus, que faut-il ajouter en premier ?

```mermaid
flowchart LR
    V["Charge monte"] --> C{"Le goulot est-il<br/>sur une seule instance ?"}
    C -->|CPU ou mémoire d'un processus| V1["Vertical : plus de ressources"]
    C -->|CPU de la machine entière| H["Horizontal : plusieurs instances"]
    H --> L["Load balancing"]
    H --> S["Stateless"]
    S --> A["Autoscaling"]
    V1 --> M["Re-mesurer"]
    L --> M
    A --> M
```

### 1.1 Passage à l'échelle vertical

- **Problème** : une instance sature son CPU, sa RAM ou ses entrées-sorties, et le découpage en plusieurs instances n'est pas encore possible.
- **Fonctionnement** : augmenter les ressources d'une seule machine ou d'un seul processus : plus de cœurs, plus de mémoire, workers supplémentaires, limites ajustées. C'est souvent la première action sur une base de données.
- **Compromis** : très simple, aucun code à changer. Mais le coût n'est pas linéaire, il existe un plafond physique, la machine reste un point unique de panne, et l'augmentation impose souvent un redémarrage.
- **Quand ne pas l'utiliser** : quand la disponibilité est exigée, quand la charge croît plus vite que le matériel, quand le coût par unité explose, ou quand on a déjà atteint la limite de la machine.
- **Source** : `S-SAP4` (tactiques de performance et de disponibilité), `S-SP2` (analyse CPU, mémoire, I/O), `S-SDI1` (estimations et compromis).
- **Simuler et mesurer** : sur la machine de labo, mesurer d'abord une instance NestJS avec `k6` en montée progressive. Relever CPU, mémoire, event-loop lag, p95/p99 et débit. Ensuite seulement, comparer avec plus de workers (`node` en mode cluster ou plusieurs processus) à charge identique. Le critère n'est pas « ça va plus vite » mais « le goulot a-t-il changé de place ? ». Ne pas lancer cette campagne pendant les heures de production des sites voisins.

### 1.2 Passage à l'échelle horizontal

- **Problème** : une machine ne peut plus absorber la charge, ou une seule instance ne suffit pas pour la disponibilité.
- **Fonctionnement** : lancer plusieurs instances identiques du service derrière un répartiteur. Chaque requête peut aller vers n'importe quelle instance. Cela exige que l'état ne soit pas collé au processus : sessions, fichiers, verrous et caches locaux doivent être externalisés ou acceptés comme perdables.
- **Compromis** : augmente la complexité d'exploitation, le débogage, la cohérence et le coût. Ajoute des problèmes de cache local, de sessions, d'idempotence et de déploiement. Ne règle **pas** un goulot de base de données : dix applications derrière une base saturée restent bloquées.
- **Quand ne pas l'utiliser** : petite charge, service avec état local non externalisé, base déjà saturée, besoin de transactions locales fortes, ou budget d'exploitation insuffisant.
- **Source** : `S-SDI1`, `S-BM2` (chapitre sur le scaling), `S-12FACTOR` (processus sans état).
- **Simuler et mesurer** : lancer deux ou trois instances du même service sur des ports différents, placer un proxy devant, puis rejouer exactement la même charge `k6`. Comparer débit, p95, taux d'erreur et saturation de la base. Si la base sature avant les applications, l'horizontalité de l'application est inutile : le goulot est ailleurs.

### 1.3 Load balancing

- **Problème** : répartir les requêtes entre plusieurs instances, retirer une instance malade, terminer le TLS, exposer un point d'entrée stable.
- **Fonctionnement** : un répartiteur reçoit la connexion et choisit un backend selon une politique : tourniquet, moindre connexion, hachage d'URL ou de clé. Il vérifie la santé des backends et cesse d'envoyer du trafic à un backend qui échoue. En couche 4, il répartit des connexions TCP ; en couche 7, il comprend HTTP et peut router par chemin ou par en-tête.
- **Compromis** : le répartiteur devient un point critique ; il faut le rendre redondant. Les sessions collantes simplifient certains services mais compliquent le basculement. Le TLS terminé au proxy déplace la charge de chiffrement. Les health checks mal réglés peuvent retirer un backend lent mais vivant, ou garder un backend mort.
- **Quand ne pas l'utiliser** : une seule instance, un service qui exige une session locale non partagée, ou un système où le coût du proxy dépasse le bénéfice.
- **Source** : `S-TRAEFIK`, `S-ENVOY`, `S-KONG`, `S-APISIX` (dépôts vérifiés), `S-SDI1`, `S-HPBN` (latence et connexions).
- **Simuler et mesurer** : placer `Traefik` ou `Envoy` devant deux instances, puis comparer la répartition observée par les journaux de chaque backend. Tester la panne d'une instance pendant une charge `k6` et mesurer le taux d'erreur et le temps de reprise. Mesurer aussi la latence ajoutée par le proxy, à vide puis sous charge. Ne pas installer le proxy sur la machine de labo sans fenêtre et sans limites.

### 1.4 Service sans état (stateless)

- **Problème** : avec plusieurs instances, une requête qui arrive sur une autre instance ne retrouve pas la session, le fichier temporaire ou le cache local. Un redémarrage perd l'état.
- **Fonctionnement** : sortir l'état du processus. Les sessions vont dans un magasin partagé ou dans un jeton signé ; les fichiers vont dans un stockage objet ; les verrous vont dans un service dédié ; les caches locaux deviennent optionnels et reconstructibles. Les traitements longs deviennent des tâches idempotentes.
- **Compromis** : chaque accès à l'état externalisé ajoute de la latence et une dépendance réseau. Un jeton signé ne se révoque pas instantanément. Un stockage partagé peut devenir un nouveau goulot. Le débogage demande de corréler plusieurs instances.
- **Quand ne pas l'utiliser** : un service intrinsèquement stateful comme un serveur WebSocket ou un SFU vidéo ne peut pas être « sans état » au niveau de la connexion. On externalise alors l'état de routage et de présence, pas la connexion elle-même.
- **Source** : `S-12FACTOR`, `S-SDI1`, `S-BM2`, `S-DISCORD-T` (services de données et coalescing).
- **Simuler et mesurer** : sous charge `k6`, tuer une instance et vérifier qu'aucune session ni écriture n'est perdue. Mesurer le taux d'erreur, le temps de reprise et la latence des accès au magasin d'état. Comparer session locale et session partagée : le gain de latence locale vaut-il le coût de la perte au redémarrage ?

### 1.5 Autoscaling

- **Problème** : la charge varie ; garder une capacité fixe coûte cher au repos et sature aux pics.
- **Fonctionnement** : un contrôleur observe une métrique (CPU, requêtes par seconde, profondeur de file, latence) et ajuste le nombre d'instances entre un minimum et un maximum. Il attend un délai de stabilisation pour éviter les oscillations. En Kubernetes, le Horizontal Pod Autoscaler s'appuie sur des métriques ; sur une machine de labo nue, un script peut faire l'équivalent.
- **Compromis** : les métriques arrivent en retard ; une montée brutale peut dépasser la vitesse de démarrage. Le retrait d'instances peut couper des traitements en cours. Un mauvais seuil provoque des allers-retours coûteux. L'autoscaling ne crée pas de capacité si la base ou la file est le goulot.
- **Quand ne pas l'utiliser** : charge stable, démarrage très long, service stateful sans drain, base unique saturée, ou budget où le coût d'orchestration dépasse le gain.
- **Source** : `S-K8S` (documentation), `S-K3S`, `S-CNCF`, `S-SRE` (capacity planning), `S-BM2`.
- **Simuler et mesurer** : plus tard, sur un cluster `k3s` local, appliquer une charge `k6` en rampe et observer le nombre de réplicas, le temps de montée, la latence pendant la montée et le temps de retour au repos. Comparer avec une capacité fixe. Le bon réglage est celui qui absorbe le pic sans osciller et sans dépasser le budget.

---

## 3. Famille 2 — Données

**Question de la famille** : où vont les données, comment les lire vite, et à partir de quand faut-il plusieurs bases ?

```mermaid
flowchart TD
    Q["Requête lente"] --> P["Lire le plan de requête"]
    P --> I{"Index absent ou inutilisé ?"}
    I -->|Oui| IDX["Ajouter ou corriger l'index"]
    I -->|Non| S{"Trop de lignes ou trop de colonnes ?"}
    S -->|Oui| SQL["Réécrire la requête, paginer, projeter"]
    S -->|Non| C{"Connexions ou CPU base saturés ?"}
    C -->|Connexions| POOL["Pool de connexions"]
    C -->|Lecture| REP["Réplica de lecture"]
    C -->|Écriture ou volume| PART["Partitionnement"]
    PART --> SH["Sharding seulement si nécessaire"]
```

### 2.1 Index

- **Problème** : une requête parcourt toute une table pour trouver quelques lignes.
- **Fonctionnement** : une structure annexe (souvent un B-tree, parfois un LSM-tree) associe une clé à l'emplacement des lignes. Un index composite suit l'ordre des colonnes ; un index couvrant contient déjà les colonnes demandées. L'optimiseur choisit l'index s'il estime que le parcours sera moins coûteux que la lecture séquentielle.
- **Compromis** : chaque index ralentit les écritures et prend de la place. Un index sur une colonne peu sélective peut ne jamais être utilisé. Un index composite mal ordonné ne sert pas les requêtes qui n'utilisent pas son préfixe. Les index doivent être maintenus pendant les migrations.
- **Quand ne pas l'utiliser** : tables minuscules, colonnes très peu sélectives, tables à écriture massive où chaque index coûte plus qu'il ne rapporte, ou requêtes qui lisent déjà la majorité de la table.
- **Source** : `S-DBI` (B-tree et LSM-tree), `S-DDIA` (index et compromis), `S-POSTGRES` (documentation des index et de `EXPLAIN`).
- **Simuler et mesurer** : charger une table de test avec un volume réaliste, exécuter la requête lente avec `EXPLAIN (ANALYZE, BUFFERS)`, ajouter un index, rejouer. Comparer le temps d'exécution, le nombre de pages lues et la latence p95 sous `k6`. Mesurer aussi le coût sur les écritures : un index qui accélère la lecture peut ralentir l'ingestion.

### 2.2 Plans de requête

- **Problème** : on ne sait pas pourquoi une requête est lente ; on devine au lieu de lire ce que fait la base.
- **Fonctionnement** : `EXPLAIN` montre l'arbre des opérations ; `EXPLAIN ANALYZE` l'exécute et donne les temps réels et le nombre de lignes. On compare l'estimation de l'optimiseur au réel. Un écart important signale des statistiques périmées, une corrélation non modélisée ou une prédiction fausse.
- **Compromis** : un plan dépend des données, de la version, des statistiques et du matériel. Un plan bon sur une petite table peut être mauvais à grande échelle. Forcer un plan (hint) fige une décision qui deviendra fausse.
- **Quand ne pas l'utiliser** : ne pas passer des heures sur un plan si le goulot est le réseau ou le cache. Ne pas forcer un plan sans avoir mesuré le plan naturel sur plusieurs volumes.
- **Source** : `S-POSTGRES` (documentation `EXPLAIN`), `S-DBI`, `S-SP2` (méthode d'analyse).
- **Simuler et mesurer** : collecter les requêtes lentes, comparer les plans avant et après un changement de statistiques ou d'index, et vérifier que le gain observé en `EXPLAIN` se retrouve bien dans la latence de bout en bout. Un plan plus rapide en base mais noyé dans un N+1 ne change rien.

### 2.3 Optimisation SQL

- **Problème** : la base passe son temps à exécuter des requêtes évitables ou malformées.
- **Fonctionnement** : réduire les allers-retours (N+1), éviter `SELECT *`, projeter seulement les colonnes utiles, paginer par clé plutôt que par `OFFSET` sur de grands volumes, faire les jointures en base quand c'est raisonnable, regrouper les écritures, et dénormaliser seulement quand la lecture le justifie.
- **Compromis** : une requête plus complexe peut être moins lisible et plus fragile. La dénormalisation duplique les données et crée des incohérences. La pagination par clé est plus rapide mais ne permet pas d'aller directement à une page arbitraire.
- **Quand ne pas l'utiliser** : ne pas micro-optimiser une requête froide. Ne pas dénormaliser avant d'avoir mesuré que la jointure est le goulot.
- **Source** : `S-DDIA`, `S-POSTGRES`, `S-SP2`.
- **Simuler et mesurer** : instrumenter la base et l'application, compter les requêtes par requête HTTP, mesurer le temps base par endpoint, puis corriger une seule cause. Le bon indicateur est le temps total passé en base par requête utilisateur, pas seulement le temps d'une requête isolée.

### 2.4 Pool de connexions

- **Problème** : ouvrir une connexion à la base par requête coûte cher ; ouvrir trop de connexions sature la base.
- **Fonctionnement** : l'application garde un ensemble de connexions réutilisables. Une requête emprunte une connexion, l'utilise, la rend. La taille du pool borne la concurrence envoyée à la base.
- **Compromis** : un pool trop petit crée une file d'attente applicative ; un pool trop grand sature la base et provoque des changements de contexte. La bonne taille dépend du temps de traitement, du nombre d'instances et de la capacité de la base. Avec plusieurs instances, le pool total est la somme des pools.
- **Quand ne pas l'utiliser** : ne pas mettre un pool devant une base qui n'accepte déjà plus de connexions ; dans ce cas, le pool ne fait que déplacer la file. Ne pas dimensionner au hasard sans mesurer.
- **Source** : `S-POSTGRES` (connexions et limites), `S-SP2`, `S-SREW` (capacity planning).
- **Simuler et mesurer** : sous charge `k6`, faire varier la taille du pool et relever latence p95, temps d'attente d'une connexion, nombre de connexions actives et charge CPU de la base. Chercher le point où la latence cesse de baisser. Vérifier qu'il reste de la marge pour les migrations et l'administration.

### 2.5 Réplicas de lecture

- **Problème** : la base primaire est saturée par les lectures, ou on veut isoler les lectures analytiques.
- **Fonctionnement** : une ou plusieurs copies reçoivent les écritures de la primaire et servent les lectures. Selon le mode, la réplication est asynchrone (petit retard possible) ou synchrone (plus de garanties, plus de latence).
- **Compromis** : les réplicas introduisent un **retard de réplication** : une lecture juste après une écriture peut ne pas voir la nouvelle valeur. Le basculement vers un réplica ajoute de la complexité. Plus de réplicas, plus de coût et de charge de réplication. Les lectures analytiques lourdes peuvent encore gêner le réplica.
- **Quand ne pas l'utiliser** : quand l'application exige une lecture cohérente immédiate après écriture ; quand le volume de lecture ne justifie pas la complexité ; quand le retard de réplication n'est pas mesuré.
- **Source** : `S-DDIA` (réplication), `S-DBI`, `S-UDS`, `S-POSTGRES`.
- **Simuler et mesurer** : plus tard, mettre en place une réplication locale, mesurer le retard sous écriture soutenue, puis lire immédiatement après écriture pour observer les incohérences. Comparer le débit de lecture avec et sans réplica. Le critère est le taux de lectures périmées acceptable par le métier, pas seulement le débit.

### 2.6 Partitionnement

- **Problème** : une table devient trop grosse pour être indexée, sauvegardée ou purgée efficacement.
- **Fonctionnement** : la table est découpée en partitions selon une clé (plage de dates, hachage, liste). La base ne lit que les partitions concernées (élagage de partitions). La purge d'anciennes données devient une suppression de partition.
- **Compromis** : le choix de la clé est structurant. Une requête sans la clé de partition parcourt toutes les partitions. Les index et les contraintes doivent être pensés par partition. Le partitionnement reste dans la même base : il ne règle pas un goulot d'écriture sur une seule machine.
- **Quand ne pas l'utiliser** : tables petites, requêtes qui ne filtrent jamais par la clé, besoin de transactions traversant toutes les partitions, ou équipe qui ne peut pas maintenir la logique de purge.
- **Source** : `S-DDIA` (partitionnement), `S-DBI`, `S-POSTGRES` (partitionnement déclaratif).
- **Simuler et mesurer** : charger une table volumineuse, mesurer une requête par plage de dates avant et après partitionnement, mesurer la taille des index, le temps de sauvegarde et le temps de purge. Vérifier avec `EXPLAIN` que l'élagage fonctionne réellement.

### 2.7 Sharding

- **Problème** : une seule base ne peut plus absorber les écritures ou la taille, même avec un bon index et un bon matériel.
- **Fonctionnement** : les données sont réparties entre plusieurs bases indépendantes selon une clé de shard. Chaque shard gère un sous-ensemble. L'application ou un routeur sait où trouver chaque clé. Le sharding peut être applicatif, ou délégué à un système comme Vitess ou CockroachDB.
- **Compromis** : les requêtes et transactions traversant plusieurs shards deviennent difficiles. Le rééquilibrage est coûteux. Une clé mal choisie crée des shards chauds. Les sauvegardes, migrations et opérations changent d'échelle. C'est l'une des briques les plus coûteuses à ajouter et à retirer.
- **Quand ne pas l'utiliser** : tant qu'un index, un réplica, un partitionnement ou un meilleur matériel suffit. Ne jamais sharder « pour plus tard » sans mesure. Ne pas sharder une base dont les requêtes ont besoin de jointures globales.
- **Source** : `S-DDIA` (partitionnement et rebalancement), `S-VITESS`, `S-COCKROACH`, `S-TIDB`, `S-UBER` (Shard Manager), `S-SDI1` (consistent hashing).
- **Simuler et mesurer** : plus tard, avec deux instances PostgreSQL et un routeur applicatif, répartir des clés, puis mesurer la charge par shard, les requêtes inter-shards et le temps de rééquilibrage après ajout d'un shard. Le critère est la distribution réelle, pas la distribution théorique.

### 2.8 Hachage cohérent (consistent hashing)

- **Problème** : avec un hachage modulo le nombre de nœuds, ajouter ou retirer un nœud déplace presque toutes les clés.
- **Fonctionnement** : les nœuds et les clés sont projetés sur un anneau. Chaque clé appartient au premier nœud rencontré dans le sens horaire. Des nœuds virtuels lissent la distribution. Ajouter un nœud ne déplace qu'une fraction des clés.
- **Compromis** : la distribution n'est pas parfaite, surtout avec peu de nœuds virtuels. Les changements de topologie déplacent quand même des clés. Le hachage ne règle pas les hotspots dus à une clé très demandée. La compréhension et le débogage demandent des outils.
- **Quand ne pas l'utiliser** : peu de nœuds, données déjà bien réparties par une autre clé, ou besoin de transactions fortes entre clés. Ne pas l'utiliser comme cache local sans mesurer le taux de déplacement.
- **Source** : `S-SDI1` (chapitre consistent hashing), `S-DDIA`, `S-DISCORD-T` (partitionnement et hotspots).
- **Simuler et mesurer** : écrire un petit script Node qui place des clés sur un anneau, puis ajouter ou retirer un nœud et compter le pourcentage de clés déplacées. Comparer avec le modulo. Le résultat est un chiffre reproductible, sans installer de service.

### 2.9 CQRS

- **Problème** : le modèle d'écriture et le modèle de lecture ont des besoins incompatibles ; les lectures complexes ralentissent les écritures, ou l'inverse.
- **Fonctionnement** : séparer les commandes (écritures) des requêtes (lectures). Le côté écriture applique les invariants ; le côté lecture construit des projections adaptées aux écrans ou aux API. Les deux côtés sont reliés par des événements ou une synchronisation.
- **Compromis** : la cohérence devient souvent **à terme** : une projection peut être en retard. Il faut gérer la reconstruction, les doublons, les schémas d'événements et l'observabilité du retard. Le code et l'exploitation doublent.
- **Quand ne pas l'utiliser** : CRUD simple, lectures et écritures symétriques, équipe petite, besoin de cohérence immédiate, ou absence d'un vrai goulot de lecture.
- **Source** : `S-MP` (CQRS), `S-LDDD`, `S-BM2`, `S-NEST-CQRS`, `S-KYHSA93`.
- **Simuler et mesurer** : construire une projection simple (par exemple un compteur ou une liste), mesurer le retard de projection sous charge, puis comparer la latence de lecture au modèle unique. Le critère est le retard maximal acceptable par le produit, pas la beauté du schéma.

### 2.10 Event sourcing

- **Problème** : on veut l'historique complet des changements, la reconstruction d'état, l'audit, ou des projections multiples à partir de la même vérité.
- **Fonctionnement** : on stocke une séquence d'événements immuables au lieu de (ou en plus de) l'état courant. L'état se reconstruit en rejouant les événements. Des instantanés (snapshots) accélèrent la reconstruction. Les lecteurs construisent leurs propres projections.
- **Compromis** : le journal grandit, la reconstruction coûte cher, la version des événements est délicate, la suppression de données personnelles devient un problème, et les développeurs doivent penser en événements. Ce n'est pas un simple `INSERT`/`UPDATE`.
- **Quand ne pas l'utiliser** : CRUD sans besoin d'audit, petit domaine, équipe sans expérience, obligation de suppression immédiate et simple, ou absence de projections à construire.
- **Source** : `S-MP` (event sourcing), `S-LDDD`, `S-BITLOOPS`, `S-KAFKA-DOC`, `S-DDIA` (logs).
- **Simuler et mesurer** : stocker quelques milliers d'événements, mesurer le temps de reconstruction complète, puis avec un snapshot. Mesurer la taille du journal et le retard d'une projection. Le critère est le temps de reconstruction acceptable après incident, pas la pureté du modèle.

### 2.11 Bases NoSQL

- **Problème** : le modèle relationnel et les transactions fortes coûtent trop cher pour un accès simple à très grande échelle, ou le schéma doit évoluer vite.
- **Fonctionnement** : quatre grandes familles : clé-valeur, document, colonnes larges, graphe. On modélise **à partir des requêtes** et de la clé d'accès, pas à partir des entités. La distribution et la réplication sont souvent intégrées.
- **Compromis** : pas de jointures générales, cohérence souvent à terme, duplication assumée, requêtes ad hoc limitées, et un choix de modèle très difficile à changer. Une base NoSQL mal modélisée est plus lente qu'une base relationnelle bien indexée.
- **Quand ne pas l'utiliser** : besoin de transactions multi-entités, de jointures imprévues, de rapports ad hoc, de contraintes fortes, ou petite échelle où PostgreSQL suffit.
- **Source** : `S-DDIA` (modèles de données), `S-DISCORD-B` et `S-DISCORD-T` (Cassandra puis ScyllaDB), `S-LOCALSTACK` (DynamoDB émulé), `S-REDIS`.
- **Simuler et mesurer** : modéliser un cas simple (messages, sessions, compteurs) en clé-valeur ou document, puis comparer avec PostgreSQL sur les mêmes requêtes et le même volume. Mesurer latence p95, débit, coût de stockage et facilité de requête imprévue. Le bon choix est celui qui sert les accès réels.

### 2.12 Recherche plein texte

- **Problème** : `LIKE '%mot%'` ne passe pas à l'échelle et ne classe pas par pertinence.
- **Fonctionnement** : un index inversé associe chaque terme aux documents qui le contiennent. L'analyse découpe le texte (langue, accents, minuscules, racines), filtre les mots vides, puis calcule un score de pertinence. Les moteurs ajoutent tolérance aux fautes, synonymes, facettes et tri.
- **Compromis** : un index de recherche est un système de plus à exploiter. L'indexation est asynchrone : un document peut être absent ou périmé quelques instants. La pertinence se règle et se mesure. Le stockage double.
- **Quand ne pas l'utiliser** : recherche exacte sur une colonne, petit volume, besoin de cohérence transactionnelle stricte avec la base, ou absence de besoin de pertinence.
- **Source** : `S-LUCENE`, `S-ELASTIC`, `S-ES`, `S-OS`, `S-MEILI`, `S-TYPESENSE`, `S-SDI1` (autocomplete), `S-ELASTIC` (analyzers).
- **Simuler et mesurer** : indexer un jeu de documents, mesurer le temps d'indexation, le retard entre écriture et recherche, la latence p95 et la qualité des premiers résultats sur un jeu de requêtes étiqueté. Un moteur rapide mais non pertinent est un échec.

### 2.13 Séries temporelles

- **Problème** : des métriques ou événements horodatés arrivent en masse, et les requêtes portent sur des fenêtres de temps.
- **Fonctionnement** : stockage optimisé pour l'ajout séquentiel, compression par blocs, rétention et agrégation (downsampling). Les requêtes lisent des plages et agrègent. Les index sont souvent temporels et par étiquettes.
- **Compromis** : les mises à jour et suppressions ponctuelles sont coûteuses. La cardinalité des étiquettes peut exploser. L'agrégation perd du détail. Un stockage générique est souvent plus simple pour de petits volumes.
- **Quand ne pas l'utiliser** : données transactionnelles, besoin de mises à jour fréquentes, volume faible, ou besoin de jointures complexes.
- **Source** : `S-PROM` et `S-PROM-DOC`, `S-SP2`, `S-SRE` (monitoring), `S-DDIA` (traitement en flux).
- **Simuler et mesurer** : envoyer des points avec un générateur, mesurer le débit d'ingestion, la taille sur disque, le temps de requête sur une fenêtre et l'impact de la cardinalité. Comparer avec une table PostgreSQL simple pour voir à partir de quel volume elle souffre.

### 2.14 Géospatial

- **Problème** : trouver les objets proches d'un point (chauffeurs, restaurants, lieux) sans parcourir toute la base.
- **Fonctionnement** : on approxime la surface avec des cellules (geohash, H3, S2) ou on utilise un index spatial (GiST avec PostGIS). Une requête de proximité lit les cellules voisines puis filtre par distance réelle. Le choix de la taille de cellule règle le compromis précision/volume.
- **Compromis** : les cellules frontière demandent de lire plusieurs voisines. La densité varie : une cellule urbaine peut être très chaude. Les distances sur une sphère ne sont pas des distances euclidiennes. Un index spatial a un coût d'écriture.
- **Quand ne pas l'utiliser** : peu d'objets, recherche par identifiant seulement, ou besoin de précision extrême sur de très petites zones sans mesure.
- **Source** : `S-H3` et `S-H3-REPO`, `S-S2`, `S-POSTGIS`, `S-SDI2` (proximity, Maps), `S-UBER` (dispatch).
- **Simuler et mesurer** : insérer un jeu de points, comparer une requête « tous les points » avec une requête par cellule ou index GiST. Mesurer latence p95, nombre de candidats lus et taux de résultats manqués à la frontière. Tester plusieurs tailles de cellule.

### 2.15 Migration de schéma en ligne

- **Problème** : changer un schéma ou migrer des données sans arrêter le service.
- **Fonctionnement** : procéder par étapes compatibles : ajouter la nouvelle structure, écrire dans les deux formats, remplir l'historique, vérifier, basculer les lectures, puis supprimer l'ancien. Chaque étape est déployable et réversible.
- **Compromis** : plusieurs déploiements, du code qui lit les deux formats, une période de double écriture, et un backfill qui consomme des ressources. La vérification est indispensable.
- **Quand ne pas l'utiliser** : fenêtre de maintenance acceptée, très petite base, ou migration triviale. Ne pas faire de double écriture sans mécanisme de réconciliation.
- **Source** : `S-STRIPE-MIG`, `S-DDIA` (évolution), `S-BM2` (déploiement et migration).
- **Simuler et mesurer** : sur une copie de base, exécuter les étapes, mesurer le temps de verrou, la charge pendant le backfill, le taux d'erreur et le temps de retour arrière. Le critère est l'absence d'indisponibilité et la réversibilité.

### 2.16 Change Data Capture (CDC)

- **Problème** : on veut réagir aux changements de la base sans modifier chaque écriture applicative ni faire du double écriture fragile.
- **Fonctionnement** : un connecteur lit le journal de la base (par exemple le WAL PostgreSQL) et publie les changements sous forme d'événements. Les consommateurs construisent des index, des caches ou des projections.
- **Compromis** : dépend du journal et de la version de la base, ajoute un composant à exploiter, et les événements peuvent arriver en retard ou en double. Le schéma des événements doit être géré.
- **Quand ne pas l'utiliser** : base sans journal exploitable, volume faible, besoin de simplicité, ou absence de consommateur réel.
- **Source** : `S-DEBEZIUM`, `S-DDIA` (logs et flux), `S-KAFKA-DOC`.
- **Simuler et mesurer** : plus tard, activer la capture sur une base de test, mesurer le retard entre le commit et l'événement, le débit et le comportement après coupure du consommateur. Vérifier la reprise sans perte ni doublon.

---

## 4. Famille 3 — Cache

**Question de la famille** : que peut-on éviter de recalculer ou de relire, et à quel prix en fraîcheur ?

```mermaid
flowchart LR
    R["Requête"] --> C{"Valeur en cache ?"}
    C -->|Oui| H["Servir depuis le cache"]
    C -->|Non| D["Lire la base"]
    D --> P["Écrire dans le cache"]
    P --> S["Servir"]
    W["Écriture"] --> I["Invalider ou mettre à jour"]
    I --> C
```

Un cache n'est pas gratuit : il ajoute une copie, donc un risque de valeur périmée, et une dépendance supplémentaire. On ne l'ajoute qu'après avoir mesuré que la lecture est le goulot.

### 3.1 Cache-aside

- **Problème** : les mêmes lectures reviennent souvent et coûtent cher en base.
- **Fonctionnement** : l'application lit le cache. En cas d'absence, elle lit la base, écrit la valeur dans le cache, puis répond. C'est l'application qui gère le cache, pas la base.
- **Compromis** : une valeur peut être périmée si l'invalidation est oubliée. Deux requêtes simultanées peuvent remplir la même clé. Le cache devient une dépendance dont il faut surveiller le taux de succès. La première requête après expiration paie le coût complet.
- **Quand ne pas l'utiliser** : données très volatiles, lectures peu répétées, besoin de cohérence forte, ou absence de stratégie d'invalidation.
- **Source** : `S-DDIA` (compromis de cache), `S-SDI1`, `S-SLACK` (cache applicatif en périphérie), `S-REDIS`, `S-VALKEY`.
- **Simuler et mesurer** : instrumenter le taux de succès du cache, la latence cache/base, et la charge base avec et sans cache à charge `k6` identique. Ajouter ensuite une écriture qui invalide et mesurer les lectures périmées. Le cache ne vaut le coup que si le taux de succès et le gain de latence sont réels.

### 3.2 Write-through et write-behind

- **Problème** : le cache ne doit pas servir de vieilles valeurs après une écriture, ou l'écriture doit être plus rapide.
- **Fonctionnement** : en **write-through**, l'application écrit dans le cache et dans la base avant de répondre ; le cache reste cohérent mais l'écriture paie deux fois. En **write-behind**, elle écrit dans le cache puis la base est mise à jour en différé ; l'écriture est rapide mais une panne peut perdre des données.
- **Compromis** : write-through ajoute de la latence et un point de défaillance ; write-behind ajoute un risque de perte et une complexité de reprise. Les deux compliquent l'invalidation et les transactions.
- **Quand ne pas l'utiliser** : données critiques de paiement ou d'inventaire, besoin de durabilité immédiate, ou cache qui n'est pas le goulot.
- **Source** : `S-DDIA`, `S-SDI1`, `S-REDIS` (durabilité et persistance), `S-RI2`.
- **Simuler et mesurer** : comparer write-through et write-behind sur la latence d'écriture, le débit, et le comportement après arrêt brutal. Mesurer la fenêtre de perte possible. Pour un système de paiement, la réponse est généralement : pas de write-behind sans journal durable.

### 3.3 TTL (durée de vie)

- **Problème** : une valeur en cache doit expirer pour ne pas rester fausse indéfiniment, et pour libérer de la mémoire.
- **Fonctionnement** : chaque entrée a une date d'expiration. À l'expiration, elle est supprimée ou considérée absente. On ajoute souvent une variation aléatoire (jitter) pour éviter que toutes les clés expirent ensemble.
- **Compromis** : un TTL trop long garde des valeurs fausses ; trop court augmente les défauts de cache et la charge base. L'expiration synchronisée de nombreuses clés crée un pic.
- **Quand ne pas l'utiliser** : données immuables (préférer une version), données dont la fraîcheur est critique (préférer invalidation explicite), ou cache qui n'a pas de coût de défaut mesuré.
- **Source** : `S-DDIA`, `S-REDIS` (expiration), `S-SDI1`, `S-SLACK`.
- **Simuler et mesurer** : choisir plusieurs TTL, mesurer taux de succès, charge base, latence p95 et reads périmés. Ajouter du jitter et comparer la charge base au moment des expirations. Le bon TTL est un compromis métier, pas une constante copiée.

### 3.4 Invalidation

- **Problème** : après une écriture, le cache peut servir une valeur fausse.
- **Fonctionnement** : sur écriture, supprimer la clé, la mettre à jour, ou changer sa version. Une invalidation par événement (pub/sub) permet aux autres instances de vider leur cache local. Les clés versionnées évitent de supprimer : une nouvelle version est une nouvelle clé.
- **Compromis** : supprimer puis relire peut recréer une course ; mettre à jour peut écrire une valeur calculée avant une autre écriture. Les messages d'invalidation peuvent être perdus. Les clés versionnées accumulent des déchets tant qu'on ne nettoie pas.
- **Quand ne pas l'utiliser** : données immuables ou versionnées naturellement ; sinon, ne pas ajouter de cache sans garantie d'invalidation.
- **Source** : `S-DDIA`, `S-SLACK` (invalidation multi-tenant), `S-REDIS`, `S-SDI1`.
- **Simuler et mesurer** : sous charge, alterner lectures et écritures, compter les lectures périmées et le retard d'invalidation. Tester une perte de message d'invalidation et vérifier la durée pendant laquelle une valeur fausse reste servie. C'est cette durée qui décide si le cache est acceptable.

### 3.5 Stampede (ruée sur le cache)

- **Problème** : une clé très demandée expire, et toutes les requêtes vont en même temps à la base.
- **Fonctionnement** : limiter à un seul calcul par clé (verrou ou singleflight), servir une valeur légèrement périmée pendant le recalcul, ou étaler les expirations avec du jitter. On peut aussi préchauffer les clés chaudes.
- **Compromis** : un verrou ajoute de la latence et peut bloquer si le calcul échoue. Servir du périmé exige un métier qui l'accepte. Le préchauffage coûte de la mémoire et du temps.
- **Quand ne pas l'utiliser** : clés froides, charge base déjà maîtrisée, ou données où même une seconde de périmé est interdite.
- **Source** : `S-DDIA`, `S-SLACK`, `S-SDI1`, `S-STRIPE-RL` (protection contre les pics).
- **Simuler et mesurer** : créer une clé chaude, faire expirer toutes les instances en même temps, mesurer le pic de requêtes base et la latence. Comparer sans protection, avec verrou, avec jitter. Le critère est le pic de charge base évité, pas seulement la latence moyenne.

### 3.6 CDN

- **Problème** : servir des contenus statiques ou des vidéos depuis un serveur central coûte de la bande passante et ajoute de la latence pour les utilisateurs éloignés.
- **Fonctionnement** : des serveurs en périphérie gardent une copie des contenus et la servent au plus près de l'utilisateur. Les en-têtes de cache décident ce qui est cacheable et pour combien de temps. Les contenus versionnés (nom contenant un hash) se mettent à jour sans purge.
- **Compromis** : la purge n'est pas instantanée partout. Le contenu privé ne doit pas être mis en cache partagé. Le coût dépend du volume et des régions. Les erreurs de configuration peuvent servir un contenu à la mauvaise personne.
- **Quand ne pas l'utiliser** : contenu personnalisé et sensible, très faible volume, ou besoin de cohérence immédiate.
- **Source** : `S-NETFLIX-OC` (distribution et cache), `S-HPBN` (latence, HTTP), `S-SDI1` (CDN), `S-NETFLIX`.
- **Simuler et mesurer** : sur la machine de labo, placer un proxy cache local devant un serveur de fichiers et mesurer le taux de succès, le débit d'origine évité et la latence. Purger une clé et mesurer le retard. Le CDN réel n'est pas nécessaire pour comprendre le mécanisme ; la mesure locale suffit à montrer le gain.

---

## 5. Famille 4 — Messagerie et asynchrone

**Question de la famille** : quand un travail ne doit pas être fait dans la requête HTTP, comment le transmettre sans perdre, dupliquer ni bloquer ?

```mermaid
flowchart LR
    API["API"] -->|"écrit"| DB[("Base")]
    API -->|"événement"| Q["File ou log"]
    Q --> W1["Consommateur 1"]
    Q --> W2["Consommateur 2"]
    W1 --> DLQ["DLQ"]
    W2 --> DLQ
    DB -.->|"outbox"| Q
```

### 4.1 Files de messages

- **Problème** : un traitement lent (email, image, paiement, export) bloque la requête ou fait échouer l'utilisateur.
- **Fonctionnement** : le producteur dépose un message dans une file ; un ou plusieurs consommateurs le prennent et le traitent. La file absorbe les pics, permet de réessayer et découple les services.
- **Compromis** : le traitement devient asynchrone, donc la réponse n'est plus immédiate. Il faut gérer les doublons, l'ordre, les messages empoisonnés et la supervision de la profondeur de file. Une file n'est pas une base : on n'y fait pas de requêtes arbitraires.
- **Quand ne pas l'utiliser** : traitement rapide qui doit répondre dans la requête, besoin de résultat immédiat, ou absence d'idempotence côté consommateur.
- **Source** : `S-AMZ` (backlogs et load shedding), `S-SRE` (pipelines), `S-NATS`, `S-LOCALSTACK` (SQS émulé), `S-KAFKA-DOC`.
- **Simuler et mesurer** : avec LocalStack SQS ou NATS, envoyer un pic de messages et mesurer la profondeur de file, l'âge du plus vieux message, le débit de consommation et le taux d'échec. Ralentir volontairement un consommateur pour voir si la file absorbe ou si la latence explose.

### 4.2 Pub/sub

- **Problème** : un événement doit être reçu par plusieurs services sans que le producteur connaisse ses consommateurs.
- **Fonctionnement** : le producteur publie sur un sujet ; chaque abonné reçoit une copie. Les abonnés peuvent être indépendants et évoluer séparément.
- **Compromis** : la diffusion augmente le volume ; chaque abonné peut avoir son propre retard. Les garanties de livraison varient. Il faut gérer les abonnés morts et les messages non consommés.
- **Quand ne pas l'utiliser** : un seul consommateur (une file suffit), besoin de réponse synchrone, ou événement qui doit être traité dans une transaction unique.
- **Source** : `S-NATS`, `S-KAFKA-DOC`, `S-DAPR`, `S-DISCORD-T` (services de données), `S-MATRIX` (événements fédérés).
- **Simuler et mesurer** : publier un flux, brancher deux abonnés dont un lent, mesurer le retard par abonné, le débit et la perte éventuelle. Le critère est le retard maximal acceptable par chaque consommateur.

### 4.3 Streaming de logs

- **Problème** : on veut conserver et rejouer un flux d'événements dans l'ordre, avec plusieurs lecteurs indépendants.
- **Fonctionnement** : un journal append-only est divisé en partitions. Chaque message reçoit un décalage (offset). Les consommateurs lisent à leur rythme et peuvent revenir en arrière. L'ordre est garanti **par partition**, pas globalement.
- **Compromis** : le nombre de partitions fixe la parallélisme et complique les changements. Un consommateur lent retient sa partition. Le stockage grandit selon la rétention. Le rééquilibrage des consommateurs peut suspendre le traitement.
- **Quand ne pas l'utiliser** : simple file de tâches sans besoin de rejeu, très faible volume, ou besoin d'ordre global strict.
- **Source** : `S-KAFKA`, `S-KAFKA-DOC`, `S-DDIA` (logs), `S-SS` (temps et fenêtres), `S-REDPANDA`.
- **Simuler et mesurer** : créer un sujet à plusieurs partitions, produire un flux, mesurer le retard de consommation, le débit et l'impact d'un ajout de consommateur. Vérifier l'ordre par clé et la reprise après redémarrage.

### 4.4 Outbox

- **Problème** : écrire en base et publier un événement ne peut pas être atomique avec deux systèmes ; une panne entre les deux perd l'événement ou le duplique.
- **Fonctionnement** : dans la même transaction que la modification métier, on écrit une ligne dans une table `outbox`. Un relais lit cette table et publie les événements, puis marque les lignes comme envoyées. La base est la source de vérité.
- **Compromis** : le relais peut publier deux fois ; le consommateur doit être idempotent. La table doit être purgée. Le retard dépend du relais. Le schéma de l'outbox doit être maintenu.
- **Quand ne pas l'utiliser** : pas d'événement à publier, pas de transaction locale, ou système où une perte d'événement est acceptable et où la simplicité prime.
- **Source** : `S-MP` (transactional outbox), `S-KYHSA93` (exemple NestJS avec outbox), `S-BM2` (workflows), `S-DEBEZIUM` (alternative CDC).
- **Simuler et mesurer** : écrire une commande qui modifie la base et l'outbox, tuer le relais avant publication, redémarrer, vérifier qu'aucun événement n'est perdu et que le doublon éventuel est absorbé par l'idempotence. Mesurer le retard de publication.

### 4.5 Saga

- **Problème** : une opération métier traverse plusieurs services et doit rester cohérente sans transaction distribuée bloquante.
- **Fonctionnement** : chaque service fait sa transaction locale et publie un événement. En cas d'échec, des actions de compensation annulent les étapes précédentes. La saga peut être orchestrée par un coordinateur ou chorégraphiée par événements.
- **Compromis** : la cohérence est à terme ; les compensations ne sont pas toujours possibles (un email envoyé ne s'annule pas). Il faut concevoir les états intermédiaires, les délais et les reprises. Le suivi d'une saga est un système à part entière.
- **Quand ne pas l'utiliser** : opération contenue dans une seule base, besoin d'atomicité stricte, ou absence de compensation crédible.
- **Source** : `S-MP` (chapitre sagas), `S-BM2` (workflow), `S-SAHP` (transactions distribuées), `S-TEMPORAL`, `S-DAPR`.
- **Simuler et mesurer** : implémenter commande → paiement → stock avec une panne injectée à l'étape stock, mesurer le taux de sagas complétées, compensées et bloquées, ainsi que le temps de complétion. Le critère est qu'aucune saga ne reste bloquée sans alerte.

### 4.6 Idempotence

- **Problème** : un client ou un consommateur réessaie, et l'opération est appliquée deux fois (double paiement, double stock).
- **Fonctionnement** : le client fournit une clé d'idempotence. Le serveur enregistre le résultat de la première exécution et renvoie le même résultat pour la même clé. Côté consommateur, on déduplique par identifiant d'événement.
- **Compromis** : il faut stocker les clés et décider de leur durée de vie. Une clé réutilisée avec des paramètres différents doit être refusée. Le stockage de déduplication devient un composant critique.
- **Quand ne pas l'utiliser** : opérations naturellement idempotentes (`SET`, `DELETE` par identifiant), ou système sans reprise possible. Sinon, ne jamais exposer un paiement sans idempotence.
- **Source** : `S-STRIPE-IDEM`, `S-AMZ` (« Making retries safe with idempotent APIs »), `S-MP`, `S-BM2`.
- **Simuler et mesurer** : envoyer la même requête plusieurs fois avec la même clé, compter les effets métier et les réponses. Injecter une coupure entre l'écriture et la réponse, puis rejouer. Le critère est zéro effet métier en double.

### 4.7 Exactly-once (en pratique, effet unique)

- **Problème** : perdre un message ou le traiter deux fois casse les compteurs, les paiements ou les inventaires.
- **Fonctionnement** : la livraison « exactement une fois » de bout en bout est un compromis coûteux. En pratique, on combine une source rejouable, des consommateurs idempotents et, parfois, des transactions de lecture-écriture dans le système de streaming. L'objectif est un **effet métier unique**, pas une garantie magique du transport.
- **Compromis** : coût de stockage des identifiants, latence des transactions, complexité de la reprise. Les garanties changent à la frontière du système (un email envoyé reste envoyé).
- **Quand ne pas l'utiliser** : flux où un doublon est sans conséquence et où la simplicité prime. Ne pas promettre « exactly-once » sans définir la frontière exacte.
- **Source** : `S-SS` (exactly-once et effets de bord), `S-KAFKA-DOC`, `S-DDIA`, `S-MP`.
- **Simuler et mesurer** : provoquer des doublons et des coupures, compter les effets métier et vérifier la convergence. Mesurer le coût de la déduplication. Le critère est un état final correct après rejeu, pas l'absence théorique de doublon réseau.

### 4.8 Dead Letter Queue (DLQ)

- **Problème** : un message invalide ou un consommateur en panne bloque la file ou tourne en boucle.
- **Fonctionnement** : après un nombre limité de tentatives, le message est déplacé vers une file d'échec. Une alerte est émise. On examine, corrige, puis rejoue.
- **Compromis** : une DLQ sans surveillance est une poubelle silencieuse. Le rejeu doit être idempotent. Le seuil de tentatives doit distinguer une erreur transitoire d'une erreur définitive.
- **Quand ne pas l'utiliser** : messages sans conséquence, ou système où tout échec doit arrêter immédiatement pour investigation. Sinon, une DLQ est presque toujours nécessaire.
- **Source** : `S-AMZ` (backlogs), `S-KAFKA-DOC`, `S-SRE` (alerting), `S-NATS`.
- **Simuler et mesurer** : envoyer un message invalide, vérifier qu'il finit en DLQ après le bon nombre de tentatives, mesurer le nombre de messages bloqués et le temps de rejeu après correction. Une alerte doit se déclencher.

### 4.9 Backpressure

- **Problème** : le producteur va plus vite que le consommateur ; la mémoire ou la file grossit sans limite.
- **Fonctionnement** : borner les files, ralentir le producteur (pull, crédit, `429`), abandonner les travaux les moins importants (load shedding), ou augmenter la capacité de consommation. Le but est de rester dans un régime stable.
- **Compromis** : ralentir le producteur dégrade la latence perçue ; abandonner des travaux perd du travail. Un buffer trop grand masque le problème jusqu'à la panne.
- **Quand ne pas l'utiliser** : flux où aucune perte n'est acceptable et où la capacité peut toujours suivre. Même dans ce cas, il faut une limite et une alerte.
- **Source** : `S-AMZ` (« Using load shedding to avoid overload », « Avoiding insurmountable queue backlogs »), `S-RI2`, `S-SRE` (pannes en cascade), `S-STRIPE-RL`.
- **Simuler et mesurer** : ralentir un consommateur, mesurer la profondeur de file, la mémoire, l'âge des messages et le taux de rejet. Comparer file non bornée et file bornée avec rejet. Le critère est l'absence de croissance illimitée et une dégradation contrôlée.

---

## 6. Famille 5 — Cohérence

**Question de la famille** : quand plusieurs machines détiennent une copie de la vérité, que peut-on garantir, et que faut-il abandonner ?

```mermaid
flowchart TD
    P["Partition réseau ou latence"] --> C{"Que préfère le métier ?"}
    C -->|"Répondre vite"| A["Disponibilité / latence"]
    C -->|"Ne jamais mentir"| K["Cohérence"]
    A --> E["Cohérence à terme,<br/>réconciliation, idempotence"]
    K --> Q["Quorum, consensus,<br/>transactions, refus"]
    E --> R["CRDT, sagas, réplicas"]
    Q --> S["Consensus, verrous, 2PC"]
```

### 5.1 CAP et PACELC

- **Problème** : en cas de partition réseau, on ne peut pas garantir à la fois cohérence et disponibilité ; et même sans partition, la latence a un coût.
- **Fonctionnement** : CAP dit qu'en présence d'une partition (P), il faut choisir entre cohérence (C) et disponibilité (A). PACELC ajoute : sinon (E, *else*), il faut choisir entre latence (L) et cohérence (C). Ces modèles servent à **poser une question**, pas à étiqueter une base.
- **Compromis** : un système peut être cohérent et disponible sur certaines opérations, et pas sur d'autres. Le choix peut varier par requête (lecture forte ou lecture rapide). Une base « AP » peut offrir des lectures fortes si on le demande.
- **Quand ne pas l'utiliser** : ne pas réciter CAP pour justifier un choix sans décrire le comportement réel en cas de partition. Ne pas croire qu'un système échappe au compromis.
- **Source** : `S-DDIA` (cohérence et compromis), `S-UDS`, `S-MIT` (cours distribué), `S-CAMBRIDGE`.
- **Simuler et mesurer** : avec `Toxiproxy`, couper la liaison entre deux nœuds et observer si le système refuse, répond avec une valeur ancienne, ou bloque. Mesurer la disponibilité et le taux de lectures périmées pendant la coupure. Le résultat doit être écrit dans une fiche de décision.

### 5.2 Consensus

- **Problème** : plusieurs nœuds doivent s'accorder sur une valeur (leader, configuration) malgré des pannes et des messages retardés.
- **Fonctionnement** : des protocoles comme Raft ou Paxos organisent des élections et des réplications avec un quorum. Un leader propose, une majorité valide, les autres suivent. Un nœud seul ne peut pas décider à la place de la majorité.
- **Compromis** : le consensus coûte de la latence et des allers-retours. Il faut une majorité disponible pour progresser. Les partitions peuvent bloquer le service. Le code est difficile à écrire soi-même : on utilise un système éprouvé.
- **Quand ne pas l'utiliser** : choix qui n'a pas besoin d'être fortement cohérent, données par utilisateur sans coordination globale, ou équipe qui ne peut pas exploiter un cluster.
- **Source** : `S-DBI` (Raft/Paxos), `S-UDS`, `S-ETCD`, `S-MIT`, `S-SRE` (chapitre sur l'état critique et le consensus), `S-COCKROACH`.
- **Simuler et mesurer** : plus tard, avec `etcd` en trois nœuds, tuer le leader et mesurer le temps d'élection et la disponibilité pendant l'élection. Couper un nœud et vérifier que la majorité continue. Ne pas installer sur la machine de labo partagée sans fenêtre.

### 5.3 Verrous distribués

- **Problème** : deux workers ne doivent pas exécuter la même tâche critique en même temps.
- **Fonctionnement** : un client acquiert un verrou avec une durée de vie (bail), exécute, puis libère. Redis propose `SET` avec expiration et libération conditionnelle ; etcd propose des baux et des révisions. Un **fencing token** (numéro croissant) permet au stockage de refuser une écriture d'un client qui a perdu son verrou.
- **Compromis** : un verrou peut expirer pendant que le client travaille (pause GC, réseau lent) : deux clients croient le détenir. La libération peut échouer. Un verrou distribué ne remplace pas une transaction côté données. Le fencing token est souvent la partie oubliée.
- **Quand ne pas l'utiliser** : si une contrainte de base ou une opération atomique suffit. Ne pas utiliser un verrou pour protéger une section critique longue ou pour remplacer l'idempotence.
- **Source** : `S-REDIS` (expiration et scripts), `S-ETCD` (baux et révisions), `S-DDIA` (verrous et échecs), `S-DBI`.
- **Simuler et mesurer** : lancer deux workers qui tentent le même verrou, injecter une pause ou une latence avec `Toxiproxy`, et compter les exécutions simultanées. Tester le fencing token : un client lent doit voir son écriture refusée. Le critère est zéro double exécution critique.

### 5.4 Transactions distribuées

- **Problème** : plusieurs bases ou services doivent valider ou annuler ensemble.
- **Fonctionnement** : le two-phase commit (2PC) prépare puis valide sur tous les participants ; il garantit l'atomicité mais bloque en cas de panne du coordinateur. Les sagas remplacent l'atomicité par des compensations. Les bases distribuées modernes utilisent des protocoles de consensus pour offrir des transactions multi-shards.
- **Compromis** : 2PC ajoute de la latence, des verrous et un point de blocage. Les sagas abandonnent l'isolation. Les transactions distribuées coûtent cher et ne se justifient que si le métier l'exige.
- **Quand ne pas l'utiliser** : opération contenue dans une seule base, besoin de débit élevé, ou absence de compensation. Ne pas ajouter une transaction distribuée pour « faire propre ».
- **Source** : `S-DDIA` (transactions), `S-MP` (sagas), `S-SAHP` (compromis de données), `S-COCKROACH` (transactions distribuées), `S-SDI2`.
- **Simuler et mesurer** : plus tard, comparer une transaction locale et une saga sur le même scénario, mesurer le temps de complétion, le taux de blocage et le taux de compensation. Injecter une panne du coordinateur pour voir le comportement. Le résultat guide le choix, pas l'inverse.

### 5.5 CRDT

- **Problème** : plusieurs réplicas modifient les mêmes données hors ligne ou avec une latence élevée, et il faut converger sans coordinateur central.
- **Fonctionnement** : un CRDT (type de données répliqué sans conflit) définit des opérations qui convergent quel que soit l'ordre d'arrivée. Compteurs, ensembles, registres et textes ont des variantes. La fusion est commutative, associative et idempotente.
- **Compromis** : tous les types de données ne s'expriment pas en CRDT. Le stockage des métadonnées peut grossir. La convergence ne signifie pas que le résultat correspond à l'intention métier. Les suppressions et le nettoyage sont délicats.
- **Quand ne pas l'utiliser** : besoin d'une vérité unique et immédiate, données financières, ou absence de scénario hors ligne. Ne pas utiliser un CRDT pour éviter de concevoir la cohérence.
- **Source** : `S-CAMBRIDGE` (CRDT), `S-MATRIX` (événements fédérés), `S-SIGNAL` (état distribué), `S-DDIA` (cohérence à terme).
- **Simuler et mesurer** : implémenter un compteur simple ou un registre dernière-écriture, couper la réplication, modifier des deux côtés, reconnecter, vérifier la convergence. Mesurer la taille des métadonnées et le temps de fusion. Le critère est la convergence déterministe, pas la simplicité apparente.

---

## 7. Famille 6 — Résilience

**Question de la famille** : quand une dépendance ralentit ou tombe, comment le système reste-t-il utilisable et récupère-t-il ?

```mermaid
flowchart LR
    R["Requête"] --> T["Timeout"]
    T --> CB{"Circuit ouvert ?"}
    CB -->|Non| D["Dépendance"]
    CB -->|Oui| F["Fallback ou dégradation"]
    D -->|Erreur| RT["Retry avec backoff"]
    RT --> D
    D -->|Trop lent| BL["Bulkhead / limite"]
    BL --> F
    F --> M["Métrique + alerte"]
```

### 6.1 Timeouts

- **Problème** : une dépendance lente bloque des threads ou des connexions indéfiniment, et la panne se propage.
- **Fonctionnement** : chaque appel a une durée maximale. Au-delà, on abandonne et on traite comme une erreur. Le timeout doit être plus court que le budget de latence de la requête utilisateur.
- **Compromis** : trop court, on abandonne des appels qui auraient abouti ; trop long, on garde des ressources occupées et on propage la lenteur. Un timeout sans retry ni fallback transforme une lenteur en erreur.
- **Quand ne pas l'utiliser** : opérations dont l'abandon laisse un état inconnu sans compensation. Même dans ce cas, il faut une borne et une réconciliation.
- **Source** : `S-RI2` (timeouts), `S-AMZ` (« Timeouts, retries, and backoff with jitter »), `S-SRE` (pannes en cascade), `S-BM2`.
- **Simuler et mesurer** : avec `Toxiproxy`, ajouter une latence supérieure au timeout et mesurer le taux d'erreur, la latence de bout en bout et les ressources encore occupées. Vérifier qu'aucune requête ne dépasse le budget. Tester plusieurs valeurs.

### 6.2 Retries avec backoff

- **Problème** : une erreur transitoire (réseau, surcharge) peut réussir si on réessaie.
- **Fonctionnement** : réessayer un nombre limité de fois, avec un délai croissant (backoff exponentiel) et une variation aléatoire (jitter) pour éviter que tous les clients réessaient ensemble. Ne réessayer que les erreurs transitoires et seulement si l'opération est idempotente.
- **Compromis** : les retries amplifient la charge sur une dépendance déjà malade. Sans jitter, ils créent des rafales. Sans idempotence, ils dupliquent les effets. Un retry dans chaque couche multiplie les tentatives.
- **Quand ne pas l'utiliser** : erreurs définitives (validation, authentification), opérations non idempotentes, ou dépendance déjà saturée. Dans ce dernier cas, un circuit breaker est plus utile.
- **Source** : `S-AMZ` (« Timeouts, retries, and backoff with jitter »), `S-RI2`, `S-STRIPE-IDEM`, `S-SRE`.
- **Simuler et mesurer** : avec `Toxiproxy`, provoquer des erreurs aléatoires et mesurer le taux de succès, le nombre total de tentatives et la charge envoyée à la dépendance. Comparer sans jitter et avec jitter. Le critère est un succès amélioré sans emballement.

### 6.3 Circuit breaker

- **Problème** : quand une dépendance échoue systématiquement, continuer à l'appeler gaspille des ressources et aggrave la panne.
- **Fonctionnement** : un compteur d'échecs fait passer le circuit de fermé à ouvert. Quand il est ouvert, les appels échouent vite ou utilisent un fallback. Après un délai, quelques appels de test (half-open) décident de refermer ou de rouvrir.
- **Compromis** : le seuil et la fenêtre sont difficiles à régler. Un circuit trop sensible coupe un service qui se remet. Un fallback peut masquer une panne ou servir des données fausses. L'état est local à une instance.
- **Quand ne pas l'utiliser** : dépendance critique sans fallback où il vaut mieux attendre, ou erreurs définitives. Ne pas ajouter un circuit breaker sans observabilité.
- **Source** : `S-RI2` (circuit breaker), `S-AMZ` (approche résiliente), `S-BM2` (resiliency), `S-SRE`.
- **Simuler et mesurer** : avec `WireMock`, faire échouer une dépendance, vérifier l'ouverture du circuit, mesurer la latence et les ressources économisées, puis rétablir et mesurer le temps de fermeture. Le critère est d'éviter l'emballement sans bloquer la reprise.

### 6.4 Bulkhead

- **Problème** : une dépendance lente consomme tout le pool de threads ou de connexions, et les autres fonctionnalités tombent aussi.
- **Fonctionnement** : isoler les ressources par type d'appel ou par client : pools séparés, limites de concurrence, files dédiées. Une panne reste confinée à un compartiment.
- **Compromis** : moins de mutualisation, donc des ressources parfois inutilisées. Le dimensionnement est délicat. Trop de compartiments compliquent l'exploitation.
- **Quand ne pas l'utiliser** : très peu de trafic, ou ressources déjà isolées par service. Ne pas isoler au point de ne plus pouvoir absorber un pic légitime.
- **Source** : `S-RI2` (bulkhead), `S-BM2`, `S-SRE` (isolation et pannes en cascade), `S-AMZ`.
- **Simuler et mesurer** : sous charge, saturer une dépendance et vérifier que les autres endpoints restent disponibles. Mesurer la latence et le taux d'erreur par compartiment. Le critère est la containment : la panne ne doit pas devenir globale.

### 6.5 Rate limiting et load shedding

- **Problème** : un client, un bot ou un pic dépasse la capacité et dégrade le service pour tous.
- **Fonctionnement** : le rate limiting borne le débit par utilisateur, par clé ou par endpoint (token bucket, fenêtre). Le load shedding refuse ou abandonne les requêtes les moins importantes quand la capacité est atteinte, pour protéger le reste.
- **Compromis** : des limites trop basses rejettent des utilisateurs légitimes ; trop hautes, elles ne protègent rien. Le compteur distribué ajoute de la latence et un état partagé. Le shedding doit choisir quoi sacrifier, ce qui est un choix produit.
- **Quand ne pas l'utiliser** : système sans risque de surcharge, ou trafic interne déjà régulé. Ne pas utiliser le rate limiting comme substitut à un dimensionnement correct.
- **Source** : `S-STRIPE-RL` (token bucket et limites), `S-AMZ` (load shedding), `S-SDI1` (rate limiter), `S-RI2`, `S-SRE`.
- **Simuler et mesurer** : avec `k6`, envoyer un trafic au-delà de la limite et mesurer le taux de `429`, la latence des requêtes acceptées et la charge base. Vérifier qu'un client abusif ne dégrade pas les autres. Le critère est la protection du service, pas le nombre de rejets.

### 6.6 Dégradation

- **Problème** : une fonctionnalité secondaire en panne ne doit pas rendre tout le produit inutilisable.
- **Fonctionnement** : définir des niveaux de service : fonctionnalités critiques toujours disponibles, fonctionnalités secondaires désactivables, réponses de secours (cache, valeur par défaut, contenu partiel). Un interrupteur permet de dégrader volontairement.
- **Compromis** : le produit n'est plus complet ; il faut décider quoi sacrifier et le dire aux utilisateurs. Les chemins de secours doivent être testés, sinon ils sont faux.
- **Quand ne pas l'utiliser** : fonctionnalité unique et critique sans substitut, ou système où une réponse partielle est dangereuse (paiement, santé).
- **Source** : `S-RI2`, `S-SRE`, `S-BSRS` (concevoir pour la récupération), `S-BM2`.
- **Simuler et mesurer** : désactiver une dépendance et mesurer le taux de succès des parcours critiques, la latence et la qualité perçue. Vérifier que le fallback est réellement exercé. Le critère est que le parcours principal reste utilisable.

### 6.7 Failover

- **Problème** : une instance, une zone ou une base tombe ; le service doit continuer.
- **Fonctionnement** : une copie de secours prend le relais. Le basculement peut être automatique (détection de panne, élection) ou manuel. Il faut un chemin réseau, des données répliquées et une procédure testée.
- **Compromis** : le basculement prend du temps et peut perdre des données si la réplication est asynchrone. Un split-brain est possible sans quorum. Le coût d'une copie inactive est élevé.
- **Quand ne pas l'utiliser** : service dont l'indisponibilité courte est acceptable, ou absence de procédure de test. Un failover non testé est une fausse assurance.
- **Source** : `S-SRE`, `S-BSRS`, `S-DDIA` (réplication et basculement), `S-BM2`, `S-K8S`.
- **Simuler et mesurer** : tuer l'instance active ou couper une zone, mesurer le temps de détection, le temps de basculement, la perte de données et le temps de retour à la normale. Refaire l'exercice régulièrement. Le critère est un objectif de rétablissement mesuré, pas une intention.

### 6.8 Multi-région

- **Problème** : les utilisateurs sont répartis dans le monde, et une région entière peut tomber.
- **Fonctionnement** : déployer dans plusieurs régions, router les utilisateurs vers la plus proche, répliquer les données. Les écritures peuvent être centralisées, régionales ou répliquées avec un compromis de cohérence.
- **Compromis** : la latence de réplication, la cohérence, le coût et la complexité explosent. Les conflits d'écriture doivent être gérés. La conformité peut imposer la localisation des données.
- **Quand ne pas l'utiliser** : utilisateurs dans une seule région, budget limité, ou besoin de cohérence forte globale sans mesure. Ne pas commencer multi-région.
- **Source** : `S-DDIA` (réplication multi-région), `S-SRE`, `S-BSRS`, `S-SDI2` (Maps), `S-COCKROACH`.
- **Simuler et mesurer** : sur la machine de labo, simuler deux « régions » avec `Toxiproxy` et une latence artificielle. Mesurer la latence d'écriture, le retard de réplication et le comportement en cas de coupure. Le multi-région réel se justifie par des mesures de latence utilisateur, pas par la mode.

### 6.9 Chaos engineering

- **Problème** : on ne sait pas comment le système se comporte quand une dépendance tombe, car on ne teste jamais la panne.
- **Fonctionnement** : formuler une hypothèse d'état stable, injecter une panne contrôlée (latence, coupure, arrêt), observer, comparer à l'hypothèse, puis restaurer. Le rayon d'action (blast radius) doit être limité et connu.
- **Compromis** : une expérience mal cadrée peut provoquer un incident réel. Il faut de l'observabilité, des garde-fous et une procédure d'arrêt. Le chaos n'a de sens que si le système est réversible.
- **Quand ne pas l'utiliser** : pas d'observabilité, pas de sauvegarde, pas de fenêtre, ou machine de labo partagée sans isolation. Sur cette machine de labo, on commence par `Toxiproxy` sur un service de test, jamais sur la production.
- **Source** : `S-CE`, `S-CHAOS-PRINCIPLES`, `S-CHAOS-MESH`, `S-LITMUS`, `S-TOXIPROXY`, `S-SRE` (tests de fiabilité).
- **Simuler et mesurer** : commencer par une seule dépendance de test, une seule instance, un rayon d'action d'une requête. Mesurer le taux d'erreur, la latence et la récupération. Arrêter dès que l'impact dépasse le périmètre. Documenter l'hypothèse et le résultat.

---

## 8. Famille 7 — API

**Question de la famille** : comment exposer le système aux clients sans coupler leur évolution à la nôtre ?

```mermaid
flowchart LR
    C1["Web"] --> BFF["BFF web"]
    C2["Mobile"] --> BFF
    BFF --> G["API gateway"]
    G --> S1["Service REST"]
    G --> S2["Service gRPC"]
    G --> S3["GraphQL"]
    S1 --> DB[("Base")]
    S2 --> DB
    S3 --> DB
    S1 -.-> WH["Webhooks"]
    S1 -.-> WS["WebSocket / SSE"]
```

### 7.1 REST

- **Problème** : exposer des ressources de manière simple, cacheable et compréhensible par des clients variés.
- **Fonctionnement** : des ressources identifiées par des URL, manipulées par des méthodes HTTP (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). Les codes de statut portent le résultat ; les erreurs suivent un format commun. La pagination, le filtrage et le tri sont explicites.
- **Compromis** : les besoins spécifiques d'un écran peuvent demander plusieurs appels (sur-fetch ou sous-fetch). La version et l'évolution sont à gérer. Les transactions multi-ressources ne sont pas naturelles.
- **Quand ne pas l'utiliser** : besoin de streaming bidirectionnel, de messages binaires compacts, ou d'une agrégation très spécifique à un client (un BFF peut répondre).
- **Source** : `S-AIP`, `S-ZALANDO-API`, `S-RFC9457`, `S-SDI1`, `S-BM2`.
- **Simuler et mesurer** : mesurer le nombre d'allers-retours par écran, la taille des réponses, la latence p95 et le taux d'erreur. Un endpoint « rapide » qui exige cinq appels n'est pas rapide pour l'utilisateur.

### 7.2 GraphQL

- **Problème** : les clients ont des besoins de données différents et subissent le sur-fetch ou le sous-fetch de REST.
- **Fonctionnement** : le client envoie une requête décrivant exactement les champs voulus. Un serveur résout chaque champ, parfois en appelant plusieurs services. Un schéma typé décrit le contrat.
- **Compromis** : la flexibilité rend le cache HTTP plus difficile, favorise des requêtes coûteuses et un problème de N+1 côté résolveurs. Il faut limiter la profondeur et la complexité. La fédération ajoute de la gouvernance.
- **Quand ne pas l'utiliser** : API simple, besoins homogènes, cache HTTP critique, ou équipe qui ne peut pas opérer un serveur GraphQL et sa sécurité.
- **Source** : **non couvert par une entrée dédiée de `SOURCES.md`**. Sources les plus proches : `S-AIP`, `S-ZALANDO-API`, `S-BM2` (communication), `S-HPBN` (HTTP). À traiter comme **non vérifié** tant qu'une source dédiée n'est pas ajoutée.
- **Simuler et mesurer** : mesurer la taille de réponse et le nombre d'appels base par requête GraphQL, puis comparer avec des endpoints REST équivalents. Ajouter une limite de complexité et mesurer l'effet. Le critère est le coût serveur par requête client, pas la satisfaction du frontend seule.

### 7.3 gRPC

- **Problème** : les services internes ont besoin d'appels rapides, typés et binaires, avec streaming.
- **Fonctionnement** : le contrat est défini dans un fichier de protocole ; le code client et serveur est généré. Le transport est HTTP/2, avec des messages binaires et plusieurs modes de streaming.
- **Compromis** : moins pratique dans un navigateur sans passerelle, écosystème d'outils différent, compatibilité de schéma à gérer. Le binaire est moins lisible en débogage. Les erreurs et les délais doivent être standardisés.
- **Quand ne pas l'utiliser** : API publique destinée à des clients variés, petite équipe sans outillage, ou besoin de simplicité de débogage. REST peut suffire.
- **Source** : `S-GRPC`, `S-BM2`, `S-DDIA` (RPC), `S-HPBN` (HTTP/2).
- **Simuler et mesurer** : comparer un même appel en REST/JSON et en gRPC sur la latence, la taille des messages et le CPU. Mesurer le comportement sous streaming. Le gain doit être réel pour le cas d'usage, pas théorique.

### 7.4 WebSocket

- **Problème** : le serveur doit pousser des messages au client en temps réel, sans que le client interroge en boucle.
- **Fonctionnement** : après une poignée de main HTTP, la connexion devient bidirectionnelle et reste ouverte. Le serveur et le client échangent des trames. L'état de connexion est porté par le serveur, donc le routage et la présence deviennent des problèmes distribués.
- **Compromis** : chaque connexion consomme de la mémoire et un descripteur ; le passage à l'échelle demande un routage entre instances. Les proxies et les timeouts peuvent couper les connexions. La reconnexion et la reprise de messages doivent être conçues.
- **Quand ne pas l'utiliser** : mises à jour peu fréquentes (SSE ou polling suffit), besoin de cache HTTP, ou contrainte réseau qui bloque les connexions longues.
- **Source** : `S-RFC6455`, `S-HPBN` (chapitre WebSocket), `S-DISCORD-T`, `S-SLACK`, `S-SDI1` (chat).
- **Simuler et mesurer** : avec `k6` ou `Artillery`, ouvrir un grand nombre de connexions de test, mesurer la mémoire par connexion, la latence de diffusion, le temps de reconnexion et le taux de messages perdus. Ne pas dépasser les limites de la machine de labo partagée.

### 7.5 Server-Sent Events (SSE)

- **Problème** : le serveur doit pousser un flux d'événements unidirectionnel (notifications, progression, tokens du modèle) sans la complexité d'un WebSocket.
- **Fonctionnement** : une réponse HTTP reste ouverte et envoie des événements texte. Le navigateur les reçoit et peut se reconnecter automatiquement avec un identifiant de reprise.
- **Compromis** : unidirectionnel seulement, texte, et une connexion par client. Les proxies doivent être configurés pour ne pas tamponner. Le nombre de connexions reste un coût.
- **Quand ne pas l'utiliser** : besoin de messages client → serveur fréquents (WebSocket), ou flux binaire.
- **Source** : `S-HPBN` (chapitre SSE), `S-RFC6455` (comparaison), `S-ANTHROPIC` (streaming de réponses), `S-VLLM`.
- **Simuler et mesurer** : mesurer le temps jusqu'au premier événement, le débit d'événements, la mémoire par connexion et le comportement à la reconnexion. Vérifier qu'un proxy ne retient pas les événements.

### 7.6 Webhooks

- **Problème** : un système externe doit être prévenu d'un événement sans interroger l'API en boucle.
- **Fonctionnement** : le système émet une requête HTTP vers une URL fournie par l'abonné. La requête est signée pour prouver l'origine. L'abonné répond vite et traite en asynchrone. Les échecs sont réessayés.
- **Compromis** : l'abonné peut être indisponible, lent, ou recevoir deux fois. La sécurité repose sur la signature et la vérification. Les webhooks sont difficiles à déboguer et à observer.
- **Quand ne pas l'utiliser** : besoin de livraison garantie sans idempotence côté abonné, ou système interne où un appel direct suffit.
- **Source** : `S-STRIPE-IDEM` (rejeu et clés), `S-AMZ` (retries), `S-ZALANDO-API` (événements), `S-BM2`.
- **Simuler et mesurer** : avec `WireMock`, simuler un abonné lent ou en erreur, mesurer le nombre de tentatives, les doublons, le temps de livraison et la charge. Vérifier la signature et l'idempotence. Le critère est zéro perte et zéro effet double.

### 7.7 Pagination

- **Problème** : renvoyer une collection entière épuise la mémoire et la bande passante.
- **Fonctionnement** : deux familles : par décalage (`LIMIT`/`OFFSET`) ou par curseur (clé du dernier élément). Le curseur est plus stable quand les données changent et plus rapide sur de grands volumes. La réponse contient un moyen d'obtenir la page suivante.
- **Compromis** : le décalage est simple mais ralentit et peut sauter ou répéter des éléments. Le curseur est plus complexe, ne permet pas d'aller à une page arbitraire, et exige une clé de tri stable.
- **Quand ne pas l'utiliser** : très petites collections, ou besoin d'accès direct à une page numérotée. Même dans ce cas, borner la taille.
- **Source** : `S-AIP` (pagination), `S-ZALANDO-API`, `S-POSTGRES`, `S-SDI1`.
- **Simuler et mesurer** : sur un grand jeu de données, comparer `OFFSET` et curseur sur la latence et la stabilité pendant des insertions. Mesurer le temps de la page lointaine. Le critère est la latence de la dernière page et l'absence de doublons.

### 7.8 Versionnement

- **Problème** : l'API doit évoluer sans casser les clients existants.
- **Fonctionnement** : plusieurs stratégies : version dans l'URL, dans un en-tête, ou évolution compatible sans version (ajout de champs, dépréciation progressive). La bonne stratégie est celle que les clients peuvent suivre.
- **Compromis** : plusieurs versions à maintenir et à tester. Une version dans l'URL est visible mais duplique les routes. L'évolution compatible est plus propre mais demande de la discipline.
- **Quand ne pas l'utiliser** : API interne jetable, ou client unique mis à jour en même temps. Ne pas versionner pour le plaisir.
- **Source** : `S-AIP` (évolution), `S-ZALANDO-API` (compatibilité), `S-BM2` (contrats), `S-FOWLER-MICRO`.
- **Simuler et mesurer** : faire tourner une ancienne version du client contre la nouvelle API et mesurer les erreurs. Mesurer le coût de maintenance de deux versions. Le critère est zéro rupture non annoncée.

### 7.9 API gateway

- **Problème** : les clients appellent de nombreux services ; il faut un point d'entrée pour l'authentification, le rate limiting, le routage et l'observabilité.
- **Fonctionnement** : une passerelle reçoit les requêtes, vérifie les jetons, applique les quotas, route vers le bon service, et collecte des métriques. Elle peut aussi agréger ou transformer.
- **Compromis** : point de défaillance et goulot potentiel ; la logique métier qui s'y accumule la rend difficile à maintenir. La latence s'ajoute. Les règles de routage deviennent un langage à part.
- **Quand ne pas l'utiliser** : peu de services, pas de besoin d'authentification centralisée, ou équipe qui ne peut pas l'exploiter. Un reverse proxy suffit souvent.
- **Source** : `S-KONG`, `S-APISIX`, `S-ENVOY`, `S-TRAEFIK`, `S-BM2`, `S-FOWLER-MICRO`.
- **Simuler et mesurer** : placer une passerelle devant deux services, mesurer la latence ajoutée, le débit, le comportement quand un service tombe et la lisibilité des métriques. Le critère est un gain d'exploitation réel.

### 7.10 BFF (Backend for Frontend)

- **Problème** : chaque client (web, mobile, montre) a des besoins différents, et un seul API générique finit par satisfaire mal tout le monde.
- **Fonctionnement** : un backend dédié à un type de client agrège, adapte et met en cache les réponses des services. Le client parle à son BFF, pas directement à dix services.
- **Compromis** : un BFF par client, donc plus de code à maintenir. Il peut devenir un monolithe caché. La duplication de logique entre BFF doit être limitée.
- **Quand ne pas l'utiliser** : un seul client, API simple, ou équipe trop petite pour maintenir plusieurs backends.
- **Source** : `S-BM2`, `S-FOWLER-MICRO`, `S-SAHP`, `S-SDI1`.
- **Simuler et mesurer** : mesurer le nombre d'appels et la latence par écran avec et sans BFF, ainsi que la charge sur les services. Le critère est la réduction des allers-retours client sans dupliquer la logique métier.

---

## 9. Famille 8 — Architecture

**Question de la famille** : comment découper le code et les équipes sans créer plus de problèmes que le monolithe ?

```mermaid
flowchart TD
    M["Monolithe simple"] --> MM["Monolithe modulaire"]
    MM --> H["Hexagonale / ports et adaptateurs"]
    MM --> D["DDD / bounded contexts"]
    D --> MS["Microservices"]
    MS --> SM["Service mesh"]
    M --> SL["Serverless"]
    MM --> ED["Event-driven"]
    MS --> ED
```

**Règle** : on ne passe pas d'un style à l'autre parce qu'il est à la mode. On le fait quand un problème mesuré (couplage de déploiement, frontière d'équipe, besoin de scaling indépendant, panne qui se propage) le justifie.

### 8.1 Monolithe modulaire

- **Problème** : un monolithe en couches mélange les domaines, et un découpage en microservices serait prématuré.
- **Fonctionnement** : une seule application déployable, mais des modules internes explicites avec des frontières et des contrats. Un module ne parle pas aux tables d'un autre ; il passe par une interface. Les modules peuvent être extraits plus tard.
- **Compromis** : les frontières sont logiques, donc faciles à contourner. Un déploiement unique ralentit à mesure que l'équipe grandit. Le couplage peut revenir sans discipline.
- **Quand ne pas l'utiliser** : plusieurs équipes qui doivent déployer indépendamment, ou besoin de scaling très différent par domaine. Même dans ce cas, commencer modulaire aide à découper.
- **Source** : `S-FSA`, `S-SAHP`, `S-M2M` (strangler fig), `S-LDDD`, `S-NEST`.
- **Simuler et mesurer** : mesurer le temps de build, le temps de déploiement, le nombre de modules modifiés par changement, et le rayon d'action d'une panne. Un monolithe modulaire bien mesuré est souvent plus rapide qu'un microservice mal découpé.

### 8.2 Architecture hexagonale (ports et adaptateurs)

- **Problème** : le domaine métier dépend du framework, de la base et du transport, donc il est difficile à tester et à faire évoluer.
- **Fonctionnement** : le domaine expose des ports (interfaces) ; les adaptateurs implémentent ces ports pour HTTP, base, file, etc. Les dépendances pointent vers le domaine, pas l'inverse.
- **Compromis** : plus de fichiers et d'indirections. Une mauvaise compréhension produit des couches vides. Le mapping entre domaine et base coûte du code.
- **Quand ne pas l'utiliser** : script jetable, CRUD trivial, ou équipe qui n'applique pas la discipline. Ne pas transformer l'hexagonal en cérémonie.
- **Source** : `S-CA`, `S-LDDD`, `S-BITLOOPS`, `S-NEST`.
- **Simuler et mesurer** : mesurer le temps d'écriture des tests de domaine sans base, le temps de changement d'un adaptateur, et le nombre de dépendances du domaine vers l'extérieur. Le critère est la testabilité et l'isolation, pas le nombre de dossiers.

### 8.3 DDD (Domain-Driven Design)

- **Problème** : le logiciel ne correspond plus au métier ; les modèles sont confus et les frontières arbitraires.
- **Fonctionnement** : langage ubiquitaire, sous-domaines, bounded contexts, agrégats, événements de domaine. Le découpage suit le métier et les équipes, pas les tables.
- **Compromis** : demande du temps avec les experts métier, de la modélisation et de la discipline. Les agrégats mal choisis créent des verrous. Le DDD n'est pas nécessaire pour tout.
- **Quand ne pas l'utiliser** : domaine simple, CRUD, absence d'expert métier disponible, ou équipe qui veut juste livrer vite. `S-LDDD` insiste sur le « quand ne pas ».
- **Source** : `S-LDDD`, `S-DDD`, `S-FOWLER-BC`, `S-SAHP`, `S-M2M`.
- **Simuler et mesurer** : mesurer la taille des agrégats, la fréquence des conflits d'écriture, la durée des transactions et le nombre de contextes. Un agrégat trop gros se mesure par les verrous et les timeouts.

### 8.4 Microservices

- **Problème** : des équipes et des domaines ont besoin de déployer, scaler et échouer indépendamment.
- **Fonctionnement** : services autonomes, déployés séparément, communiquant par API ou événements. Chaque service possède ses données. L'infrastructure doit suivre : découverte, passerelle, observabilité, CI/CD, environnements.
- **Compromis** : latence réseau, cohérence à terme, debugging distribué, duplication, coût d'exploitation. Un mauvais découpage crée un « monolithe distribué ». La migration demande des années.
- **Quand ne pas l'utiliser** : petite équipe, domaine mal compris, absence d'observabilité et de CI/CD, ou monolithe modulaire qui suffit. Ne pas commencer par des microservices.
- **Source** : `S-BM2`, `S-M2M`, `S-MP`, `S-SAHP`, `S-FOWLER-MICRO`, `S-UBER` (DOMA), `S-OPENAI-K8S`.
- **Simuler et mesurer** : mesurer le nombre d'appels réseau par parcours, la latence p95 de bout en bout, le taux d'échec partiel et le rayon d'action d'une panne. Comparer avec un monolithe modulaire sur le même parcours. Le critère est le gain d'autonomie, pas le nombre de services.

### 8.5 Service mesh

- **Problème** : avec de nombreux services, il faut gérer mTLS, retries, timeouts, routage et télémétrie sans réécrire chaque service.
- **Fonctionnement** : un proxy sidecar (ou un mode sans sidecar) s'interpose dans les communications. Le plan de contrôle distribue la configuration ; le plan de données applique les règles.
- **Compromis** : complexité opérationnelle, latence et ressources par proxy, courbe d'apprentissage. Un mesh mal configuré peut casser le trafic. Ce n'est pas une solution à un mauvais découpage.
- **Quand ne pas l'utiliser** : peu de services, pas de besoin de mTLS partout, ou équipe sans capacité Kubernetes. `Envoy` seul peut suffire.
- **Source** : `S-ENVOY`, `S-K8S`, `S-CNCF`, `S-BM2`, `S-SRE`.
- **Simuler et mesurer** : plus tard, sur `k3s`, mesurer la latence ajoutée par proxy, la consommation mémoire, le comportement pendant une rotation de certificats et le temps de propagation d'une règle. Le critère est un gain de sécurité et d'observabilité qui justifie le coût.

### 8.6 Serverless

- **Problème** : la charge est irrégulière ou majoritairement au repos, et on ne veut pas payer des serveurs inactifs ni gérer l'infrastructure.
- **Fonctionnement** : le fournisseur exécute une fonction à la demande, la met à l'échelle et facture à l'usage. L'état est externalisé (stockage objet, base, file). Les limites de durée et de mémoire sont imposées.
- **Compromis** : démarrage à froid, limites d'exécution, dépendance au fournisseur, debugging plus difficile, coût imprévisible à très forte charge continue. Les connexions base doivent être gérées avec soin.
- **Quand ne pas l'utiliser** : charge continue élevée, traitement long, besoin de contrôle bas niveau, ou contraintes réseau fortes. Sur la machine de labo, `LocalStack` et `Knative` servent à **émuler**, pas à produire.
- **Source** : `S-KNATIVE`, `S-OPENFAAS`, `S-LOCALSTACK`, `S-SDI1` (stockage objet), `S-BM2`.
- **Simuler et mesurer** : avec `LocalStack` (Lambda/SQS/S3 émulés) ou `Knative`, mesurer le temps de démarrage à froid, la latence p95 à faible charge et le coût par requête. Comparer avec un service toujours allumé. Le critère est le point d'équilibre entre inactivité et charge.

### 8.7 Event-driven

- **Problème** : les services doivent réagir à des changements sans couplage direct et sans attendre une réponse synchrone.
- **Fonctionnement** : les producteurs publient des événements ; les consommateurs s'abonnent. Les événements peuvent être des faits (`OrderPlaced`) ou des commandes. Le schéma et la sémantique des événements deviennent le contrat.
- **Compromis** : la cohérence est à terme, les doublons et l'ordre doivent être gérés, le débogage traverse plusieurs services, et le schéma évolue. L'observabilité est indispensable.
- **Quand ne pas l'utiliser** : besoin de réponse synchrone simple, absence d'idempotence, ou événements sans consommateur réel. Un appel direct est parfois plus simple.
- **Source** : `S-BM2`, `S-MP`, `S-KAFKA-DOC`, `S-DAPR`, `S-TEMPORAL`, `S-NATS`.
- **Simuler et mesurer** : mesurer le retard de bout en bout entre l'action et la réaction, le taux de doublons, le taux d'échec et la profondeur de file. Le critère est un retard métier acceptable et un état final correct.

---

## 10. Famille 9 — Temps réel

**Question de la famille** : comment envoyer un événement ou un média à des milliers de clients avec une latence faible, sans perdre l'ordre ni saturer le serveur ?

```mermaid
flowchart TD
    A["Client"] -->|"signalisation"| S["Serveur de signalisation"]
    S -->|"WebRTC"| SFU["SFU / MCU"]
    A -->|"WebSocket"| W["Passerelle temps réel"]
    W --> P["Présence / pub-sub"]
    A -->|"HLS / DASH"| CDN["CDN et segments"]
    SFU --> A2["Autres clients"]
    CDN --> A2
```

### 9.1 WebSocket à grande échelle

- **Problème** : des dizaines de milliers de connexions persistantes doivent être réparties, routées et surveillées.
- **Fonctionnement** : les connexions sont réparties entre plusieurs passerelles. Un registre (Redis, NATS, etcd) associe un utilisateur à l'instance qui détient sa connexion. Un message destiné à un utilisateur est routé vers la bonne instance, ou diffusé via un canal de pub/sub. Les connexions sont surveillées par heartbeat.
- **Compromis** : la mémoire par connexion, les descripteurs de fichiers, la reconnexion en masse, le routage et la présence deviennent des problèmes distribués. Les déploiements doivent drainer les connexions. Un redémarrage peut provoquer une tempête de reconnexions.
- **Quand ne pas l'utiliser** : mises à jour peu fréquentes, ou besoin de diffusion de médias (WebRTC est plus adapté). Ne pas ouvrir des WebSockets pour du simple polling.
- **Source** : `S-RFC6455`, `S-HPBN`, `S-DISCORD-T`, `S-SLACK`, `S-SDI1` (chat), `S-NATS`, `S-REDIS`.
- **Simuler et mesurer** : avec `k6` ou `Artillery`, ouvrir des connexions par paliers, mesurer mémoire par connexion, latence de diffusion, taux de reconnexion et charge du registre. Tester un redémarrage d'instance et mesurer la tempête. Ne pas dépasser les limites de la machine de labo partagée.

### 9.2 Présence

- **Problème** : savoir qui est en ligne, dans quel salon, et depuis quel appareil, sans interroger tout le monde.
- **Fonctionnement** : chaque connexion met à jour une clé de présence avec un bail (TTL). Un heartbeat renouvelle le bail. Les changements sont diffusés aux abonnés. L'état peut être reconstruit à partir des connexions actives.
- **Compromis** : les faux positifs (connexion morte non détectée) et les faux négatifs (utilisateur momentanément déconnecté) sont inévitables. Le volume de mises à jour peut être énorme. La présence multi-appareils complique le modèle.
- **Quand ne pas l'utiliser** : pas de besoin social temps réel, ou présence calculée à la demande sur de petits volumes.
- **Source** : `S-REDIS` (TTL), `S-ETCD` (baux), `S-DISCORD-T`, `S-MATRIX`, `S-SIGNAL`, `S-SDI1`.
- **Simuler et mesurer** : simuler des connexions et des coupures, mesurer le délai de détection, le taux de fausse présence et le coût des heartbeats. Le critère est un délai de détection acceptable par le produit.

### 9.3 Géolocalisation temps réel

- **Problème** : des milliers de positions changent chaque seconde, et il faut trouver les véhicules proches, mettre à jour les cartes et calculer des ETAs.
- **Fonctionnement** : les positions arrivent par flux, sont indexées par cellule (H3, S2, geohash) ou par index spatial, et stockées dans un magasin rapide. Les requêtes de proximité lisent les cellules voisines. Un service de matching combine proximité, disponibilité et règles métier.
- **Compromis** : la fraîcheur et le volume sont énormes ; il faut décider quoi garder en mémoire et quoi persister. Les hotspots urbains créent des cellules chaudes. Les frontières de cellules demandent plusieurs lectures. La précision GPS est imparfaite.
- **Quand ne pas l'utiliser** : positions mises à jour rarement, ou besoin de simples recherches par distance sur un petit jeu de données (PostGIS suffit).
- **Source** : `S-H3`, `S-H3-REPO`, `S-S2`, `S-POSTGIS`, `S-UBER` (dispatch et H3), `S-GRAB`, `S-SDI2` (proximity, Maps).
- **Simuler et mesurer** : générer un flux de positions, mesurer le débit d'ingestion, la latence de mise à jour de l'index, le temps de requête de proximité et le déséquilibre entre cellules. Tester plusieurs tailles de cellule et mesurer les résultats manqués aux frontières.

### 9.4 WebRTC : SFU et MCU

- **Problème** : plusieurs participants doivent échanger audio et vidéo en direct avec une latence faible.
- **Fonctionnement** : en peer-to-peer, chaque participant envoie à tous les autres, ce qui ne passe pas à l'échelle. Un **SFU** (Selective Forwarding Unit) reçoit les flux et les redirige sélectivement aux participants, sans mélanger. Un **MCU** mélange les flux et envoie un seul flux composite, au prix de CPU. La signalisation, le NAT traversal (ICE/STUN/TURN) et le chiffrement complètent la pile.
- **Compromis** : le SFU consomme de la bande passante et doit choisir quelles couches/envoyer ; le MCU consomme du CPU et dégrade la flexibilité. TURN coûte de la bande passante. La qualité dépend du réseau et de l'adaptation.
- **Quand ne pas l'utiliser** : deux participants sur un bon réseau (peer-to-peer suffit), diffusion à sens unique (HLS/DASH ou WebRTC broadcast), ou besoin d'enregistrement simple sans interaction.
- **Source** : `S-WEBRTC`, `S-RFC8825`, `S-RFC8826`, `S-HPBN` (WebRTC), `S-LIVEKIT`, `S-JITSI`, `S-PION`, `S-MEDIASOUP`.
- **Simuler et mesurer** : plus tard, avec `LiveKit`, `Jitsi` ou `mediasoup` en local, mesurer le temps de connexion, la latence de bout en bout, la perte de paquets et la qualité sous `Toxiproxy`. Mesurer le CPU et la bande passante par participant. Le critère est une expérience acceptable sous perte et latence.

### 9.5 Streaming adaptatif HLS/DASH

- **Problème** : les réseaux des utilisateurs varient ; un débit fixe provoque des coupures ou gaspille de la bande passante.
- **Fonctionnement** : la vidéo est découpée en segments de quelques secondes, encodés en plusieurs qualités. Une playlist décrit les variantes. Le lecteur mesure son débit et choisit la variante suivante. HLS et DASH sont les deux grandes familles de standards.
- **Compromis** : la latence est plus élevée qu'en WebRTC ; le découpage et l'encodage coûtent du CPU et du stockage. Le changement de qualité peut être visible. La distribution passe par un CDN.
- **Quand ne pas l'utiliser** : visioconférence interactive (WebRTC), très faible latence, ou petite vidéo unique.
- **Source** : `S-RFC8216` (HLS), `S-DASHIF` (DASH), `S-NETFLIX-OC` (distribution), `S-NETFLIX`, `S-HPBN`, `S-SPOTIFY` (streaming audio).
- **Simuler et mesurer** : avec `ffmpeg`, produire des segments et des variantes à partir d'une petite vidéo, servir avec un cache local, puis mesurer le temps de démarrage, le nombre de changements de qualité et la bande passante. `ffmpeg` est un outil de test, pas une charge de production.

---

## 11. Famille 10 — ML

**Question de la famille** : comment servir un modèle d'apprentissage automatique avec une latence acceptable, un coût maîtrisé et des réponses utiles ?

```mermaid
flowchart LR
    U["Utilisateur"] --> G["Passerelle du modèle"]
    G --> C{"Cache sémantique<br/>ou réponse proche ?"}
    C -->|Oui| R["Réponse rapide"]
    C -->|Non| Q["File GPU"]
    Q --> M["Modèle"]
    M --> S["Streaming de tokens"]
    S --> U
    M --> K[("Cache KV")]
    RAG["RAG"] --> G
    DB[("Documents")] --> RAG
```

### 10.1 Inférence

- **Problème** : exécuter un modèle coûte cher en calcul et en mémoire, et la latence dépend de la taille du modèle et de la longueur de la réponse.
- **Fonctionnement** : le modèle traite un prompt et génère des tokens un par un. Le serving regroupe les requêtes (batching), gère la mémoire du cache d'attention (KV cache), et choisit des stratégies de parallélisme. Le temps jusqu'au premier token et le débit de tokens sont les deux métriques clés.
- **Compromis** : plus de batching augmente le débit mais peut augmenter la latence. La mémoire GPU limite la taille du lot et la longueur de contexte. Un modèle plus gros est plus capable mais plus lent et plus cher.
- **Quand ne pas l'utiliser** : tâche déterministe qui n'a pas besoin d'un modèle, ou réponse déjà calculable. Ne pas mettre un LLM là où une règle suffit.
- **Source** : `S-VLLM`, `S-VLLM-REPO`, `S-PAGED`, `S-ANYSCALE`, `S-MLS`, `S-RAY`.
- **Simuler et mesurer** : utiliser un serveur d'inférence de test ou un mock avec latence contrôlée, mesurer le temps jusqu'au premier token, les tokens par seconde, la latence p95 et la mémoire. Ne pas lancer de modèle lourd sur la machine de labo partagée sans accord.

### 10.2 Streaming de tokens

- **Problème** : attendre la fin d'une longue réponse donne l'impression que le système est bloqué.
- **Fonctionnement** : le serveur envoie les tokens au fur et à mesure, souvent via SSE ou WebSocket. Le client affiche progressivement. La génération peut être annulée par le client.
- **Compromis** : il faut gérer la reconnexion, l'annulation, les erreurs en cours de flux et le buffering des proxies. Le débit perçu dépend du premier token. Un flux interrompu peut laisser une réponse partielle.
- **Quand ne pas l'utiliser** : réponse courte ou traitement par lots où l'utilisateur n'attend pas en direct.
- **Source** : `S-ANTHROPIC`, `S-VLLM`, `S-HPBN` (SSE), `S-HF`.
- **Simuler et mesurer** : mesurer le temps jusqu'au premier token, l'intervalle entre tokens, le temps total et le taux d'annulation. Vérifier qu'un proxy ne retient pas le flux. Le critère est la perception de réactivité, pas seulement le débit global.

### 10.3 Files GPU

- **Problème** : les requêtes arrivent plus vite que la capacité GPU, et il faut arbitrer entre priorité, latence et débit.
- **Fonctionnement** : une file (par modèle, par priorité, par locataire) alimente les workers GPU. Le batching regroupe les requêtes compatibles. Les limites par locataire évitent qu'un client affame les autres. Les requêtes peuvent expirer ou être annulées.
- **Compromis** : l'attente en file s'ajoute à la latence. Un lot trop gros retarde les petites requêtes. La priorité peut affamer les basses. La capacité GPU est chère et peu élastique.
- **Quand ne pas l'utiliser** : très faible charge sans contention, ou traitement hors ligne où la latence importe peu. Même alors, une limite évite l'emballement.
- **Source** : `S-VLLM`, `S-ANYSCALE`, `S-PAGED`, `S-RAY`, `S-AMZ` (backlogs et fairness), `S-OPENAI-K8S`.
- **Simuler et mesurer** : simuler des workers à capacité limitée, mesurer le temps d'attente, le débit, le taux d'expiration et l'équité entre locataires. Tester plusieurs tailles de lot et politiques de priorité. Le critère est la latence p95 par classe de service.

### 10.4 RAG (retrieval-augmented generation)

- **Problème** : le modèle ne connaît pas les documents privés ou récents, et il hallucine quand on lui demande des faits absents.
- **Fonctionnement** : on découpe les documents en morceaux, on calcule des vecteurs, on les indexe. À la question, on recherche les morceaux proches, on les ajoute au prompt, puis le modèle génère une réponse ancrée. Un reranker peut améliorer la sélection.
- **Compromis** : la qualité dépend du découpage, de l'index et de la recherche. Le contexte coûte des tokens et de la latence. Les documents changent, il faut réindexer. La recherche vectorielle seule ne remplace pas la recherche lexicale.
- **Quand ne pas l'utiliser** : réponse contenue dans le prompt, tâche créative sans besoin de faits, ou absence de documents fiables. Ne pas ajouter du RAG pour masquer un mauvais modèle.
- **Source** : `S-MLS`, `S-ANTHROPIC`, `S-HF`, `S-VLLM`, `S-ELASTIC` (vector search), `S-OS`.
- **Simuler et mesurer** : indexer un petit corpus, mesurer le temps de recherche, le nombre de documents pertinents retrouvés, la taille du contexte et la latence de bout en bout. Comparer avec et sans reranker. Le critère est la qualité de réponse mesurée sur un jeu de questions, pas la vitesse seule.

### 10.5 Cache sémantique

- **Problème** : des questions différentes mais proches déclenchent le même calcul coûteux.
- **Fonctionnement** : on calcule l'embedding de la question, on cherche une question proche déjà répondue, et on renvoie la réponse si la similarité dépasse un seuil. Sinon on appelle le modèle et on stocke le couple.
- **Compromis** : un seuil trop bas renvoie une réponse fausse ; trop haut, le cache ne sert presque jamais. Les réponses dépendent du contexte et de la fraîcheur. L'invalidation est difficile. La similarité vectorielle n'est pas une garantie d'équivalence.
- **Quand ne pas l'utiliser** : réponses personnalisées, données fraîches, ou questions où une réponse approchante est dangereuse. Ne pas activer sans mesure du taux d'erreur.
- **Source** : **non couvert par une entrée dédiée de `SOURCES.md`**. Sources les plus proches : `S-VLLM`, `S-ANTHROPIC`, `S-HF`, `S-MLS`. À traiter comme **non vérifié** pour les détails du cache sémantique.
- **Simuler et mesurer** : construire un petit jeu de questions et de réponses de référence, mesurer le taux de succès, le taux de réponse fausse et le gain de latence. Le critère est zéro réponse fausse sur les cas critiques ; sinon, désactiver.

---

## 12. Famille 11 — Sécurité

**Question de la famille** : qui appelle, a-t-il le droit, et que voit-il des données des autres ?

```mermaid
flowchart LR
    U["Utilisateur"] --> IdP["Fournisseur d'identité"]
    IdP -->|"jeton"| A["API"]
    A --> Z["Autorisation"]
    Z --> T{"Tenant ?"}
    T --> D1["Données tenant A"]
    T --> D2["Données tenant B"]
    A --> K["Coffre de secrets"]
    A --> L["Journaux d'audit"]
```

### 11.1 Authentification et autorisation

- **Problème** : il faut prouver l'identité de l'appelant, puis décider ce qu'il peut faire.
- **Fonctionnement** : l'authentification vérifie une preuve (mot de passe, clé, jeton, certificat, facteur). L'autorisation vérifie des permissions, souvent portées par des rôles ou des attributs. Le contrôle doit être fait côté serveur, à chaque ressource, pas seulement dans l'interface.
- **Compromis** : les rôles deviennent nombreux et finissent par ne plus représenter le métier. Les jetons doivent être courts, révocables et vérifiés. Le contrôle fin ajoute de la latence et de la complexité.
- **Quand ne pas l'utiliser** : jamais « ne pas authentifier » un système exposé. Ne pas construire son propre protocole cryptographique ; utiliser des standards éprouvés.
- **Source** : `S-SE3`, `S-OWASP-ASVS`, `S-OWASP-CS`, `S-TM`, `S-BSRS`, `S-RFC8826`.
- **Simuler et mesurer** : avec des tests automatisés, vérifier qu'un utilisateur ne peut pas lire ni modifier les données d'un autre, y compris par changement d'identifiant. Mesurer la latence d'authentification et le taux d'échec. Le critère est zéro accès non autorisé, pas seulement un login qui marche.

### 11.2 OAuth et OpenID Connect

- **Problème** : déléguer l'authentification à un fournisseur d'identité sans partager le mot de passe, et obtenir un jeton accepté par les services.
- **Fonctionnement** : OAuth délègue une autorisation ; OpenID Connect ajoute une couche d'identité. Le client obtient un jeton d'accès, parfois un jeton d'identité et un jeton de rafraîchissement. Les scopes limitent les droits. La validation vérifie la signature, l'émetteur, l'audience et l'expiration.
- **Compromis** : la configuration est délicate (redirections, PKCE, scopes, rotation). Un jeton volé donne accès jusqu'à expiration. Les erreurs de validation ouvrent des failles. L'expérience utilisateur dépend du fournisseur.
- **Quand ne pas l'utiliser** : système entièrement interne avec authentification simple, ou contraintes qui interdisent un fournisseur externe. Ne pas implémenter OAuth « à la main » sans nécessité.
- **Source** : `S-OWASP-CS` (fiches OAuth/JWT), `S-SE3`, `S-OWASP-ASVS`, `S-BSRS`. **Les RFC OAuth/OIDC ne sont pas listées dans `SOURCES.md`** : à vérifier avant de citer un numéro ou un titre.
- **Simuler et mesurer** : avec `WireMock`, simuler un fournisseur d'identité et tester les cas : jeton expiré, mauvaise audience, mauvaise signature, scope insuffisant, redirection invalide. Mesurer la latence de validation. Le critère est le refus correct de chaque cas.

### 11.3 Gestion des secrets

- **Problème** : les clés, mots de passe et certificats traînent dans le code, les variables ou les journaux.
- **Fonctionnement** : stocker les secrets dans un coffre, les injecter à l'exécution, les faire tourner, et limiter l'accès par identité. Ne jamais les écrire dans le dépôt ni dans les logs. Les secrets de courte durée sont préférables.
- **Compromis** : un coffre est un composant critique à sécuriser et à sauvegarder. La rotation peut casser des services mal configurés. L'injection ajoute une étape de déploiement.
- **Quand ne pas l'utiliser** : jamais de secret en clair. Pour un petit projet, des variables d'environnement bien protégées peuvent suffire au début, mais pas dans le dépôt.
- **Source** : `S-BSRS`, `S-SE3`, `S-OWASP-ASVS`, `S-OWASP-CS`, `S-12FACTOR` (configuration).
- **Simuler et mesurer** : auditer le dépôt et les journaux pour détecter des secrets, tester la rotation d'une clé sans coupure, et vérifier qu'un secret révoqué est bien refusé. Le critère est zéro secret dans le dépôt et une rotation testée.

### 11.4 Multi-tenant

- **Problème** : plusieurs clients partagent la même infrastructure, et il faut garantir l'isolation des données et l'équité de la charge.
- **Fonctionnement** : trois modèles classiques : base séparée par tenant, schéma séparé, ou lignes partagées avec un identifiant de tenant. L'isolation peut aussi être renforcée par des clés de chiffrement par tenant. Le code doit filtrer par tenant à chaque requête, et les tests doivent vérifier l'absence de fuite.
- **Compromis** : une base par tenant coûte cher et complique les migrations ; les lignes partagées sont économiques mais risquent une fuite si un filtre est oublié. Un tenant très gros peut affamer les autres. La facturation et les quotas ajoutent de la complexité.
- **Quand ne pas l'utiliser** : un seul client, ou données qui doivent être physiquement séparées pour des raisons réglementaires. Dans ce dernier cas, le modèle « base par tenant » peut être imposé.
- **Source** : `S-AMZ` (« Fairness in multi-tenant systems »), `S-SLACK` (cache multi-tenant), `S-SAHP` (propriété des données), `S-OWASP-ASVS`.
- **Simuler et mesurer** : créer deux tenants, tenter d'accéder aux données de l'autre par identifiant, par recherche et par export. Sous charge, mesurer la latence et le débit par tenant, et vérifier qu'un tenant lourd ne bloque pas les autres. Le critère est l'isolation prouvée par des tests, pas supposée par le code.

---

## 13. Famille 12 — Observabilité

**Question de la famille** : comment savoir ce qui se passe sans reproduire le bug en local ?

```mermaid
flowchart LR
    A["Application"] --> L["Logs"]
    A --> M["Métriques"]
    A --> T["Traces"]
    L --> S["Stockage"]
    M --> S
    T --> S
    S --> D["Tableaux de bord"]
    S --> AL["Alertes"]
    AL --> H["Humain"]
    D --> H
```

### 12.1 Logs

- **Problème** : on a besoin de comprendre un événement précis, avec son contexte, après coup.
- **Fonctionnement** : écrire des événements structurés (JSON) avec un identifiant de corrélation, un niveau, un horodatage et les champs utiles. Centraliser la collecte, indexer, et définir une rétention.
- **Compromis** : trop de logs coûte cher et noie l'information ; trop peu ne permet pas de diagnostiquer. Les données personnelles ne doivent pas être loguées. Le volume peut saturer le disque.
- **Quand ne pas l'utiliser** : ne pas logger chaque boucle interne. Ne pas utiliser les logs comme base de données.
- **Source** : `S-SRE` (monitoring), `S-SREW`, `S-OTEL-DOC`, `S-SP2`, `S-12FACTOR` (logs).
- **Simuler et mesurer** : mesurer le volume par requête, le coût de stockage, le temps de recherche d'un incident et le taux de logs sans identifiant de corrélation. Le critère est de pouvoir reconstituer un parcours en quelques minutes.

### 12.2 Métriques

- **Problème** : on a besoin de chiffres agrégés, peu coûteux, pour voir les tendances et alerter.
- **Fonctionnement** : des compteurs, jauges et histogrammes sont exposés puis collectés périodiquement. Les étiquettes permettent de filtrer. Les histogrammes donnent des percentiles.
- **Compromis** : la cardinalité des étiquettes peut exploser la mémoire et le stockage. Les moyennes masquent les queues. Une métrique mal nommée devient inutilisable. L'agrégation perd le détail.
- **Quand ne pas l'utiliser** : besoin d'un détail par événement (logs ou traces), ou très faible volume où un simple journal suffit.
- **Source** : `S-PROM`, `S-PROM-DOC`, `S-SRE`, `S-SREW`, `S-OTEL-DOC`.
- **Simuler et mesurer** : exposer des métriques de latence, de débit, d'erreur et de saturation, mesurer le coût de collecte et la cardinalité. Vérifier qu'une alerte se déclenche sur un vrai problème et pas sur du bruit. Le critère est un signal actionnable.

### 12.3 Traces

- **Problème** : une requête traverse plusieurs services ; on ne sait pas où elle a passé son temps.
- **Fonctionnement** : un identifiant de trace et des spans relient les appels. Chaque span porte un nom, une durée, des attributs et le lien parent-enfant. L'échantillonnage limite le volume.
- **Compromis** : l'échantillonnage peut manquer l'incident rare. Le contexte doit être propagé partout, sinon la trace est coupée. Le stockage et l'instrumentation ont un coût.
- **Quand ne pas l'utiliser** : système monolithique simple, ou problème déjà localisé par les métriques. Ne pas tracer sans identifiant de corrélation.
- **Source** : `S-OTEL`, `S-OTEL-DOC`, `S-JAEGER`, `S-SREW`, `S-SP2`.
- **Simuler et mesurer** : instrumenter deux services, mesurer le temps par span, le taux de traces complètes et le surcoût de l'instrumentation. Le critère est de identifier le service lent sans deviner.

### 12.4 SLI et SLO

- **Problème** : « le système est lent » n'est pas une exigence mesurable ; il faut définir ce qu'est un bon service et un budget d'erreur.
- **Fonctionnement** : un SLI est un indicateur mesuré (latence, disponibilité, taux d'erreur). Un SLO est une cible (par exemple, un percentile sur une fenêtre). Le budget d'erreur est la marge entre la cible et 100 %. Les alertes se déclenchent sur la consommation du budget.
- **Compromis** : un SLO trop strict coûte cher ; trop laxiste ne protège pas l'utilisateur. Les fenêtres et les percentiles changent la conclusion. Un SLO sans données fiables est une fiction.
- **Quand ne pas l'utiliser** : prototype jetable. Même pour un petit service, un SLI simple évite de piloter à l'aveugle.
- **Source** : `S-SRE` (chapitres SLI/SLO et budget d'erreur), `S-SREW` (mise en pratique), `S-AMZ`, `S-BSRS`.
- **Simuler et mesurer** : définir un SLI de latence et un SLO, collecter les données sous charge, calculer le budget consommé et vérifier qu'une panne injectée le fait baisser. Le critère est que l'alerte arrive avant que l'utilisateur ne se plaigne.

### 12.5 Alertes

- **Problème** : une panne doit être signalée à un humain sans le noyer sous le bruit.
- **Fonctionnement** : une alerte relie une condition mesurée à une action. Elle doit être actionnable, avoir un propriétaire, un seuil, une fenêtre et une procédure. Les alertes de symptômes (latence, erreurs) sont préférées aux alertes de causes.
- **Compromis** : trop d'alertes provoquent la fatigue et les alertes ignorées ; trop peu laissent passer des pannes. Un seuil statique rate les variations. Les alertes doivent évoluer avec le système.
- **Quand ne pas l'utiliser** : ne pas alerter sur ce qui n'exige pas d'action humaine. Ne pas alerter sur chaque erreur individuelle.
- **Source** : `S-SRE`, `S-SREW`, `S-PROM-DOC`, `S-CHAOS-PRINCIPLES` (état stable).
- **Simuler et mesurer** : injecter une panne et mesurer le temps de détection, le nombre d'alertes et le taux de faux positifs. Refaire l'exercice après chaque changement de seuil. Le critère est une alerte utile, pas une alerte de plus.

---

## 14. Famille 13 — Déploiement

**Question de la famille** : comment livrer une nouvelle version sans casser la production et sans rendre le retour arrière impossible ?

```mermaid
flowchart LR
    C["Code"] --> CI["Intégration continue"]
    CI --> I["Image / artefact"]
    I --> K["Kubernetes ou conteneurs"]
    K --> BG["Blue/green"]
    K --> CA["Canary"]
    K --> FF["Feature flag"]
    BG --> M["Métriques"]
    CA --> M
    FF --> M
    M -->|"retour arrière"| K
```

### 13.1 Conteneurs

- **Problème** : l'application dépend de la machine, des versions et des bibliothèques ; elle marche en local et pas en production.
- **Fonctionnement** : une image contient l'application et ses dépendances. Un conteneur l'exécute de manière isolée. L'image est versionnée et déployée de façon reproductible.
- **Compromis** : l'image peut être grosse et contenir des vulnérabilités. Le stockage et le réseau ont leurs propres pièges. Un conteneur mal configuré n'est pas plus sûr qu'un processus nu. Les journaux et l'arrêt propre doivent être gérés.
- **Quand ne pas l'utiliser** : script local, ou environnement où le conteneur ajoute une complexité sans bénéfice. Ce n'est pas une obligation.
- **Source** : `S-12FACTOR`, `S-K8S`, `S-K3S`, `S-CNCF`, `S-BM2` (déploiement).
- **Simuler et mesurer** : mesurer le temps de construction, la taille de l'image, le temps de démarrage et l'empreinte mémoire. Comparer avec un processus nu. Le critère est la reproductibilité, pas la mode.

### 13.2 Kubernetes

- **Problème** : plusieurs services, plusieurs instances, des redémarrages et des déploiements fréquents demandent une orchestration.
- **Fonctionnement** : des objets décrivent l'état désiré (Deployment, Service, Ingress, ConfigMap). Le contrôleur observe et corrige l'écart. Les sondes décident du trafic et des redémarrages. Les ressources et les quotas limitent l'impact.
- **Compromis** : courbe d'apprentissage, complexité du réseau et du stockage, coût de contrôle. Un cluster mal dimensionné ou mal surveillé devient une source de panne. Tous les services n'ont pas besoin de Kubernetes.
- **Quand ne pas l'utiliser** : un seul service, une seule machine, ou équipe sans temps pour l'exploiter. `k3s` sur la machine de labo est un laboratoire, pas une obligation de production.
- **Source** : `S-K8S`, `S-K3S`, `S-KIND`, `S-CNCF`, `S-OPENAI-K8S` (problèmes à grande échelle), `S-BM2`.
- **Simuler et mesurer** : plus tard, sur `k3s`, mesurer le temps de démarrage d'un pod, le temps de déploiement, le comportement d'une sonde mal réglée et l'impact d'une limite mémoire trop basse. Le critère est la stabilité, pas le nombre d'objets.

### 13.3 Blue/green

- **Problème** : une nouvelle version doit être testée en conditions réelles sans risquer la production.
- **Fonctionnement** : deux environnements identiques, bleu et vert. La nouvelle version est déployée sur l'environnement inactif, testée, puis le trafic bascule. En cas de problème, on rebascule.
- **Compromis** : coût du double environnement, base de données souvent partagée (donc migration compatible nécessaire), et bascule pas instantanée. Le retour arrière n'est pas gratuit si le schéma a changé.
- **Quand ne pas l'utiliser** : ressources insuffisantes, base impossible à rendre compatible, ou déploiement sans risque réel.
- **Source** : `S-BM2` (déploiement), `S-SREW` (release engineering), `S-K8S`, `S-ARGOCD`.
- **Simuler et mesurer** : sur `k3s` ou avec deux ports locaux, basculer le trafic et mesurer le temps de bascule, le taux d'erreur et le temps de retour arrière. Le critère est un retour arrière testé, pas seulement une bascule réussie.

### 13.4 Canary

- **Problème** : une nouvelle version peut avoir un défaut rare ; on veut la tester sur une petite fraction du trafic.
- **Fonctionnement** : une petite partie des utilisateurs ou des requêtes reçoit la nouvelle version. On compare les métriques (erreurs, latence, conversions). Si tout va bien, on augmente progressivement ; sinon, on arrête.
- **Compromis** : il faut router par pourcentage ou par attribut, et comparer avec une base fiable. Un petit échantillon peut ne pas détecter un défaut rare. La coexistence de deux versions complique les contrats.
- **Quand ne pas l'utiliser** : changement sans risque, très faible trafic où l'échantillon n'est pas significatif, ou impossibilité de router.
- **Source** : `S-BM2`, `S-SREW`, `S-K8S`, `S-ENVOY`, `S-ARGOCD`, `S-SRE` (release).
- **Simuler et mesurer** : router 1 %, puis 10 %, puis 100 % vers la nouvelle version, mesurer les métriques par version et arrêter au premier écart significatif. Le critère est un déploiement réversible et observé.

### 13.5 Feature flags

- **Problème** : on veut activer ou désactiver une fonctionnalité sans redéployer, et tester sur un sous-ensemble d'utilisateurs.
- **Fonctionnement** : le code lit un drapeau (variable, base, service) et choisit un chemin. Les règles peuvent dépendre de l'utilisateur, du tenant ou du pourcentage. Un drapeau peut être nettoyé après généralisation.
- **Compromis** : les drapeaux s'accumulent et créent des combinaisons impossibles à tester. Un drapeau mal nommé devient une dette. La latence de lecture et la cohérence du drapeau comptent. Un kill switch mal testé ne tue rien.
- **Quand ne pas l'utiliser** : fonctionnalité permanente qui n'a pas besoin d'être activée à chaud, ou équipe qui ne nettoie jamais les drapeaux.
- **Source** : **non couvert par une entrée dédiée de `SOURCES.md`**. Sources les plus proches : `S-SREW` (release engineering), `S-BM2` (déploiement), `S-SAHP` (compromis). À traiter comme **non vérifié** pour les détails d'implémentation.
- **Simuler et mesurer** : activer un drapeau pour 1 % des utilisateurs, mesurer l'erreur et la latence par groupe, puis le désactiver. Vérifier qu'un drapeau inconnu a un comportement sûr. Le critère est de pouvoir désactiver en quelques secondes.

### 13.6 Infrastructure as Code (IaC)

- **Problème** : l'infrastructure configurée à la main n'est ni reproductible ni auditable.
- **Fonctionnement** : l'infrastructure est décrite dans des fichiers versionnés, appliqués par un outil. Git devient la source de vérité ; les changements passent par une revue et un pipeline.
- **Compromis** : il faut apprendre l'outil et gérer l'état. Un mauvais plan peut détruire des ressources. Les secrets ne doivent pas finir dans le dépôt. La dérive entre le code et le réel doit être détectée.
- **Quand ne pas l'utiliser** : une seule machine jetable, ou expérimentation locale. Même dans ce cas, un script versionné vaut mieux qu'une suite de commandes oubliées.
- **Source** : `S-ARGOCD`, `S-K8S`, `S-CNCF`, `S-12FACTOR`, `S-BSRS` (revue et automatisation).
- **Simuler et mesurer** : sur `k3s`, appliquer une configuration, la modifier, mesurer le temps de convergence et vérifier qu'une dérive est détectée. Le critère est la reproductibilité et la réversibilité, pas la quantité de YAML.

---

## 15. Annexe A — Patterns transverses complémentaires

Ces patterns recoupent plusieurs familles. Ils sont classés ici avec leur famille principale, pour ne pas alourdir les sections précédentes.

```mermaid
flowchart LR
    C["Client"] --> A["Ambassador<br/>(proxy sortant)"]
    A --> S["Service"]
    S --> SC["Sidecar<br/>(proxy entrant)"]
    S --> AD["Adapter<br/>(traduction)"]
    S --> LE["Leader election"]
    S --> SG["Scatter / gather"]
```

### A.1 Élection de leader (famille 5 — Cohérence)

- **Problème** : une seule instance doit exécuter une tâche (scheduler, migration, nettoyage), mais plusieurs instances tournent.
- **Fonctionnement** : les instances tentent d'acquérir un bail dans un service de consensus. Celle qui l'obtient devient leader et renouvelle le bail. Si elle tombe, le bail expire et une autre prend le relais. Un fencing token empêche l'ancien leader d'agir après la perte.
- **Compromis** : il faut un service de consensus disponible. Le renouvellement de bail peut échouer sous latence. Deux leaders temporaires sont possibles si le fencing n'est pas appliqué côté ressource.
- **Quand ne pas l'utiliser** : tâche idempotente qui peut tourner partout, ou système sans coordinateur. Ne pas élire un leader pour une simple exclusion mutuelle courte.
- **Source** : `S-DDS` (leader election, ownership election), `S-ETCD` (baux), `S-DBI`, `S-SRE`.
- **Simuler et mesurer** : plus tard, avec `etcd` en trois nœuds, tuer le leader et mesurer le temps de reprise, le nombre de leaders simultanés et les actions refusées par le fencing. Le critère est zéro double exécution.

### A.2 API composition (familles 2 et 7)

- **Problème** : un client a besoin d'une vue qui combine les données de plusieurs services possédant chacun sa base.
- **Fonctionnement** : un composeur appelle les services et assemble la réponse. Il peut être dans une passerelle, un BFF ou un service dédié. Les appels peuvent être parallèles, avec timeout et fallback.
- **Compromis** : la latence est celle du plus lent ; une partie peut échouer. Le composeur connaît les contrats de plusieurs services et devient un point de couplage. La cohérence entre les sources n'est pas garantie.
- **Quand ne pas l'utiliser** : jointure massive ou besoin de cohérence forte. Dans ce cas, revoir les frontières ou utiliser une projection.
- **Source** : `S-MP` (API composition), `S-BM2`, `S-SAHP`, `S-SDI1`.
- **Simuler et mesurer** : mesurer la latence p95 du composeur, le taux d'échec partiel et l'effet d'un service lent. Tester un appel parallèle avec timeout. Le critère est une réponse partielle utile plutôt qu'un échec global.

### A.3 Strangler fig (famille 8 — Architecture)

- **Problème** : il faut remplacer un monolithe sans big bang.
- **Fonctionnement** : on place une façade devant l'ancien système, on extrait une fonctionnalité à la fois, on route progressivement vers le nouveau, puis on retire l'ancien morceau. Chaque étape est déployable et réversible.
- **Compromis** : coexistence de deux systèmes, double maintenance, synchronisation des données, et période longue. La façade peut devenir un point de complexité.
- **Quand ne pas l'utiliser** : système trop petit pour justifier la migration, ou absence de frontière claire. Un monolithe modulaire peut suffire.
- **Source** : `S-M2M` (strangler fig), `S-BM2`, `S-SAHP`, `S-FOWLER-MICRO`.
- **Simuler et mesurer** : mesurer le pourcentage de trafic migré, le taux d'erreur par chemin, la latence, et le temps de retour arrière. Le critère est une migration réversible, pas une réécriture totale.

### A.4 Sidecar (famille 8 — Architecture)

- **Problème** : on veut ajouter des fonctions transverses (proxy, TLS, logs, métriques) sans modifier chaque service.
- **Fonctionnement** : un conteneur ou processus accompagne le service et intercepte son trafic ou ses appels. Il partage le cycle de vie du service.
- **Compromis** : ressources supplémentaires par instance, latence, complexité de configuration et de débogage. Le sidecar doit être mis à jour et surveillé.
- **Quand ne pas l'utiliser** : peu de services, ou fonctionnalité qui peut être centralisée sans sidecar. `Envoy` seul ou un proxy partagé suffit parfois.
- **Source** : `S-DDS` (sidecar), `S-ENVOY`, `S-K8S`, `S-CNCF`.
- **Simuler et mesurer** : mesurer la latence ajoutée, la mémoire par sidecar et le comportement quand le sidecar tombe. Le critère est un gain d'exploitation qui dépasse le coût.

### A.5 Ambassador (famille 8 — Architecture)

- **Problème** : un service doit parler à un système externe avec des règles communes (retry, TLS, authentification, routage), mais on ne veut pas les coder dans chaque service.
- **Fonctionnement** : un proxy sortant (ambassador) accompagne le service et gère les appels vers l'extérieur. Le service parle à un point local ; l'ambassador applique les règles.
- **Compromis** : un composant de plus, une latence, une configuration à maintenir, et un point de panne local.
- **Quand ne pas l'utiliser** : un seul client externe simple, ou bibliothèque cliente déjà satisfaisante.
- **Source** : `S-DDS` (ambassador), `S-ENVOY`, `S-BM2`.
- **Simuler et mesurer** : mesurer la latence, le taux de succès des retries et le comportement quand l'externe tombe. Le critère est une politique commune sans duplication.

### A.6 Adapter (famille 8 — Architecture)

- **Problème** : un service doit exposer une interface standard alors que son implémentation ou son protocole est différent.
- **Fonctionnement** : un adaptateur traduit les appels et les formats. Le reste du système dépend de l'interface stable, pas de l'implémentation.
- **Compromis** : code de traduction, perte possible d'information, et maintenance lors des changements de protocole.
- **Quand ne pas l'utiliser** : deux systèmes qui parlent déjà le même contrat, ou adaptation jetable.
- **Source** : `S-DDS` (adapter), `S-CA` (ports et adaptateurs), `S-BM2`.
- **Simuler et mesurer** : mesurer le coût de traduction, le taux d'erreur de mapping et le temps de changement d'implémentation. Le critère est l'isolation du domaine.

### A.7 Scatter/gather (familles 6 et 7)

- **Problème** : une requête doit interroger plusieurs sources en parallèle et combiner les résultats, avec une tolérance aux lenteurs.
- **Fonctionnement** : on envoie la requête à N sources en parallèle, on attend un nombre suffisant de réponses ou un délai, puis on agrège. On peut ignorer une source lente.
- **Compromis** : la réponse peut être partielle ; la latence est celle de la plus lente sauf si on coupe. L'agrégation doit gérer les doublons et les erreurs. Le coût réseau augmente.
- **Quand ne pas l'utiliser** : besoin d'une réponse complète et cohérente, ou une seule source suffit.
- **Source** : `S-DDS` (scatter/gather), `S-BM2`, `S-SDI1`.
- **Simuler et mesurer** : mesurer la latence p95, le taux de réponses partielles et l'effet d'une source lente avec et sans délai. Le critère est une dégradation contrôlée.

### A.8 Claim check (famille 4 — Messagerie)

- **Problème** : un message est trop gros pour la file, ou contient une pièce jointe qu'il ne faut pas dupliquer.
- **Fonctionnement** : le message contient une référence (clé) vers un stockage externe ; le consommateur récupère le contenu à la demande. La file reste petite.
- **Compromis** : une étape de plus, un stockage à gérer, et un risque de référence orpheline ou de contenu supprimé. La sécurité d'accès au stockage doit être soignée.
- **Quand ne pas l'utiliser** : messages petits, ou besoin d'un contenu atomique avec le message. Ne pas ajouter un stockage externe sans cycle de vie.
- **Source** : **non couvert par une entrée dédiée de `SOURCES.md`**. Sources les plus proches : `S-BM2` (communication), `S-MP`, `S-MINIO`. À traiter comme **non vérifié** pour le nom et les détails du pattern.
- **Simuler et mesurer** : mesurer la taille des messages, le temps de récupération, le taux de références manquantes et le coût de stockage. Le critère est une file légère sans perte de contenu.

### A.9 Request coalescing (familles 2 et 3)

- **Problème** : plusieurs requêtes simultanées demandent le même calcul ou la même clé, et la base reçoit N fois le même travail.
- **Fonctionnement** : la première requête déclenche le calcul ; les suivantes attendent le même résultat. On déduplique par clé. C'est une forme de singleflight.
- **Compromis** : les requêtes en attente partagent l'échec ; un calcul lent bloque tout le monde. La clé doit être correcte, sinon on sert le mauvais résultat. Le gain dépend du taux de simultanéité.
- **Quand ne pas l'utiliser** : requêtes toutes différentes, calcul très rapide, ou besoin d'isolation stricte entre utilisateurs.
- **Source** : `S-DISCORD-T` (request coalescing), `S-SLACK`, `S-DDIA`.
- **Simuler et mesurer** : créer un pic de requêtes sur la même clé, mesurer le nombre d'appels base avec et sans coalescing, la latence des suiveurs et le taux d'échec partagé. Le critère est la réduction d'appels sans dégrader la latence.

### A.10 Hedged requests (famille 6 — Résilience)

- **Problème** : une requête peut être lente à cause d'une queue ou d'un nœud, alors qu'un autre nœud répondrait vite.
- **Fonctionnement** : après un délai, on envoie la même requête à une autre réplique et on garde la première réponse. On annule l'autre si possible. Cela réduit la queue des percentiles élevés.
- **Compromis** : double charge sur les dépendances, risque de doublons si l'opération n'est pas idempotente, et complexité d'annulation. Sur une dépendance déjà saturée, cela aggrave la charge.
- **Quand ne pas l'utiliser** : opérations non idempotentes, dépendance saturée, ou budget de charge serré. Ne pas hedger une écriture de paiement sans idempotence.
- **Source** : **non couvert par une entrée dédiée de `SOURCES.md`**. Sources les plus proches : `S-AMZ` (retries et timeouts), `S-RI2`, `S-SRE`. À traiter comme **non vérifié** pour les détails.
- **Simuler et mesurer** : avec `Toxiproxy`, ralentir une réplique et comparer p95/p99 avec et sans hedging, ainsi que la charge totale. Le critère est un gain de queue qui ne sature pas la dépendance.

### A.11 Health check et connection draining (familles 1 et 13)

- **Problème** : un répartiteur envoie du trafic à une instance qui démarre, qui est malade, ou qui s'arrête.
- **Fonctionnement** : une sonde de vivacité vérifie que le processus répond ; une sonde de disponibilité vérifie qu'il peut servir. Avant un arrêt, on retire l'instance du trafic et on laisse finir les requêtes en cours (drainage), avec un délai maximal.
- **Compromis** : une sonde trop stricte redémarre une instance qui se remet ; trop laxiste garde une instance morte. Le drainage allonge les déploiements. Les sondes doivent tester les dépendances avec prudence.
- **Quand ne pas l'utiliser** : processus unique sans répartiteur. Même dans ce cas, un arrêt propre est utile.
- **Source** : `S-K8S` (probes), `S-SREW` (release), `S-BM2`, `S-TRAEFIK`.
- **Simuler et mesurer** : déployer une nouvelle version sous charge, mesurer les erreurs pendant le drainage et le temps de retrait. Tester une instance qui échoue à sa sonde. Le critère est zéro requête perdue au déploiement.

### A.12 Quota et fairness (familles 6 et 11)

- **Problème** : un locataire ou un client consomme toute la capacité et affame les autres.
- **Fonctionnement** : des quotas par client ou par tenant limitent le débit, la concurrence ou le stockage. Un ordonnanceur équitable (fair queuing) partage la capacité entre les demandeurs actifs. Les limites peuvent être pondérées par contrat.
- **Compromis** : les quotas doivent être réglés et expliqués ; trop stricts, ils bloquent un usage légitime. L'équité ajoute de l'état et de la complexité. Un client peut contourner avec plusieurs comptes.
- **Quand ne pas l'utiliser** : un seul client, ou capacité toujours suffisante. Dès qu'il y a plusieurs tenants, une limite est une protection.
- **Source** : `S-AMZ` (« Fairness in multi-tenant systems »), `S-STRIPE-RL`, `S-SRE`, `S-SAHP`.
- **Simuler et mesurer** : avec deux clients dont un très lourd, mesurer le débit et la latence de chacun avec et sans quota. Vérifier qu'aucun n'est affamé. Le critère est l'équité mesurée, pas la limite affichée.

### A.13 Fan-out à l'écriture et à la lecture (familles 2 et 9)

- **Problème** : un utilisateur doit voir le contenu de plusieurs personnes ou sources, et le coût de l'agrégation doit être placé quelque part.
- **Fonctionnement** : en fan-out à l'écriture, l'événement est copié dans le flux de chaque abonné au moment de la publication (lecture rapide, écriture coûteuse). En fan-out à la lecture, le flux est assemblée à la demande (écriture légère, lecture coûteuse). Un hybride traite les comptes à forte audience séparément.
- **Compromis** : le fan-out à l'écriture explose pour les comptes très suivis ; le fan-out à la lecture ajoute de la latence et de la charge. L'hybride est plus complexe.
- **Quand ne pas l'utiliser** : pas de flux agrégé, ou volume faible où une simple requête suffit.
- **Source** : `S-SDI1` (feed), `S-DDIA`, `S-DISCORD-T`, `S-SLACK`.
- **Simuler et mesurer** : mesurer le coût d'écriture et de lecture pour un compte normal et pour un compte à forte audience. Tester les deux stratégies. Le critère est la latence de lecture et le coût d'écriture par abonné.

---

## 16. Choisir la plus petite brique : table par symptôme

Cette table ne remplace pas la mesure. Elle sert à formuler une **hypothèse** à tester.

| Symptôme mesuré | Première hypothèse | Brique candidate | Métrique de décision | Garde-fou |
|---|---|---|---|---|
| CPU d'une instance à 100 %, base calme | Le calcul est le goulot | Vertical puis horizontal | Débit et p95 à charge égale | Ne pas saturer la machine de labo partagée |
| Base à 100 %, application calme | Requêtes ou connexions | Index, plan, pool | Temps base par requête | Mesurer aussi les écritures |
| Lectures répétées, base chaude | Lectures redondantes | Cache-aside + TTL | Taux de succès, charge base | Invalidation mesurée |
| Pics après expiration | Stampede | Verrou/singleflight, jitter | Pic de QPS base | Valeur périmée acceptable ? |
| Requêtes lentes sur grandes tables | Manque d'index ou volume | Index, partition | p95, pages lues | Coût d'écriture |
| Base d'écriture saturée | Une machine ne suffit plus | Partition puis sharding | Charge par shard, hotspots | Transactions inter-shards |
| Traitement long dans la requête | Couplage synchrone | File + consommateur | Profondeur, âge, débit | Idempotence et DLQ |
| Événement perdu entre base et file | Double écriture | Outbox + relais | Perte, doublons, retard | Consommateur idempotent |
| Opération multi-services bloquée | Transaction distribuée | Saga ou Temporal | Complétion, compensation | Aucune saga bloquée |
| Dépendance lente qui bloque tout | Absence de borne | Timeout, circuit breaker, bulkhead | Erreurs, ressources, p95 | Fallback testé |
| Trafic abusif ou pic | Surcharge | Rate limiting, load shedding | 429, latence des acceptés | Ne pas punir les légitimes |
| Une zone tombe | Point unique | Réplica, failover | RTO, RPO, perte | Procédure testée |
| Clients temps réel | Polling inefficace | WebSocket ou SSE | Connexions, latence, mémoire | Reconnexion et routage |
| Visio multi-participants | P2P ne passe plus | SFU (ou MCU) | Latence, CPU, bande passante | TURN et perte réseau |
| Vidéo qui bufferise | Débit fixe | HLS/DASH + CDN | Démarrage, rebuffering | Encodage et stockage |
| Réponses du modèle lentes à démarrer | Attente complète | Streaming de tokens | TTFT, tokens/s | Annulation et proxy |
| Coût du modèle élevé | Calculs répétés | Cache sémantique ou RAG | Hit rate, erreurs | Seuil de similarité mesuré |
| Fuite de données entre clients | Filtre manquant | Multi-tenant + tests | Zéro accès croisé | Tests automatisés |
| Incident invisible | Pas d'observabilité | Logs, métriques, traces, SLO | Détection, budget | Alertes actionnables |
| Déploiement risqué | Pas de contrôle du trafic | Blue/green, canary, flags | Erreurs par version | Retour arrière testé |

---

## 17. Correspondance avec les grands systèmes

Cette section relie chaque type de produit aux familles et aux patterns les plus probables. C'est une **carte de lecture**, pas une recette : le goulot réel décide.

| Système | Familles dominantes | Patterns à mesurer en premier | Sources principales |
|---|---|---|---|
| E-commerce type Amazon | Données, cache, messagerie, résilience, API | Index et plans, cache produit, outbox, saga commande/paiement, rate limiting, réplicas | `S-DDIA`, `S-BM2`, `S-MP`, `S-AMZ`, `S-SHOP`, `S-EBAY`, `S-ZALANDO`, `S-BOOKING` |
| VTC type Uber/Yango | Données, temps réel, cache, résilience | Index géospatial (H3/S2/PostGIS), ingestion de positions, cellules chaudes, matching, timeouts | `S-H3`, `S-H3-REPO`, `S-S2`, `S-POSTGIS`, `S-UBER`, `S-GRAB`, `S-SDI2` |
| Streaming vidéo type Netflix/YouTube | Cache, données, temps réel, déploiement | CDN, cache segments, HLS/DASH, stockage objet, encodage, réplicas | `S-NETFLIX-OC`, `S-NETFLIX`, `S-DASHIF`, `S-RFC8216`, `S-HPBN`, `S-SPOTIFY` |
| Visioconférence type Zoom | Temps réel, résilience, API | SFU/MCU, signalisation, TURN, perte réseau, salle d'attente | `S-WEBRTC`, `S-RFC8825`, `S-RFC8826`, `S-LIVEKIT`, `S-JITSI`, `S-PION`, `S-MEDIASOUP` |
| Chat type Discord/WhatsApp | Messagerie, données, temps réel, cache | WebSocket à grande échelle, stockage de messages, hot partitions, présence, cache | `S-DISCORD-B`, `S-DISCORD-T`, `S-SLACK`, `S-SIGNAL`, `S-MATRIX`, `S-RFC6455` |
| Assistant conversationnel temps réel | ML, API, cache, observabilité | Streaming de tokens, files GPU, RAG, cache sémantique, TTFT, coût par requête | `S-VLLM`, `S-PAGED`, `S-ANYSCALE`, `S-ANTHROPIC`, `S-MLS`, `S-HF` |
| Paiements | Cohérence, messagerie, sécurité, résilience | Idempotence, outbox, saga, transactions, rate limiting, audit, secrets | `S-STRIPE-IDEM`, `S-STRIPE-MIG`, `S-STRIPE-RL`, `S-MP`, `S-SE3`, `S-PCI` |
| Recherche | Données, cache, API | Index inversé, analyzers, pertinence, indexation asynchrone, autocomplete | `S-LUCENE`, `S-ELASTIC`, `S-ES`, `S-OS`, `S-MEILI`, `S-TYPESENSE`, `S-SDI1` |
| Billetterie / forte concurrence | Cohérence, données, résilience, cache | Transactions, verrouillage, file d'attente virtuelle, inventaire, rate limiting | `S-SDI2`, `S-QUEUEIT`, `S-SEATGEEK`, `S-BOOKING`, `S-STRIPE-RL` |
| Réseau social / feed | Données, cache, messagerie, temps réel | Fan-out, cache de feed, pagination, CQRS, stockage de messages | `S-SDI1`, `S-DDIA`, `S-DISCORD-T`, `S-SLACK` |
| SaaS multi-tenant | Sécurité, données, observabilité, déploiement | Isolation tenant, quotas, autorisation, SLO, feature flags | `S-AMZ`, `S-OWASP-ASVS`, `S-SLACK`, `S-SRE`, `S-SAHP` |

---

## 18. Ce qu'il ne faut pas faire

### 18.1 Les briques tombées du ciel

Une brique « tombée du ciel » est ajoutée parce qu'elle est populaire, sans mesure ni problème nommé. Signes typiques :

- « On met Kafka au cas où. »
- « On sharde parce que ça scale. »
- « On passe en microservices parce que le monolithe c'est mal. »
- « On ajoute Redis devant tout. »
- « On met du multi-région pour la disponibilité. »
- « On ajoute un service mesh pour la sécurité. »

Chacune de ces phrases peut être vraie **après** une mesure. Sans mesure, c'est de la complexité gratuite, et chaque brique ajoute une panne possible.

### 18.2 Les erreurs de raisonnement

| Erreur | Pourquoi c'est faux | Correction |
|---|---|---|
| Confondre latence moyenne et queue | La moyenne cache les p99 | Toujours regarder p95/p99 |
| Optimiser sans mesure | On déplace le goulot au hasard | Mesurer avant et après |
| Ajouter cache et index ensemble | On ne sait pas ce qui a marché | Une variable à la fois |
| Croire que horizontal règle la base | La base reste le goulot | Mesurer la base séparément |
| Promettre exactly-once sans frontière | Le transport et les effets de bord diffèrent | Définir la frontière et rendre idempotent |
| Retry partout | Amplifie la panne | Retry seulement si idempotent + backoff + jitter |
| Cache sans invalidation | Sert des données fausses | Invalidation mesurée ou versionnement |
| Sharding précoce | Coût énorme, bénéfice hypothétique | Épuiser index, pool, réplica, partition |
| Multi-région précoce | Complexité et cohérence explosent | Mesurer la latence utilisateur d'abord |
| Confondre logs et métriques | Coût et usage différents | Logs pour le détail, métriques pour les tendances |
| SLO sans données | Cible inventée | Mesurer, puis fixer un SLO réaliste |
| Déployer sans retour arrière | Un incident devient irréversible | Blue/green, canary, migration compatible |

### 18.3 La règle des trois questions

Avant d'ajouter une brique :

1. **Quel problème mesuré** règle-t-elle ? Si la réponse est « aucun », ne pas l'ajouter.
2. **Quel est son coût** en latence, complexité, argent et pannes possibles ? Si le coût dépasse le gain mesuré, ne pas l'ajouter.
3. **Comment la retirer** si elle ne sert pas ? Si le retrait est impossible, la décision est trop lourde pour être prise sans preuve.

---

## 19. Parcours conseillé : du petit serveur au très grand système

Ce parcours n'est pas une liste d'exercices isolés. Chaque étape reprend le **même système**, mesure, ajoute une brique, puis mesure de nouveau.

```mermaid
flowchart TD
    P0["0. CRUD + PostgreSQL<br/>mesurer une API simple"] --> P1["1. Raccourcisseur d'URL<br/>index, cache, redirection"]
    P1 --> P2["2. SaaS multi-tenant<br/>auth, isolation, quotas, SLO"]
    P2 --> P3["3. E-commerce<br/>catalogue, panier, commande, paiement"]
    P3 --> P4["4. Messagerie<br/>WebSocket, stockage, présence"]
    P4 --> P5["5. VTC<br/>géolocalisation, matching, temps réel"]
    P5 --> P6["6. Streaming<br/>segments, CDN, adaptatif"]
    P6 --> P7["7. Visio<br/>WebRTC, SFU, TURN"]
    P7 --> P8["8. ML<br/>inférence, streaming, RAG, cache"]
    P8 --> P9["9. Recherche et billetterie<br/>index, concurrence, files"]
    P9 --> P10["10. Très grande échelle<br/>sharding, multi-région, chaos"]
```

**À chaque étape** :

1. Écrire le cas d'usage et les exigences non fonctionnelles **mesurables**.
2. Construire la version la plus simple.
3. Mesurer une base avec `k6` ou `Artillery`.
4. Nommer le goulot avec des chiffres.
5. Choisir **une** brique dans ce catalogue.
6. L'implémenter, puis re-mesurer.
7. Documenter la décision : problème, brique, coût, résultat, condition de retrait.

### 19.1 Ce que chaque projet doit produire

| Livrable | Pourquoi |
|---|---|
| Un `README` avec le problème et le schéma Mermaid | Un modèle doit être compréhensible sans lire le code |
| Un scénario de charge `k6` versionné | La mesure doit être reproductible |
| Un tableau avant/après | Prouver que la brique a servi |
| Une section « compromis » | Montrer qu'on sait dire non |
| Une section « quand ne pas » | Éviter le dogme |
| Des tests de panne avec `Toxiproxy` ou `WireMock` | La résilience se prouve |
| Des traces et métriques | L'observabilité n'est pas optionnelle |
| Une procédure de retour arrière | Un déploiement sans retour est un pari |

### 19.2 Ordre de lecture des sources

- **Avant de coder** : `S-12FACTOR`, `S-FSA`, `S-LDDD`, `S-SDI1`.
- **Pour mesurer** : `S-SP2`, `S-SRE`, `S-SREW`, `S-K6-DOC`, `S-PROM-DOC`.
- **Pour les données** : `S-DDIA`, `S-DBI`, `S-POSTGRES`.
- **Pour la fiabilité** : `S-RI2`, `S-BSRS`, `S-CE`, `S-CHAOS-PRINCIPLES`.
- **Pour les systèmes distribués** : `S-UDS`, `S-MIT`, `S-CAMBRIDGE`, `S-ETCD`.
- **Pour les domaines** : les blogs d'entreprise (`S-UBER`, `S-DISCORD-T`, `S-NETFLIX`, `S-STRIPE-RL`, `S-STRIPE-MIG`, `S-STRIPE-IDEM`, `S-VLLM`).

---

## 20. Protocole de simulation sur la machine de labo partagée

### 20.1 Règles de sécurité

1. **Rien n'est lancé pendant la rédaction de ce catalogue.** Les protocoles ci-dessous sont à exécuter plus tard, avec accord et fenêtre.
2. Vérifier l'espace disque et la RAM avant toute campagne.
3. Isoler les conteneurs et les processus avec des limites CPU/mémoire.
4. Ne jamais pointer une charge sur les sites en production.
5. Utiliser des ports et des réseaux dédiés.
6. Prévoir une commande d'arrêt immédiat.
7. Commencer par une charge minuscule et augmenter par paliers.
8. Surveiller l'impact sur les sites voisins (latence, CPU, disque, réseau) et arrêter au premier signe.

### 20.2 Outils et usage

| Outil | Usage | Source | Statut |
|---|---|---|---|
| `k6` | Charge HTTP et WebSocket, scénarios en JS | `S-K6`, `S-K6-DOC` | vérifié |
| `Artillery` | Scénarios HTTP/WebSocket | `S-ARTILLERY` | vérifié |
| `Toxiproxy` | Latence, coupure, bande passante, reset | `S-TOXIPROXY` | vérifié |
| `WireMock` | Faux services, erreurs, contrats | `S-WIREMOCK` | vérifié |
| `LocalStack` | SQS, S3, DynamoDB, Lambda émulés | `S-LOCALSTACK` | vérifié |
| `MinIO` | S3 émulé | `S-MINIO` | vérifié |
| `Prometheus` | Métriques | `S-PROM`, `S-PROM-DOC` | vérifié |
| `OpenTelemetry` | Traces, métriques, logs Node.js | `S-OTEL`, `S-OTEL-DOC` | vérifié |
| `Jaeger` | Traces | `S-JAEGER` | vérifié |
| `Chaos Mesh` / `Litmus` | Chaos sur Kubernetes | `S-CHAOS-MESH`, `S-LITMUS` | vérifié |
| `k3s` / `kind` | Kubernetes local | `S-K3S`, `S-KIND` | vérifié |
| `PostgreSQL` | Base, index, plans, réplication | `S-POSTGRES` | vérifié |
| `Redis` / `Valkey` | Cache, TTL, verrous, streams | `S-REDIS`, `S-VALKEY` | vérifié |
| `Kafka` / `NATS` / `Redpanda` | Files, pub/sub, logs | `S-KAFKA`, `S-NATS`, `S-REDPANDA` | vérifié |
| `etcd` | Consensus, baux, verrous | `S-ETCD` | vérifié |
| `Vitess` / `CockroachDB` / `TiDB` | Sharding et SQL distribué | `S-VITESS`, `S-COCKROACH`, `S-TIDB` | vérifié |
| `Elasticsearch` / `OpenSearch` / `Meilisearch` / `Typesense` | Recherche | `S-ES`, `S-OS`, `S-MEILI`, `S-TYPESENSE` | vérifié |
| `LiveKit` / `Jitsi` / `mediasoup` / `Pion` | Temps réel | `S-LIVEKIT`, `S-JITSI`, `S-MEDIASOUP`, `S-PION` | vérifié (dernier commit de `mediasoup` non vérifié) |
| `vLLM` / `Ray` | Inférence et calcul distribué | `S-VLLM`, `S-RAY` | vérifié |
| `Traefik` / `Envoy` / `Kong` / `APISIX` | Proxy et passerelle | `S-TRAEFIK`, `S-ENVOY`, `S-KONG`, `S-APISIX` | vérifié |
| `Argo CD` | GitOps | `S-ARGOCD` | vérifié |
| `ffmpeg` | Générer des segments HLS/DASH de test | outil local | non couvert par `SOURCES.md` |

### 20.3 Modèle de fiche de mesure

À copier pour chaque campagne :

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

---

## 21. Couverture des sources et limites de ce catalogue

### 21.1 Ce qui est bien couvert

- Les compromis de données et de distribution : `S-DDIA`, `S-DBI`, `S-UDS`, `S-MIT`, `S-CAMBRIDGE`.
- La fiabilité et la production : `S-SRE`, `S-SREW`, `S-BSRS`, `S-RI2`, `S-CE`, `S-AMZ`.
- Les patterns microservices : `S-MP`, `S-BM2`, `S-M2M`, `S-SAHP`.
- Les cas concrets : `S-SDI1`, `S-SDI2`, `S-UBER`, `S-DISCORD-T`, `S-NETFLIX`, `S-STRIPE-RL`, `S-STRIPE-MIG`, `S-STRIPE-IDEM`, `S-VLLM`.
- Les outils nécessaires à la simulation : les dépôts listés dans la section 20.

### 21.2 Ce qui est partiellement couvert ou non couvert

| Sujet | État | Source la plus proche | Action |
|---|---|---|---|
| GraphQL | Non couvert par une entrée dédiée | `S-AIP`, `S-ZALANDO-API`, `S-BM2` | Ajouter une source vérifiée avant de publier un cours |
| Feature flags | Non couvert par une entrée dédiée | `S-SREW`, `S-BM2` | Idem |
| Cache sémantique | Non couvert par une entrée dédiée | `S-VLLM`, `S-ANTHROPIC`, `S-HF` | Idem |
| OAuth/OIDC (RFC) | Non listé dans `SOURCES.md` | `S-OWASP-CS`, `S-SE3` | Vérifier les RFC avant de citer un numéro |
| PACELC | Non couvert par une entrée dédiée | `S-DDIA`, `S-UDS` | Utiliser CAP/PACELC comme grille, sans citer un papier non vérifié |
| CRDT | Couvert par le cours Cambridge | `S-CAMBRIDGE` | Compléter par une source spécialisée vérifiée |
| Service mesh | Couvert indirectement | `S-ENVOY`, `S-K8S`, `S-CNCF` | Vérifier un article d'entreprise avant de publier |
| Multi-région | Couvert indirectement | `S-DDIA`, `S-SRE`, `S-COCKROACH` | Mesurer avant de promettre |
| Sécurité applicative | Bien couvert | `S-SE3`, `S-OWASP-ASVS`, `S-OWASP-T10`, `S-OWASP-CS`, `S-TM`, `S-BSRS` | Compléter par une revue de code |

### 21.3 Règle de publication

Avant de transformer ce catalogue en cours public :

1. Re-vérifier chaque lien de `SOURCES.md` (le monde change).
2. Ajouter une source vérifiée pour chaque sujet marqué « non couvert ».
3. Ne jamais publier un chiffre sans date, machine et charge.
4. Ne jamais publier un titre, un auteur ou une édition de mémoire.
5. Marquer « non vérifié » tout ce qui n'a pas été ouvert.

---

## 22. Checklist finale avant d'ajouter une brique

- [ ] Le problème est décrit avec une métrique, pas une intuition.
- [ ] La mesure de base est reproductible et datée.
- [ ] Le goulot est localisé (CPU, mémoire, disque, réseau, base, file, verrou).
- [ ] La brique choisie est la plus petite qui traite ce goulot.
- [ ] Le compromis est écrit (latence, coût, cohérence, exploitation).
- [ ] Le cas « quand ne pas l'utiliser » est écrit.
- [ ] La source est vérifiée dans `SOURCES.md`.
- [ ] Le protocole de simulation est écrit et respecte la machine de labo partagée.
- [ ] Une métrique de succès et un seuil d'abandon sont définis.
- [ ] La condition de retrait est définie.
- [ ] Le retour arrière est possible.
- [ ] L'observabilité permet de voir l'effet de la brique.

---

## 23. Le mot de la fin

Un senior ne connaît pas tous les patterns par cœur. Il sait :

- **poser la question** : quel est le problème mesuré ?
- **choisir la plus petite brique** qui le règle ;
- **dire ce qu'elle coûte** et **quand elle est une mauvaise idée** ;
- **mesurer avant et après**, et accepter de retirer ce qui ne sert pas.

Le catalogue donne les cartes. La mesure donne la direction.

---

*Les sources détaillées, dates et statuts de vérification sont dans `SOURCES.md`. Aucun test de charge n'a été lancé et aucune installation n'a été faite sur la machine de labo.*
