# Atlas — LABO : la boîte à outils pour simuler et mesurer sur la machine de labo

> **But** : te donner, à toi jeune développeur, une boîte à outils **concrète** pour reproduire sur une seule machine de labo les pressions d'un vrai backend : charge, latence, pannes, files, bases, stockage objet, Kubernetes local, services AWS émulés, observabilité et chaos. Le but n'est pas d'installer le plus d'outils possible. Le but est de **mesurer**, de trouver le goulot, d'ajouter **la plus petite brique** qui le règle, puis de mesurer de nouveau.
>
> **Date de vérification des versions et des liens** : 1er décembre 2026. Chaque version ci-dessous a été lue sur la page officielle de publication ou de téléchargement. Les liens sont dans le journal de vérification en fin de document (§8). Quand une page a échoué, c'est écrit **non vérifié**.
>
> **Règle de rigueur** : aucun titre, auteur, édition, lien ni chiffre n'est inventé. Les chiffres de RAM et de CPU sont des **hypothèses d'ingénierie**, pas des mesures : ils servent à fixer des plafonds de sécurité, et la première action d'une session est de les remplacer par une mesure réelle (`docker stats`, `cgroup`). Les dates de publication et les versions sont exactes au 1er décembre 2026.
>
> **Machine de labo** : 8 cœurs, 23 Go de RAM, environ 120 Go de disque libres, **partagée avec des sites en production**. Ce document ne fait qu'écrire : rien n'est installé, aucun conteneur n'est lancé, aucune charge n'est générée. Les commandes sont des modèles à exécuter plus tard, pendant une fenêtre autorisée, après la porte de sécurité du §6.
>
> **Périmètre** : la simulation et la mesure. Les patterns d'architecture sont dans `CATALOGUE.md`, les cas réels dans `CAS-REELS.md`, les sources dans `SOURCES.md`. Ce document ne répète pas les patterns : il dit **avec quoi les provoquer et les mesurer**.

---

## Table des matières

- 0. Le contrat de sécurité, avant tout
- 1. La méthode : mesurer d'abord
- 2. Carte de la boîte à outils
- 3. Les fiches outils
- 4. Profils, budget et plafonds
- 5. Le compose de référence
- 6. Scripts de sécurité et d'arrêt
- 7. Recettes de mesure par projet
- 8. Journal de vérification
- 9. Ce qui n'a pas pu être vérifié
- 10. Comment re-vérifier une version
- 11. Le mot de la fin

---

## 0. Le contrat de sécurité, avant tout

La machine de labo n'est pas une machine de laboratoire vide. Elle héberge des sites en production. Un conteneur sans limite, un test de charge lancé à 14 h, un `docker system prune` mal filtré, ou un broker qui remplit le disque peuvent faire tomber ces sites. La sécurité du labo passe avant la qualité de la mesure.

### 0.1 Les sept règles non négociables

1. **Rien ne tourne en permanence.** Le labo démarre pour une session, mesure, puis s'arrête. Pas de conteneur « au cas où ».
2. **Tout conteneur a un plafond.** `--cpus`, `--memory`, `--memory-swap`, `pids_limit`, rotation des logs. Un conteneur sans limite est interdit, même un petit.
3. **Le labo a son propre réseau et son propre projet Compose.** Nom de projet `labo`, réseau `labo`, volumes `labo_*`. Il ne rejoint jamais le réseau des sites en production.
4. **Les ports d'interface s'écoutent sur `127.0.0.1`, jamais sur `0.0.0.0`.** Les dashboards ne sont pas exposés à Internet.
5. **Aucune cible de charge hors liste blanche.** k6 refuse toute URL dont l'hôte n'est pas explicitement autorisé. On ne teste jamais un domaine de production, même « pour voir ».
6. **Charges lourdes uniquement la nuit, avec arrêt automatique.** Fenêtre 01:00–05:00 par défaut, `timeout`, chien de garde, et arrêt manuel possible à tout moment.
7. **Aucun `docker system prune` global.** Le nettoyage se fait uniquement avec `docker compose -p labo down -v` et des filtres de label. Jamais de suppression qui puisse toucher la production.

### 0.2 La porte de sécurité

Aucune session ne démarre sans passer les trois contrôles : fenêtre horaire, marge de ressources, et verrou de session.

```mermaid
flowchart TD
    A["Demande de session labo"] --> B{"Fenetre 01:00-05:00 ?"}
    B -- non --> X["Refus : revenir a la fenetre"]
    B -- oui --> C{"RAM libre suffisante ?"}
    C -- non --> X
    C -- oui --> D{"Charge CPU faible ?"}
    D -- non --> X
    D -- oui --> E{"Disque libre suffisant ?"}
    E -- non --> X
    E -- oui --> F["Poser le verrou labo"]
    F --> G["Demarrer un seul profil : A, B ou C"]
    G --> H["Chien de garde + timeout"]
    H --> I["Mesurer et consigner"]
    I --> J["Arret : compose -p labo down -v"]
    J --> K["Retirer le verrou"]
```

Les seuils par défaut, à ajuster après une semaine d'observation :

| Contrôle | Seuil par défaut | Pourquoi |
|---|---|---|
| RAM libre (`MemAvailable`) | au moins 10 Go | laisser au moins 13 Go à la production |
| Charge 1 minute (`load1`) | au plus 2 sur 8 cœurs | ne pas ajouter de contention CPU |
| Disque libre | au moins 60 Go | garder une marge après les 25 Go du labo |
| Fenêtre | 01:00–05:00 | périodes creuses des sites hébergés |
| Durée maximale | 2 h par défaut | éviter les sessions oubliées |

> **Attention aux fuseaux horaires.** Si les sites en production servent des utilisateurs dans un autre fuseau, la « nuit » locale n'est peut-être pas creuse. Vérifier les heures de pointe réelles avant de choisir la fenêtre.

### 0.3 Ce que le labo n'a pas le droit de faire

- Tester une URL, une IP ou un domaine qui n'est pas dans `LABO_ALLOWED_HOSTS`.
- Utiliser les identifiants, volumes, secrets ou bases de la production.
- Publier un port sur `0.0.0.0`, monter `/var/run/docker.sock` dans un conteneur applicatif, ou utiliser `--net=host`.
- Lancer `k3d` et `kind` en même temps, ou empiler les profils A, B et C.
- Utiliser `--privileged` en dehors du démon de chaos, et seulement à l'intérieur du cluster k3d.
- Conserver des données de test au-delà de la session.
- Lancer une charge pendant que la production est déjà sous tension.

### 0.4 Le budget de ressources de la machine de labo

| Poste | Total | Réservé à la production | Plafond du labo |
|---|---:|---:|---:|
| CPU | 8 cœurs | au moins 4 | au plus 4 |
| RAM | 23 Go | au moins 13 Go | au plus 9 Go |
| Disque | environ 120 Go libres | au moins 80 Go | au plus 25 Go |
| Durée | — | — | 2 h par session |

Ces plafonds sont des **sommes de limites Docker**, pas des réservations. Un conteneur limité à 2 Go peut n'utiliser que 300 Mo. C'est justement l'intérêt : le plafond protège la production, la mesure dit la vérité.

---

## 1. La méthode : mesurer d'abord

### 1.1 La boucle

```mermaid
flowchart LR
    M["1. Mesurer la ligne de base"] --> G["2. Trouver le goulot"]
    G --> B["3. Choisir la plus petite brique"]
    B --> L["4. Fixer les limites Docker"]
    L --> R["5. Mesurer de nouveau"]
    R --> D{"Le goulot a-t-il bouge ?"}
    D -- oui --> G
    D -- non --> C["6. Consigner et arreter"]
```

Une brique n'entre dans un projet que si une **mesure** montre qu'elle règle un problème. Ajouter Kafka « parce que c'est scalable » n'est pas de l'architecture, c'est de la décoration. La question à poser avant chaque outil :

1. Quel chiffre prouve le problème ? (p95, taux d'erreur, CPU, IOPS, file d'attente)
2. Quelle est la plus petite brique qui peut faire bouger ce chiffre ?
3. Quel est son coût en RAM, CPU, disque et complexité ?
4. Comment saurai-je qu'elle a marché ou qu'elle a échoué ?
5. Quand dois-je l'arrêter ou la retirer ?

### 1.2 Trois niveaux de preuve

On garde la grille de `CATALOGUE.md` et `CAS-REELS.md` :

| Niveau | Ce qu'on peut dire | Exemple dans ce labo |
|---|---|---|
| **Mesuré** | Un chiffre observé, à une date, sous une charge et des limites données | « p95 = 180 ms à 50 req/s, avec PostgreSQL limité à 2 Go » |
| **Documenté** | Un fait lu dans une source officielle vérifiée | « k6 v2.4.0 déprécie la sortie Prometheus remote-write » |
| **Hypothèse** | Une attente non encore mesurée | « 2 Go suffisent à PostgreSQL pour ce jeu de données » |

Les estimations de RAM et de CPU de ce document sont toutes des **hypothèses**. Elles ne deviennent des chiffres qu'après `docker stats` et une charge connue.

### 1.3 Ce qu'on consigne à chaque session

Un fichier `mesures/AAAA-MM-JJ-projet.md` par session, avec :

- la version exacte de chaque outil et le digest de l'image ;
- les limites Docker appliquées ;
- le scénario k6 et son fichier ;
- p50, p95, p99, débit, taux d'erreur ;
- les métriques du goulot (CPU, RAM, IOPS, connexions, taille de file) ;
- ce qui a été ajouté, ce qui a été retiré, et pourquoi ;
- la décision : garder, retirer, ou remesurer.

---

## 2. Carte de la boîte à outils

```mermaid
flowchart TB
    subgraph Charge["Generer la pression"]
        K6["k6"]
    end
    subgraph Reseau["Injecter latence et pannes"]
        TP["Toxiproxy"]
        PU["Pumba"]
    end
    subgraph Orch["Orchestrer"]
        K3D["k3d"]
        KIND["kind"]
    end
    subgraph Cloud["Emuler le cloud"]
        LS["LocalStack"]
        MOT["moto"]
    end
    subgraph Msg["Messagerie"]
        KAF["Kafka"]
        RAB["RabbitMQ"]
        NAT["NATS"]
    end
    subgraph Data["Donnees"]
        PG["PostgreSQL + pg_partman / Citus"]
        RD["Redis ou Valkey"]
    end
    subgraph Obj["Stockage objet"]
        SFS["SeaweedFS"]
        MIO["MinIO (archive)"]
    end
    subgraph Obs["Observer"]
        OTC["OpenTelemetry Collector"]
        PROM["Prometheus"]
        GRAF["Grafana"]
        TRA["Jaeger ou Tempo"]
    end
    subgraph Chaos["Chaos"]
        CM["Chaos Mesh"]
        LIT["Litmus"]
    end

    K6 --> TP
    K6 --> K3D
    TP --> K3D
    K3D --> CM
    LS --> KAF
    LS --> MOT
    KAF --> OTC
    RAB --> OTC
    NAT --> OTC
    PG --> OTC
    RD --> OTC
    SFS --> OTC
    OTC --> PROM
    OTC --> TRA
    PROM --> GRAF
    TRA --> GRAF
```

Cette carte est un **menu**, pas une pile à installer. Une session normale utilise trois à six briques, pas vingt.

### 2.1 Quel outil pour quel problème

| Problème mesuré | Outil minimal | Ne pas l'utiliser si |
|---|---|---|
| Débit et latence d'une API | k6 | on n'a pas de ligne de base |
| Latence réseau, coupure, bande passante | Toxiproxy | on veut un vrai pare-feu |
| Panne d'un conteneur Docker | Pumba | on est déjà dans Kubernetes |
| Kubernetes local léger | k3d | on n'a pas besoin d'orchestration |
| Kubernetes aligné sur l'amont | kind | on veut juste un conteneur |
| Lambda, SQS, SNS, S3, DynamoDB émulés | LocalStack ou moto | on veut modéliser le coût réel d'AWS |
| Journal d'événements rejouable | Kafka | une simple file suffit |
| Files de travail avec accusés et routage | RabbitMQ | il faut rejouer des mois d'événements |
| Pub/sub léger et rapide | NATS | il faut du stockage longue durée |
| Cache, verrous, structures de données | Redis ou Valkey | ça devient une source de vérité |
| Base relationnelle, requêtes SQL | PostgreSQL | on n'a pas encore mesuré le besoin de partitionner |
| Table trop grosse pour la RAM | PostgreSQL déclaratif + pg_partman | la table tient en mémoire |
| Sharding multi-nœuds | Citus | un seul nœud suffit |
| Stockage objet compatible S3 | SeaweedFS | on veut un backup |
| Traces, métriques, logs corrélés | OTel + Prometheus + Grafana + Jaeger/Tempo | on ne garde pas les données assez longtemps pour conclure |
| Pannes contrôlées dans Kubernetes | Chaos Mesh | on n'a pas d'état stable défini |

---

## 3. Les fiches outils

Chaque fiche suit le même format : rôle, version vérifiée, ressource estimée, limites Docker, sécurité, et le moment où il faut s'en passer. Les liens sont regroupés dans le journal du §8.

### 3.1 k6 — génération de charge

- **Rôle** : scripter une charge HTTP, WebSocket ou gRPC en JavaScript, avec des scénarios (montée, pic, plateau, soak) et des seuils d'échec. C'est l'outil le plus simple pour mesurer une API NestJS.
- **Version vérifiée** : `v2.4.0`, publiée le 12 novembre 2026. Page : <https://github.com/grafana/k6/releases/latest>. Documentation : <https://grafana.com/docs/k6/latest/>.
- **Ce qu'il règle** : prouver qu'un débit ou une latence tient, et à partir de quel point ils cassent.
- **Quand ne pas l'utiliser** : pour tester une interface graphique, pour mesurer la pertinence d'une recherche, ou sans savoir quoi mesurer. k6 génère de la charge ; il ne dit pas où est le goulot.
- **Ressources (hypothèse, non mesurée)** : 30–80 Mo au repos, 100–500 Mo sous charge ; CPU proportionnel au nombre d'utilisateurs virtuels.
- **Limites Docker suggérées** : `--cpus 1.5 --memory 512m --memory-swap 512m`, `pids_limit 256`.
- **Sécurité** : liste blanche d'hôtes, durée et nombre de VU plafonnés, seuils d'arrêt, sortie OpenTelemetry plutôt que les sorties dépréciées.
- **Note récente vérifiée** : dans `v2.4.0`, les sorties InfluxDB et `experimental-prometheus-rw` sont **dépréciées** et prévues pour disparaître dans k6 v3. La page recommande la sortie OpenTelemetry. Autant câbler OTel dès le premier test.

Exemple de garde-fou dans un script k6 :

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

const ALLOWED = (__ENV.LABO_ALLOWED_HOSTS || '127.0.0.1,localhost').split(',');
const BASE = __ENV.LABO_BASE_URL || 'http://127.0.0.1:3000';

function hostOf(url) {
  return String(url)
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];
}

if (!ALLOWED.includes(hostOf(BASE))) {
  throw new Error(`Cible refusee par la liste blanche: ${hostOf(BASE)}`);
}

export const options = {
  scenarios: {
    montee: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      stages: [
        { target: 25, duration: '2m' },
        { target: 25, duration: '5m' },
        { target: 0, duration: '1m' },
      ],
      preAllocatedVUs: 20,
      maxVUs: 80,
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
};

export default function () {
  const res = http.get(`${BASE}/health`);
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(1);
}
```

Lancer avec une borne dure :

```bash
timeout --signal=INT --kill-after=60s 30m k6 run script.js
```

### 3.2 Toxiproxy — latence et pannes réseau

- **Rôle** : proxy TCP placé entre le client et le service, ou entre le service et sa dépendance. Il ajoute de la latence, de la gigue, coupe la connexion, limite la bande passante, ou renvoie des erreurs. C'est le moyen le plus lisible de simuler un réseau imparfait sans toucher à l'hôte.
- **Version vérifiée** : `v2.13.0`, publiée le 14 octobre 2026. Page : <https://github.com/Shopify/toxiproxy/releases/latest>.
- **Ce qu'il règle** : prouver qu'un timeout, un retry ou un disjoncteur fonctionne vraiment quand la dépendance ralentit ou tombe.
- **Quand ne pas l'utiliser** : comme pare-feu, comme outil de sécurité, ou entre la production et sa base.
- **Ressources (hypothèse, non mesurée)** : 10–20 Mo au repos, 20–50 Mo avec beaucoup de connexions ; CPU faible.
- **Limites Docker suggérées** : `--cpus 0.5 --memory 128m --memory-swap 128m`, `pids_limit 128`.
- **Sécurité** : depuis `v2.13.0`, une authentification par jeton porteur optionnelle existe via `TOXIPROXY_AUTH_TOKEN`. L'activer, et ne jamais exposer l'API de contrôle sur autre chose que `127.0.0.1`.
- **Bon réflexe** : mesurer d'abord la latence réelle, puis ajouter juste assez de toxique pour franchir le seuil observé. Ne pas mettre 5 secondes « pour être sûr ».

### 3.3 Pumba — chaos au niveau Docker

- **Rôle** : injecter des pannes dans des conteneurs Docker : arrêt, redémarrage, pause, latence réseau via `tc`, perte de paquets, stress CPU ou mémoire. Utile quand on n'a pas de Kubernetes.
- **Version vérifiée** : `1.6.0`, publiée le 5 novembre 2026. Page : <https://github.com/alexei-led/pumba/releases/latest>.
- **Ce qu'il règle** : vérifier qu'un service survit à la mort d'un voisin, et que le client réessaie correctement.
- **Quand ne pas l'utiliser** : pour tester la production, ou sans observabilité pour voir l'effet.
- **Ressources (hypothèse, non mesurée)** : 15–30 Mo au repos, 30–60 Mo pendant une expérience ; CPU faible.
- **Limites Docker suggérées** : `--cpus 0.5 --memory 128m --memory-swap 128m`.
- **Sécurité** : Pumba a besoin d'accéder au démon Docker. Le lancer avec un périmètre de noms de conteneurs explicite, jamais avec un motif qui pourrait toucher un conteneur de production. Préférer `--label` ou une liste de noms du projet `labo`.

### 3.4 k3d — Kubernetes local léger

- **Rôle** : lancer k3s (Kubernetes minimal) dans Docker. Parfait pour tester des manifestes, des sondes, des limites de ressources, un autoscaler simple, ou Chaos Mesh sans installer un cluster sur l'hôte.
- **Version vérifiée** : `v5.9.0`, publiée le 2 juin 2026. Page : <https://github.com/k3d-io/k3d/releases/latest>. Documentation : <https://k3d.io/stable/>. La page de documentation rappelle que k3d exige Docker et recommande au moins Docker `20.10.5`.
- **Ce qu'il règle** : reproduire le comportement d'un déploiement Kubernetes (redémarrages, readiness, quotas) sur une seule machine.
- **Quand ne pas l'utiliser** : si un seul conteneur suffit, ou si on ne veut pas apprendre Kubernetes. Ce n'est pas un cluster de production.
- **Ressources (hypothèse, non mesurée)** : un nœud unique k3s démarre autour de 400–800 Mo, puis 1,5–3 Go selon les charges ; CPU variable.
- **Limites Docker suggérées** : après création, plafonner le conteneur du nœud avec `docker update --cpus 2 --memory 4g k3d-...`. À l'intérieur du cluster, poser un `ResourceQuota` et des `LimitRange` sur le namespace de test.
- **Sécurité** : réseau Docker dédié, API Kubernetes non exposée sur Internet, `kubeconfig` séparé, aucun `hostPath` vers des dossiers de production. Ne pas monter le socket Docker de l'hôte dans un pod.

### 3.5 kind — Kubernetes aligné sur l'amont

- **Rôle** : faire tourner Kubernetes dans des conteneurs Docker avec les images officielles `kindest/node`. C'est la référence pour tester ce que fait Kubernetes lui-même et pour la CI.
- **Version vérifiée** : `v0.33.0`, publiée le 26 août 2026 ; l'image par défaut est `kindest/node:v1.37.0`. Page : <https://github.com/kubernetes-sigs/kind/releases/latest>. Documentation : <https://kind.sigs.k8s.io/docs/user/quick-start/>.
- **Ce qu'il règle** : un cluster très proche de l'amont, reproductible, avec des versions de nœuds explicites.
- **Quand ne pas l'utiliser** : sur une machine de labo où k3d suffit, ou en même temps que k3d.
- **Ressources (hypothèse, non mesurée)** : 500 Mo à 1 Go par nœud au repos, 1,5–3 Go sous charge.
- **Limites Docker suggérées** : même approche que k3d, plafonner le conteneur du nœud (`docker update --cpus 2 --memory 4g`). Un seul nœud pour le labo.
- **Sécurité** : identique à k3d. Épingler l'image par digest, comme le recommande la page de publication.

### 3.6 LocalStack — émulation AWS

- **Rôle** : émuler localement des services AWS : Lambda, SQS, SNS, S3, DynamoDB, et beaucoup d'autres. C'est le moyen le plus rapide de tester du code NestJS qui utilise le SDK AWS sans compte cloud.
- **Version vérifiée** : `v4.14.0`, publiée le 26 février 2026. Page : <https://github.com/localstack/localstack/releases/latest>. Documentation : <https://docs.localstack.cloud/>.
- **État important vérifié le 1er décembre 2026** : le dépôt GitHub `localstack/localstack` est **archivé depuis le 23 mars 2026** et en lecture seule. La dernière version publiée sur GitHub est donc `v4.14.0`. La documentation reste en ligne. Utiliser LocalStack pour le labo est encore possible, mais il faut **épingler la version**, ne pas compter sur des correctifs futurs, et prévoir une porte de sortie.
- **Alternative vérifiée** : `moto` `5.2.6`, publiée le 23 novembre 2026, pour les tests Python et certains émulateurs. Page : <https://github.com/getmoto/moto/releases/latest>. Pour une API NestJS/TypeScript, LocalStack reste plus proche du SDK réel, mais moto est une piste de repli.
- **Ce qu'il règle** : tester les intégrations SQS/SNS/S3/DynamoDB/Lambda sans latence réseau réelle ni coût cloud.
- **Quand ne pas l'utiliser** : pour prédire la latence, le débit ou le coût réels d'AWS. LocalStack émule l'API, pas les performances d'AWS.
- **Ressources (hypothèse, non mesurée)** : 200–400 Mo au repos, 700 Mo à 1,8 Go selon les services activés.
- **Limites Docker suggérées** : `--cpus 2 --memory 2g --memory-swap 2g`, `pids_limit 512`.
- **Sécurité** : identifiants AWS factices, aucun identifiant réel dans l'environnement, volume éphémère, pas de persistance de données sensibles, port d'API sur `127.0.0.1`.

### 3.7 Kafka — journal d'événements rejouable

- **Rôle** : stocker un flux d'événements ordonné, durable et rejouable, avec des consommateurs qui avancent à leur rythme. C'est la brique des architectures event-driven et du change data capture.
- **Version vérifiée** : `4.4.0`, publiée le 22 octobre 2026. Page : <https://kafka.apache.org/community/downloads/>. La page donne l'image Docker `apache/kafka:4.4.0`.
- **Ce qu'il règle** : découpler producteurs et consommateurs, absorber un pic, rejouer après incident, alimenter plusieurs consommateurs.
- **Quand ne pas l'utiliser** : comme base de données transactionnelle, ou pour un simple travail en arrière-plan qu'une file RabbitMQ suffit à traiter.
- **Ressources (hypothèse, non mesurée)** : 600 Mo à 1 Go au repos, 1,2–1,8 Go sous charge avec un tas Java de 1 Go.
- **Limites Docker suggérées** : `--cpus 2 --memory 2g --memory-swap 2g`, `pids_limit 512`. Fixer `KAFKA_HEAP_OPTS=-Xmx1g -Xms512m`.
- **Sécurité** : un seul broker KRaft pour le labo, aucune exposition publique, authentification si plusieurs clients, rétention courte (`retention.ms` de quelques heures), disque plafonné par la rétention.
- **Note** : Kafka 4.x fonctionne en mode KRaft, sans ZooKeeper. C'est plus simple pour un labo, mais il faut lire la documentation de la version avant de copier une configuration ancienne.

### 3.8 Redpanda — alternative compatible Kafka (archive)

- **Rôle** : broker compatible API Kafka, écrit en C++, avec un seul binaire et sans JVM. Utile quand on veut tester du code Kafka avec moins de pièces mobiles.
- **Version vérifiée** : `v26.2.2`, publiée le 22 août 2026. Page : <https://github.com/redpanda-data/redpanda/releases/latest>.
- **État important vérifié le 1er décembre 2026** : le dépôt GitHub est **archivé depuis le 12 novembre 2026** et en lecture seule. La page de publication indique que c'est la dernière version publiée sur GitHub et renvoie vers la documentation Redpanda pour la suite.
- **Décision pour le labo** : utiliser **Kafka 4.4.0** comme choix principal, car il est maintenu. Garder Redpanda `v26.2.2` uniquement si un projet a déjà été écrit pour lui, avec la version épinglée.
- **Ressources (hypothèse, non mesurée)** : 500 Mo à 1 Go au repos, 1–1,8 Go sous charge.
- **Limites Docker suggérées** : `--cpus 2 --memory 2g --memory-swap 2g`.
- **Sécurité** : réseau interne, aucune exposition publique, rétention courte.

### 3.9 RabbitMQ — files de travail et routage

- **Rôle** : files de messages avec accusés de réception, routage par exchange, priorités, lettres mortes et files de travail. Très lisible pour apprendre les retries et les dead letters.
- **Version vérifiée** : `4.4.1`, publiée le 16 novembre 2026. Page : <https://github.com/rabbitmq/rabbitmq-server/releases/latest>.
- **Ce qu'il règle** : distribuer des tâches, découpler un producteur d'un consommateur lent, gérer les échecs avec une file de lettres mortes.
- **Quand ne pas l'utiliser** : quand il faut rejouer un flux depuis le début ou garder un journal durable de plusieurs jours ; Kafka est alors plus adapté.
- **Ressources (hypothèse, non mesurée)** : 100–250 Mo au repos, 300–800 Mo sous charge.
- **Limites Docker suggérées** : `--cpus 1 --memory 1g --memory-swap 1g`, `pids_limit 512`.
- **Sécurité** : la version `4.4.x` exige au moins Erlang 27 d'après les notes de publication. Changer le mot de passe par défaut, supprimer l'utilisateur `guest` distant, ne pas exposer la console d'administration, activer TLS si plusieurs machines.
- **Note de version** : la série `4.4` est une release de maintenance ; lire les notes de `4.4.0` avant de migrer.

### 3.10 NATS — messagerie légère

- **Rôle** : pub/sub très léger, avec JetStream pour la persistance et les accusés. Idéal pour le temps réel, les notifications et les petits services.
- **Version vérifiée** : `v2.15.3`, publiée le 11 novembre 2026. Page : <https://github.com/nats-io/nats-server/releases/latest>.
- **Ce qu'il règle** : diffuser un événement à plusieurs abonnés avec très peu de latence, sans la lourdeur d'un cluster Kafka.
- **Quand ne pas l'utiliser** : comme stockage longue durée ou comme base de données.
- **Ressources (hypothèse, non mesurée)** : 20–50 Mo au repos, 50–200 Mo avec JetStream.
- **Limites Docker suggérées** : `--cpus 0.5 --memory 512m --memory-swap 512m`.
- **Sécurité** : activer l'authentification, ne pas exposer le port de monitoring, plafonner la taille de JetStream et sa rétention.

### 3.11 Redis ou Valkey — cache et structures de données

- **Rôle** : cache, compteurs, verrous, files légères, ensembles triés, géolocalisation simple. Redis est la référence historique ; Valkey est le fork open source sous Linux Foundation.
- **Versions vérifiées** : Redis `8.12.0`, publiée le 22 novembre 2026, page <https://github.com/redis/redis/releases/latest>. Valkey `9.2.1`, page datée du 26 novembre 2026 (notes de version du 25 novembre 2026), page <https://github.com/valkey-io/valkey/releases/latest>.
- **Ce qu'il règle** : éviter des lectures répétées à la base, tenir un compteur atomique, poser un verrou court.
- **Quand ne pas l'utiliser** : comme source de vérité, pour stocker des objets volumineux, ou sans politique d'éviction.
- **Ressources (hypothèse, non mesurée)** : 30–80 Mo au repos, 100–400 Mo selon le jeu de données.
- **Limites Docker suggérées** : `--cpus 1 --memory 512m --memory-swap 512m`. Fixer `maxmemory` à 256–384 Mo et une politique explicite (`allkeys-lru` pour un cache, `noeviction` pour des verrous).
- **Sécurité** : mot de passe, aucun accès public, pas de commande dangereuse exposée, données jetables.
- **Choix** : pour un dépôt open source destiné à de jeunes développeurs, Valkey évite les questions de licence de Redis. Pour comprendre les articles historiques, Redis reste la référence. Les deux se ressemblent pour le labo ; choisir et l'écrire dans l'ADR du projet.

### 3.12 PostgreSQL — base relationnelle et partitionnement

- **Rôle** : la base de vérité des projets. Transactions, contraintes, index, requêtes SQL, et partitionnement déclaratif natif quand une table devient trop grosse.
- **Version vérifiée** : PostgreSQL `19.0`, publiée le 19 novembre 2026. Page de versions : <https://www.postgresql.org/support/versioning/>. Documentation du partitionnement : <https://www.postgresql.org/docs/current/ddl-partitioning.html>.
- **Ce qu'il règle** : la cohérence des données et la plupart des besoins relationnels avant de penser à distribuer.
- **Quand partitionner** : la documentation PostgreSQL donne un ordre de grandeur utile : le partitionnement devient intéressant quand une table dépasse la mémoire physique du serveur. Ce n'est pas une règle absolue, mais c'est un bon point de départ pour mesurer.
- **Outils de partitionnement** :
  - `pg_partman` `v5.5.1`, publiée le 17 novembre 2026, page <https://github.com/pgpartman/pg_partman/releases/latest>. Il automatise la création et la suppression de partitions.
  - `Citus` `v14.3.0`, publiée le 23 octobre 2026, page <https://github.com/citusdata/citus/releases/latest>. Il ajoute le sharding et la distribution. La note de version cite des correctifs sur PostgreSQL 16 à 18 ; la compatibilité avec PostgreSQL 19 n'est **pas vérifiée** dans ce document. À tester avant de combiner les deux.
- **Ressources (hypothèse, non mesurée)** : 100–250 Mo au repos, 400 Mo à 1,5 Go sous charge. Avec `shared_buffers` à 256–512 Mo.
- **Limites Docker suggérées** : `--cpus 2 --memory 2g --memory-swap 2g`, `pids_limit 512`.
- **Sécurité** : mot de passe fort, `scram-sha-256`, pas de `trust`, écoute sur le réseau Docker uniquement, sauvegarde de labo jetable. Ne jamais monter un volume de production.
- **Partitionnement** : commencer par une table partitionnée par date ou par hash, avec un petit nombre de partitions. La documentation PostgreSQL rappelle que trop de partitions augmentent le temps de planification et la mémoire. Mesurer avant d'en ajouter.

### 3.13 MinIO — stockage objet compatible S3 (archive)

- **Rôle** : stockage objet compatible S3, très pratique pour tester des uploads, des presigned URLs et des traitements de fichiers.
- **Version vérifiée** : dernière publication `RELEASE.2025-10-15T17-29-55Z`, publiée le 16 octobre 2025. Page : <https://github.com/minio/minio/releases/latest>.
- **État important vérifié le 1er décembre 2026** : le dépôt GitHub est **archivé depuis le 25 avril 2026** et en lecture seule. La dernière version publiée est un correctif de sécurité (élévation de privilèges via contournement de politique de session dans les comptes de service et STS). Utiliser cette version impose de l'épingler et d'accepter l'absence de correctifs futurs.
- **Décision pour le labo** : ne pas en faire le choix par défaut d'un nouveau projet open source. Le garder pour reproduire un projet existant, avec la version épinglée et un avertissement clair.
- **Alternative vérifiée** : SeaweedFS `4.56`, publiée le 30 novembre 2026, page <https://github.com/seaweedfs/seaweedfs/releases/latest>. Il fournit une passerelle S3 et reste maintenu. La compatibilité exacte avec chaque SDK doit être testée sur les routes utilisées, pas supposée.
- **Ressources (hypothèse, non mesurée)** : 100–200 Mo au repos, 200–500 Mo sous charge.
- **Limites Docker suggérées** : `--cpus 1 --memory 1g --memory-swap 1g`.
- **Sécurité** : identifiants factices, port sur `127.0.0.1`, aucun bucket public, volume jetable.

### 3.14 OpenTelemetry Collector — le point de passage des télémétries

- **Rôle** : recevoir traces, métriques et logs (souvent en OTLP), les traiter (batch, filtrage, échantillonnage) et les exporter vers Prometheus, Jaeger, Tempo ou un autre backend.
- **Version vérifiée** : `v0.166.0` / `v1.72.0`, publiée le 23 novembre 2026. Page : <https://github.com/open-telemetry/opentelemetry-collector/releases/latest>. Documentation : <https://opentelemetry.io/docs/collector/>.
- **Ce qu'il règle** : éviter que chaque service parle directement à chaque backend ; centraliser le batching, les retries et l'échantillonnage.
- **Quand ne pas l'utiliser** : pour un seul service et un seul backend, la documentation OTel rappelle qu'un export direct suffit souvent pour démarrer. Le collecteur devient utile quand il y a plusieurs services ou plusieurs backends.
- **Ressources (hypothèse, non mesurée)** : 40–100 Mo au repos, 100–300 Mo sous charge.
- **Limites Docker suggérées** : `--cpus 1 --memory 512m --memory-swap 512m`.
- **Sécurité** : receveur OTLP sur le réseau interne uniquement, pas de port public, mémoires et files bornées, pas de données personnelles dans les attributs.

### 3.15 Prometheus — métriques

- **Rôle** : collecter et stocker des séries temporelles, interroger avec PromQL, alerter. C'est la mémoire chiffrée du labo.
- **Version vérifiée** : `v3.16.0`, publiée le 4 novembre 2026 (page datée du 5 novembre 2026). Page : <https://github.com/prometheus/prometheus/releases/latest>. Documentation : <https://prometheus.io/docs/introduction/overview/>.
- **Ce qu'il règle** : voir l'évolution du CPU, de la RAM, des files, des erreurs et des latences pendant la charge.
- **Quand ne pas l'utiliser** : pour de la facturation à l'unité près ; la documentation Prometheus le dit explicitement, ce n'est pas un système 100 % exact.
- **Ressources (hypothèse, non mesurée)** : 150–300 Mo au repos, 300–800 Mo avec une rétention courte.
- **Limites Docker suggérées** : `--cpus 1 --memory 1g --memory-swap 1g`. Rétention `48h` à `7d` et plafond de taille (`--storage.tsdb.retention.size`).
- **Sécurité** : interface sur `127.0.0.1`, pas d'accès public, scrape interval raisonnable (15 s ou plus), pas de metric cardinalité explosive.

### 3.16 Grafana — tableaux de bord

- **Rôle** : visualiser les métriques Prometheus et les traces Jaeger/Tempo, comparer deux sessions, partager une capture.
- **Version vérifiée** : `v13.3.2`, publiée le 24 novembre 2026. Page : <https://github.com/grafana/grafana/releases/latest>.
- **Ce qu'il règle** : rendre visible ce que les chiffres bruts cachent.
- **Quand ne pas l'utiliser** : pour remplacer une mesure ou pour exposer des données à l'extérieur.
- **Ressources (hypothèse, non mesurée)** : 100–200 Mo au repos, 200–400 Mo sous charge.
- **Limites Docker suggérées** : `--cpus 0.5 --memory 512m --memory-swap 512m`.
- **Sécurité** : mot de passe d'administration fort, anonymat désactivé, interface sur `127.0.0.1`, aucun plugin non vérifié.

### 3.17 Jaeger ou Tempo — traces distribuées

- **Rôle** : stocker et afficher les traces d'une requête qui traverse plusieurs services. Indispensable dès qu'on passe du monolithe aux microservices.
- **Versions vérifiées** : Jaeger `v2.23.0`, publiée le 5 novembre 2026, page <https://github.com/jaegertracing/jaeger/releases/latest>. Tempo `v3.1.1`, publiée le 21 octobre 2026, page <https://github.com/grafana/tempo/releases/latest>.
- **Ce qu'il règle** : voir où le temps est passé et quel service a échoué, au lieu de deviner.
- **Quand ne pas l'utiliser** : pour un seul service sans dépendance ; les logs et les métriques suffisent souvent.
- **Ressources (hypothèse, non mesurée)** : 150–300 Mo au repos, 300–800 Mo sous charge.
- **Limites Docker suggérées** : `--cpus 1 --memory 1g --memory-swap 1g`.
- **Sécurité** : receveur sur le réseau interne, interface sur `127.0.0.1`, rétention courte, échantillonnage pour ne pas stocker toutes les traces.
- **Choix** : Jaeger est le plus simple pour débuter et pour comparer avec les articles historiques. Tempo s'intègre bien à Grafana et au stockage objet. Choisir un seul backend de traces par session.

### 3.18 Chaos Mesh — chaos dans Kubernetes

- **Rôle** : injecter des pannes dans un cluster Kubernetes : perte de pod, latence réseau, partition, erreur HTTP, stress CPU ou mémoire, IO. Les expériences sont déclaratives et se nettoient avec le cluster.
- **Version vérifiée** : `v2.8.9`, publiée le 28 novembre 2026. Page : <https://github.com/chaos-mesh/chaos-mesh/releases/latest>.
- **Ce qu'il règle** : prouver qu'un système distribué survit à la perte d'un pod, d'un nœud ou d'un lien réseau.
- **Quand ne pas l'utiliser** : sans état stable défini, sans observabilité, ou sur un cluster qui sert autre chose que le labo.
- **Ressources (hypothèse, non mesurée)** : 200–400 Mo au repos pour l'ensemble contrôleur + dashboard + démon, 300–700 Mo pendant une expérience.
- **Limites Docker suggérées** : plafonner le cluster k3d à `--cpus 2 --memory 4g`, et poser un `ResourceQuota` pour le namespace `chaos`.
- **Sécurité** : le démon de chaos a besoin de privilèges dans le nœud du cluster. Il doit rester **à l'intérieur** du conteneur k3d, jamais sur l'hôte. Le dashboard Chaos Mesh n'est pas exposé publiquement.
- **Note de version vérifiée** : à partir de `v2.8.9`, les images du chart sont tirées de `cr.chaos-mesh.dev` par défaut ; la note indique comment revenir à `ghcr.io` avec `images.registry=ghcr.io`. Épingler les versions.

### 3.19 Litmus — alternative de chaos (lourde)

- **Rôle** : plateforme de chaos engineering pour Kubernetes, avec un centre de contrôle, des expériences et des rapports.
- **Version vérifiée** : `3.33.0`, publiée le 15 octobre 2026. Page : <https://github.com/litmuschaos/litmus/releases/latest>.
- **Ce qu'il règle** : organiser des campagnes de chaos et conserver un historique.
- **Quand ne pas l'utiliser** : sur une machine de labo unique où l'on veut juste tuer un pod. Chaos Mesh est plus léger et suffit. Litmus ajoute plusieurs services, une base et une interface, ce qui coûte cher en RAM.
- **Ressources (hypothèse, non mesurée)** : 700 Mo à 1,2 Go au repos, 1,5–2,5 Go en campagne.
- **Limites Docker suggérées** : si vraiment utilisé, `--cpus 2 --memory 2g` pour l'ensemble, et un namespace dédié.
- **Sécurité** : ne pas exposer le portail, isolation réseau, pas de campagne sur un cluster partagé avec d'autres projets.

---

## 4. Profils, budget et plafonds

On ne lance jamais tout. Trois profils couvrent les besoins, du plus simple au plus lourd. Chaque profil tient sous le plafond de 9 Go de RAM et 4 cœurs.

### 4.1 Les trois profils

| Profil | Contenu | Plafonds additionnés | RSS attendu (hypothèse) |
|---|---|---:|---:|
| **A — API et base** | k6, Toxiproxy, PostgreSQL, Redis, OTel, Prometheus, Grafana | environ 5,2 Go | 2–3 Go |
| **B — événements** | Profil A + un seul broker (Kafka **ou** RabbitMQ **ou** NATS) + LocalStack | environ 9 Go | 4–6 Go |
| **C — Kubernetes et chaos** | k3d (un nœud), Chaos Mesh, OTel, Prometheus, Grafana, k6 | environ 8 Go | 4–6 Go |

> **Règle** : un seul profil à la fois. Le profil B ne prend qu'**un** broker. Le profil C ne lance ni LocalStack ni un second cluster. Si un projet a besoin de deux briques lourdes, on fait deux sessions, pas une seule plus grosse.

### 4.2 Tableau récapitulatif des estimations

**Hypothèses d'ingénierie, non mesurées sur cette machine de labo.** À remplacer par `docker stats` et les compteurs cgroup. Les plafonds Docker sont des maximums, pas des réservations.

| Composant | Version vérifiée | Repos (estimation) | Charge (estimation) | `--cpus` | `--memory` |
|---|---|---:|---:|---:|---:|
| k6 | 2.4.0 | 30–80 Mo | 100–500 Mo | 1.5 | 512m |
| Toxiproxy | 2.13.0 | 10–20 Mo | 20–50 Mo | 0.5 | 128m |
| Pumba | 1.6.0 | 15–30 Mo | 30–60 Mo | 0.5 | 128m |
| k3d (nœud unique) | 5.9.0 | 400–800 Mo | 1,5–3 Go | 2 | 4g |
| kind (nœud unique) | 0.33.0 | 500 Mo–1 Go | 1,5–3 Go | 2 | 4g |
| LocalStack | 4.14.0 | 200–400 Mo | 700 Mo–1,8 Go | 2 | 2g |
| moto | 5.2.6 | 50–120 Mo | 100–300 Mo | 0.5 | 512m |
| Kafka (1 broker KRaft) | 4.4.0 | 600 Mo–1 Go | 1,2–1,8 Go | 2 | 2g |
| Redpanda | 26.2.2 | 500 Mo–1 Go | 1–1,8 Go | 2 | 2g |
| RabbitMQ | 4.4.1 | 100–250 Mo | 300–800 Mo | 1 | 1g |
| NATS | 2.15.3 | 20–50 Mo | 50–200 Mo | 0.5 | 512m |
| Redis / Valkey | 8.12.0 / 9.2.1 | 30–80 Mo | 100–400 Mo | 1 | 512m |
| PostgreSQL | 19.0 | 100–250 Mo | 400 Mo–1,5 Go | 2 | 2g |
| pg_partman | 5.5.1 | inclus | inclus | — | — |
| Citus | 14.3.0 | 200–400 Mo | 500 Mo–1,5 Go | 2 | 2g |
| MinIO (archive) | RELEASE.2025-10-15 | 100–200 Mo | 200–500 Mo | 1 | 1g |
| SeaweedFS | 4.56 | 100–250 Mo | 200–600 Mo | 1 | 1g |
| OTel Collector | 0.166.0 | 40–100 Mo | 100–300 Mo | 1 | 512m |
| Prometheus | 3.16.0 | 150–300 Mo | 300–800 Mo | 1 | 1g |
| Grafana | 13.3.2 | 100–200 Mo | 200–400 Mo | 0.5 | 512m |
| Jaeger | 2.23.0 | 150–300 Mo | 300–800 Mo | 1 | 1g |
| Tempo | 3.1.1 | 150–300 Mo | 300–800 Mo | 1 | 1g |
| Chaos Mesh | 2.8.9 | 200–400 Mo | 300–700 Mo | — | dans k3d |
| Litmus | 3.33.0 | 700 Mo–1,2 Go | 1,5–2,5 Go | — | 2g |

### 4.3 Le plafond de la session

Quelle que soit la somme des plafonds, la session entière ne doit jamais dépasser :

- **4 cœurs** de CPU cumulés ;
- **9 Go** de RAM cumulée ;
- **25 Go** de disque ;
- **2 heures** de durée par défaut.

Le chien de garde et le `timeout` sont là pour ça. Un plafond par conteneur ne protège pas si on lance vingt conteneurs : il faut aussi un plafond de session.

---

## 5. Le compose de référence

Ce squelette montre les bonnes pratiques. Il n'est pas à lancer tel quel : les images et les tags doivent être vérifiés sur le registre, et chaque service a besoin de son propre réglage.

> **Noms et tags d'image** : les versions logicielles sont vérifiées, mais les noms d'images et les tags exacts sur Docker Hub ou GHCR ne le sont pas dans ce document, sauf quand la page officielle les donne (par exemple `apache/kafka:4.4.0`). Les valeurs ci-dessous sont des exemples à re-vérifier sur le registre, puis à épingler par digest.

```yaml
name: labo

services:
  postgres:
    image: postgres:19
    cpus: "2.0"
    mem_limit: 2g
    memswap_limit: 2g
    pids_limit: 512
    environment:
      POSTGRES_PASSWORD: ${LABO_PG_PASSWORD:?mot_de_passe_jetable_obligatoire}
      POSTGRES_DB: labo
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks: [labo]
    restart: "no"
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"

  redis:
    image: valkey/valkey:9
    cpus: "1.0"
    mem_limit: 512m
    memswap_limit: 512m
    pids_limit: 256
    command: ["valkey-server", "--maxmemory", "384mb", "--maxmemory-policy", "allkeys-lru"]
    networks: [labo]
    restart: "no"
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"

  toxiproxy:
    image: shopify/toxiproxy:2.13.0
    cpus: "0.5"
    mem_limit: 128m
    memswap_limit: 128m
    pids_limit: 128
    networks: [labo]
    restart: "no"

  otel:
    image: otel/opentelemetry-collector-contrib:0.166.0
    cpus: "1.0"
    mem_limit: 512m
    memswap_limit: 512m
    networks: [labo]
    restart: "no"

  prometheus:
    image: prom/prometheus:v3.16.0
    cpus: "1.0"
    mem_limit: 1g
    memswap_limit: 1g
    command:
      - "--config.file=/etc/prometheus/prometheus.yml"
      - "--storage.tsdb.retention.time=48h"
      - "--storage.tsdb.retention.size=4GB"
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - promdata:/prometheus
    networks: [labo]
    restart: "no"

  grafana:
    image: grafana/grafana:13.3.2
    cpus: "0.5"
    mem_limit: 512m
    memswap_limit: 512m
    environment:
      GF_SECURITY_ADMIN_PASSWORD: ${LABO_GRAFANA_PASSWORD:?mot_de_passe_jetable_obligatoire}
      GF_AUTH_ANONYMOUS_ENABLED: "false"
    ports:
      - "127.0.0.1:3001:3000"
    networks: [labo]
    restart: "no"

volumes:
  pgdata:
  promdata:

networks:
  labo:
    name: labo
```

### 5.1 Les règles de sécurité du compose

- `restart: "no"` partout : un conteneur de labo ne redémarre pas tout seul après un arrêt.
- `memswap_limit` égal à `mem_limit` : pas de swap surprise, pas de disque qui se remplit silencieusement.
- `pids_limit` : évite qu'un fork bomb local ne sature l'hôte.
- Logs avec `max-size` et `max-file` : un log infini est un disque plein.
- `ports` uniquement sur `127.0.0.1` pour les interfaces.
- Réseau nommé `labo` : la production est sur d'autres réseaux.
- Aucun `privileged`, aucun `network_mode: host`, aucun montage de `/var/run/docker.sock` dans l'application.
- Pour les bases, `read_only: true` n'est pas toujours possible ; dans ce cas, monter seulement les volumes nécessaires et un `tmpfs` pour `/tmp`.

### 5.2 Les limites à l'intérieur de Kubernetes

Docker plafonne les nœuds. Kubernetes doit aussi plafonner les pods. Un exemple de `ResourceQuota` et de `LimitRange` pour le namespace de test :

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: labo-quota
  namespace: labo
spec:
  hard:
    requests.cpu: "2"
    requests.memory: 3Gi
    limits.cpu: "3"
    limits.memory: 4Gi
    pods: "15"
---
apiVersion: v1
kind: LimitRange
metadata:
  name: labo-limits
  namespace: labo
spec:
  limits:
    - type: Container
      default:
        cpu: "500m"
        memory: "512Mi"
      defaultRequest:
        cpu: "100m"
        memory: "128Mi"
      max:
        cpu: "1"
        memory: "1Gi"
```

Ces valeurs sont un point de départ, pas une vérité. Elles se règlent après avoir observé les pods avec `kubectl top`.

---

## 6. Scripts de sécurité et d'arrêt

Les scripts ci-dessous sont des **modèles**. Ils ne sont pas exécutés dans ce document. Les rendre exécutables seulement au moment de la session, et les relire avant usage.

### 6.1 `labo-window.sh` — fenêtre horaire

```bash
#!/usr/bin/env bash
set -euo pipefail

hour=$(date +%H)
case "$hour" in
  01|02|03|04) ;;
  *)
    echo "Refus: hors fenetre 01:00-05:00 (heure actuelle: $hour)"
    exit 1
    ;;
esac

if [ "${LABO_WINDOW_ACK:-}" != "oui" ]; then
  echo "Refus: definir LABO_WINDOW_ACK=oui apres verification des pics de production"
  exit 1
fi

echo "Fenetre OK"
```

### 6.2 `labo-preflight.sh` — marge de ressources

```bash
#!/usr/bin/env bash
set -euo pipefail

need_ram_mb=${LABO_MIN_FREE_RAM_MB:-10240}
need_disk_mb=${LABO_MIN_FREE_DISK_MB:-61440}
max_load=${LABO_MAX_LOAD1:-2}

free_ram_mb=$(awk '/MemAvailable/ { print int($2 / 1024) }' /proc/meminfo)
load1=$(awk '{ print $1 }' /proc/loadavg)
disk_mb=$(df -Pm /var/lib/docker | awk 'NR == 2 { print $4 }')

if [ "$free_ram_mb" -lt "$need_ram_mb" ]; then
  echo "Refus: RAM libre ${free_ram_mb} Mo < ${need_ram_mb} Mo"
  exit 1
fi

if [ "$(printf '%.0f' "$load1")" -gt "$max_load" ]; then
  echo "Refus: load1 ${load1} > ${max_load}"
  exit 1
fi

if [ "$disk_mb" -lt "$need_disk_mb" ]; then
  echo "Refus: disque libre ${disk_mb} Mo < ${need_disk_mb} Mo"
  exit 1
fi

echo "OK: RAM ${free_ram_mb} Mo, load1 ${load1}, disque ${disk_mb} Mo"
```

### 6.3 `labo-lock.sh` — verrou de session

```bash
#!/usr/bin/env bash
set -euo pipefail

lock=/tmp/labo.lock
if [ -e "$lock" ]; then
  echo "Refus: une session labo est deja marquee active ($lock)"
  exit 1
fi

printf 'pid=%s date=%s\n' "$$" "$(date -Is)" > "$lock"
echo "Verrou pose: $lock"
```

`labo-lock.sh` ne retire pas le verrou lui-même : il quitte juste après l'avoir posé. C'est le **script de session** qui doit garantir le retrait, même en cas d'erreur, avec un `trap` :

```bash
trap 'docker compose -p labo down --remove-orphans -v >/dev/null 2>&1 || true; rm -f /tmp/labo.lock' EXIT
```

### 6.4 `labo-watchdog.sh` — chien de garde et arrêt automatique

```bash
#!/usr/bin/env bash
set -euo pipefail

deadline=${LABO_DEADLINE:-$(date -d 'today 05:00' +%s)}

while [ "$(date +%s)" -lt "$deadline" ]; do
  sleep 60
done

docker compose -p labo down --remove-orphans -v
rm -f /tmp/labo.lock
echo "Arret automatique effectue"
```

Le script de session, avec double protection :

```bash
#!/usr/bin/env bash
set -euo pipefail

./labo-window.sh
./labo-preflight.sh
./labo-lock.sh
trap 'docker compose -p labo down --remove-orphans -v >/dev/null 2>&1 || true; rm -f /tmp/labo.lock' EXIT

nohup ./labo-watchdog.sh > /tmp/labo-watchdog.log 2>&1 &
timeout --signal=INT --kill-after=60s 2h docker compose -p labo up
```

### 6.5 Nettoyage sans toucher la production

```bash
docker compose -p labo down --remove-orphans -v --rmi local
```

Et si un conteneur orphelin du labo reste :

```bash
docker ps -a --filter "label=com.docker.compose.project=labo" --format '{{.ID}}' \
  | xargs -r docker rm -f
```

Ce qu'il ne faut **jamais** faire :

```bash
docker system prune -af
docker volume prune -f
docker network prune -f
```

Ces commandes ne distinguent pas le labo de la production. Même avec de bonnes intentions, elles peuvent supprimer un volume ou une image utilisés par un site en ligne.

### 6.6 Surveillance du disque pendant la session

```bash
watch -n 30 'df -h /var/lib/docker; docker system df'
```

Si le disque libre passe sous 20 Go, arrêter immédiatement la session. Un broker ou une base qui remplit le disque peut bloquer la production.

---

## 7. Recettes de mesure par projet

Chaque recette suit la même logique : un problème, une mesure de départ, la plus petite brique, puis la mesure d'arrivée. Les outils sont ceux du §3.

### 7.1 API NestJS et base relationnelle

**Problème** : l'API ralentit quand le nombre de requêtes augmente. On ne sait pas si c'est le CPU, la base ou les connexions.

**Mesure de départ** :
- k6 en montée lente, sans limite de base particulière.
- Prometheus pour le CPU et la RAM du conteneur.
- `pg_stat_statements` et `EXPLAIN ANALYZE` pour les requêtes lentes.
- p50, p95, p99, taux d'erreur.

**Plus petite brique** : un index, une requête corrigée, un pool de connexions mieux réglé, ou un cache Redis. Une seule brique à la fois.

**Mesure d'arrivée** : les mêmes chiffres, avec la même charge, la même durée et les mêmes limites. Si p95 ne bouge pas, la brique est retirée.

### 7.2 Latence et panne d'une dépendance

```mermaid
sequenceDiagram
    participant K as k6
    participant T as Toxiproxy
    participant A as API NestJS
    participant D as PostgreSQL
    K->>T: requete HTTP
    T->>A: + latence ajoutee
    A->>D: requete SQL
    D-->>A: lignes
    A-->>T: reponse
    T-->>K: reponse
```

**Problème** : la dépendance ralentit ou tombe. Le service doit-il attendre, réessayer, ou répondre dégradé ?

**Mesure de départ** : temps de réponse et taux d'erreur sans toxique.

**Plus petite brique** : un toxique de latence de 100 ms, puis 500 ms, puis une coupure. On observe les timeouts, les retries et le disjoncteur.

**Mesure d'arrivée** : le service tient-il ? Le retry ne crée-t-il pas une tempête ? La file de messages grossit-elle ? On consigne le seuil exact où le comportement change.

### 7.3 Pic de trafic (billetterie, e-commerce)

**Problème** : un pic soudain casse le système, ou fait exploser la latence.

**Mesure de départ** : plateau à un débit connu, puis montée rapide.

**Plus petite brique** : une file pour absorber le pic, un cache pour les lectures chaudes, ou une salle d'attente. On n'ajoute pas les trois.

**Mesure d'arrivée** : le pic est-il absorbé ? Combien de temps la file met-elle à se vider ? Le taux d'erreur reste-t-il sous le seuil ? Le système revient-il à la ligne de base ?

### 7.4 Messages et idempotence

**Problème** : un message arrive deux fois, ou un consommateur meurt au milieu du traitement.

**Mesure de départ** : un producteur qui envoie un doublon volontaire, un consommateur qui tombe entre la lecture et l'accusé.

**Plus petite brique** : une clé d'idempotence, un accusé après traitement, une table de déduplication, ou une lettre morte.

**Mesure d'arrivée** : le doublon est-il absorbé ? Le message est-il rejoué sans effet de bord ? La file de lettres mortes est-elle vide ou expliquée ?

### 7.5 Kubernetes, readiness et redémarrages

**Problème** : un pod redémarre, mais le service ne s'en aperçoit pas, ou envoie du trafic à un pod qui n'est pas prêt.

**Mesure de départ** : déployer l'API dans k3d avec des sondes, puis tuer un pod avec Chaos Mesh ou Pumba.

**Plus petite brique** : une readiness probe correcte, un délai de grâce, un budget de disruption, ou un retry côté client.

**Mesure d'arrivée** : combien de requêtes échouent pendant le redémarrage ? Le service revient-il à la ligne de base en combien de secondes ?

### 7.6 Stockage objet et gros fichiers

**Problème** : les uploads remplissent le disque ou saturent la bande passante.

**Mesure de départ** : uploader des fichiers de taille connue, mesurer le débit et l'utilisation disque.

**Plus petite brique** : une limite de taille, un stockage objet, une URL présignée, ou une compression. Une seule.

**Mesure d'arrivée** : le disque reste-t-il sous le plafond ? Le débit est-il acceptable ? Le fichier est-il lisible après coup ?

### 7.7 Quelle brique pour quel type de projet

| Projet cible | Pression à simuler | Outils du labo | Hors périmètre de ce document |
|---|---|---|---|
| E-commerce type Amazon | pics lecture/écriture, checkout, files | k6, PostgreSQL, Redis, Kafka ou RabbitMQ, Toxiproxy | moteur de recherche, CDN réelle |
| VTC type Uber/Yango | géolocalisation, dispatch, WebSocket | k6 (WebSocket), PostgreSQL, Redis, NATS, Toxiproxy | PostGIS (voir `SOURCES.md`), H3 |
| Streaming type Netflix/YouTube | bande passante, origine, cache | k6, SeaweedFS, Toxiproxy (bande passante) | CDN réelle, encodeurs vidéo |
| Visioconférence type Zoom | latence, gigue, perte, signaling | Toxiproxy, Pumba (netem), k6 (WebSocket) | média WebRTC réel (SFU) |
| Chat type Discord/WhatsApp | fan-out, reconnexions, files | NATS ou Redis, k6 (WebSocket), Toxiproxy | applications mobiles |
| ML temps réel | débit, files, timeouts | k6, Toxiproxy, OTel | GPU et modèles (aucun GPU n'est mentionné dans les ressources de la machine de labo) |
| Paiements | idempotence, pannes, cohérence | PostgreSQL, Toxiproxy, Chaos Mesh, k6 | PSP réel, conformité PCI |
| Recherche | index, fraîcheur, pertinence | k6, PostgreSQL | moteur de recherche (à ajouter après mesure) |
| Billetterie | pic extrême, verrou, stock | k6 (pic), PostgreSQL, Redis, Toxiproxy | bots et files d'attente réelles |

Ce tableau est volontairement honnête : le labo ne simule pas tout. Il simule **le goulot mesurable** de chaque projet. Le reste s'ajoute quand une mesure le justifie.

---

## 8. Journal de vérification

Toutes les pages ci-dessous ont été ouvertes le **1er décembre 2026** avec l'outil de récupération de page. Les versions sont celles affichées par la page officielle à cette date.

| Outil | Lien vérifié | Version | Date de publication | Statut |
|---|---|---|---|---|
| k6 | <https://github.com/grafana/k6/releases/latest> | 2.4.0 | 12 novembre 2026 | Vérifié |
| Documentation k6 | <https://grafana.com/docs/k6/latest/> | — | documentation vivante | Vérifié |
| Toxiproxy | <https://github.com/Shopify/toxiproxy/releases/latest> | 2.13.0 | 14 octobre 2026 | Vérifié |
| Pumba | <https://github.com/alexei-led/pumba/releases/latest> | 1.6.0 | 5 novembre 2026 | Vérifié |
| k3d | <https://github.com/k3d-io/k3d/releases/latest> | 5.9.0 | 2 juin 2026 | Vérifié |
| Documentation k3d | <https://k3d.io/stable/> | — | documentation vivante | Vérifié |
| kind | <https://github.com/kubernetes-sigs/kind/releases/latest> | 0.33.0 | 26 août 2026 | Vérifié |
| Documentation kind | <https://kind.sigs.k8s.io/docs/user/quick-start/> | — | page datée du 1er décembre 2026 | Vérifié |
| LocalStack | <https://github.com/localstack/localstack/releases/latest> | 4.14.0 | 26 février 2026 | Vérifié, **dépôt archivé le 23 mars 2026** |
| Documentation LocalStack | <https://docs.localstack.cloud/> | — | documentation vivante | Vérifié |
| moto | <https://github.com/getmoto/moto/releases/latest> | 5.2.6 | 23 novembre 2026 | Vérifié |
| Kafka | <https://kafka.apache.org/community/downloads/> | 4.4.0 | 22 octobre 2026 | Vérifié |
| Redpanda | <https://github.com/redpanda-data/redpanda/releases/latest> | 26.2.2 | 22 août 2026 | Vérifié, **dépôt archivé le 12 novembre 2026** |
| RabbitMQ | <https://github.com/rabbitmq/rabbitmq-server/releases/latest> | 4.4.1 | 16 novembre 2026 | Vérifié |
| NATS | <https://github.com/nats-io/nats-server/releases/latest> | 2.15.3 | 11 novembre 2026 | Vérifié |
| Redis | <https://github.com/redis/redis/releases/latest> | 8.12.0 | 22 novembre 2026 | Vérifié |
| Valkey | <https://github.com/valkey-io/valkey/releases/latest> | 9.2.1 | 26 novembre 2026 (notes du 25) | Vérifié |
| PostgreSQL | <https://www.postgresql.org/support/versioning/> | 19.0 | 19 novembre 2026 | Vérifié |
| Partitionnement PostgreSQL | <https://www.postgresql.org/docs/current/ddl-partitioning.html> | documentation 19 | documentation vivante | Vérifié |
| pg_partman | <https://github.com/pgpartman/pg_partman/releases/latest> | 5.5.1 | 17 novembre 2026 | Vérifié |
| Citus | <https://github.com/citusdata/citus/releases/latest> | 14.3.0 | 23 octobre 2026 | Vérifié |
| MinIO | <https://github.com/minio/minio/releases/latest> | RELEASE.2025-10-15T17-29-55Z | 16 octobre 2025 | Vérifié, **dépôt archivé le 25 avril 2026** |
| SeaweedFS | <https://github.com/seaweedfs/seaweedfs/releases/latest> | 4.56 | 30 novembre 2026 | Vérifié |
| OTel Collector | <https://github.com/open-telemetry/opentelemetry-collector/releases/latest> | 0.166.0 / 1.72.0 | 23 novembre 2026 | Vérifié |
| Documentation OTel | <https://opentelemetry.io/docs/collector/> | — | documentation vivante | Vérifié |
| Prometheus | <https://github.com/prometheus/prometheus/releases/latest> | 3.16.0 | 4 novembre 2026 | Vérifié |
| Documentation Prometheus | <https://prometheus.io/docs/introduction/overview/> | — | documentation vivante | Vérifié |
| Grafana | <https://github.com/grafana/grafana/releases/latest> | 13.3.2 | 24 novembre 2026 | Vérifié |
| Jaeger | <https://github.com/jaegertracing/jaeger/releases/latest> | 2.23.0 | 5 novembre 2026 | Vérifié |
| Tempo | <https://github.com/grafana/tempo/releases/latest> | 3.1.1 | 21 octobre 2026 | Vérifié |
| Chaos Mesh | <https://github.com/chaos-mesh/chaos-mesh/releases/latest> | 2.8.9 | 28 novembre 2026 | Vérifié |
| Litmus | <https://github.com/litmuschaos/litmus/releases/latest> | 3.33.0 | 15 octobre 2026 | Vérifié |
| Limites de ressources Docker | <https://docs.docker.com/engine/containers/resource_constraints/> | — | documentation vivante | Vérifié |
| Principes du chaos | <https://principlesofchaos.org/> | — | dernière mise à jour mars 2019 | Vérifié |

### 8.1 Faits de version utilisés dans ce document

- k6 `v2.4.0` déprécie les sorties InfluxDB et Prometheus remote-write et recommande OpenTelemetry.
- Toxiproxy `v2.13.0` ajoute une authentification par jeton porteur optionnelle (`TOXIPROXY_AUTH_TOKEN`).
- RabbitMQ `4.4.x` exige Erlang 27 au minimum.
- Chaos Mesh `v2.8.9` tire ses images de `cr.chaos-mesh.dev` par défaut, avec retour possible à `ghcr.io`.
- kind `v0.33.0` utilise Kubernetes 1.37 par défaut.
- LocalStack, Redpanda et MinIO ont un dépôt GitHub archivé aux dates indiquées.

---

## 9. Ce qui n'a pas pu être vérifié

| Élément | Problème constaté | Décision |
|---|---|---|
| Garage comme alternative de stockage objet | La page <https://github.com/garage-labs/garage/releases/latest> renvoie une erreur 404 au 1er décembre 2026. | **Non vérifié.** Ne pas l'utiliser comme référence dans ce document. |
| Tags exacts des images Docker | Les versions logicielles sont vérifiées, mais les tags sur Docker Hub ou GHCR ne l'ont pas été, sauf `apache/kafka:4.4.0` donné par la page Kafka. | **Non vérifié.** Épingler après vérification sur le registre. |
| Compatibilité Citus 14.3.0 avec PostgreSQL 19 | La note de version cite des correctifs sur PostgreSQL 16 à 18 ; PostgreSQL 19 est sorti après. | **Non vérifié.** Tester avant de combiner. |
| Compatibilité pg_partman 5.5.1 avec PostgreSQL 19 | La page de version ne donne pas la matrice de compatibilité complète. | **Non vérifié.** Tester avant de déployer. |
| PostGIS, H3 et moteurs de recherche | Ces briques ne font pas partie de la boîte à outils de ce document. | Voir `SOURCES.md` ; non re-vérifiées ici. |
| Performances réelles des outils sur cette machine de labo | Aucune mesure n'a été faite : le document interdit de lancer une charge. | **Hypothèse.** Mesurer avant de conclure. |

Quand une information est marquée **non vérifié**, elle ne peut pas servir de preuve principale. Elle peut servir de piste, à condition de la re-vérifier avant de l'enseigner ou de la publier.

---

## 10. Comment re-vérifier une version

La vérification doit être refaite avant de publier un cours, un article ou un dépôt open source. Les versions bougent vite.

### 10.1 GitHub

- Dernière version : `https://github.com/OWNER/REPO/releases/latest`.
- Métadonnées et date : `https://api.github.com/repos/OWNER/REPO`.
- Dernier commit : `https://api.github.com/repos/OWNER/REPO/commits?per_page=1`.
- Lire `tag_name`, `published_at`, `stargazers_count`, `pushed_at`, `archived`.

Si `archived` vaut `true`, le dépôt est en lecture seule : il faut le dire et chercher une alternative maintenue.

### 10.2 Projets qui ne publient pas sur GitHub

- Kafka : <https://kafka.apache.org/community/downloads/>.
- PostgreSQL : <https://www.postgresql.org/support/versioning/>.
- Docker : page officielle de documentation et registre d'images.

### 10.3 Règle de fraîcheur

1. Une version majeure de plus de six mois doit être re-vérifiée avant d'être citée.
2. Un dépôt archivé n'est pas une référence de production, même s'il reste populaire.
3. Un tag d'image n'est pas une version tant qu'il n'a pas été lu sur le registre.
4. Un chiffre de RAM ou de CPU non mesuré reste une hypothèse.
5. Une source non vérifiée ne devient jamais une preuve principale.

---

## 11. Le mot de la fin

Le labo ne sert pas à impressionner avec vingt conteneurs. Il sert à répondre à une question simple : **qu'est-ce qui casse, à quel chiffre, et quelle est la plus petite brique qui repousse la limite ?**

Une session réussie ne se mesure pas au nombre d'outils lancés. Elle se mesure à la qualité d'une phrase : « avant, p95 valait X à Y requêtes par seconde ; j'ai ajouté Z ; après, p95 vaut X' à Y' requêtes par seconde, avec telles limites et tel coût ». Le reste est de la décoration.

La sécurité de la machine de labo partagée n'est pas une contrainte administrative. C'est la première qualité d'un ingénieur senior : savoir mesurer sans casser ce qui fait vivre l'entreprise.
