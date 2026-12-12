# Observabilité de base

> **Pour toi.** Trois signaux suffisent pour la première baseline : des
> **logs** pour savoir ce qui s'est passé, des **métriques** pour chiffrer le
> débit, la latence et les ressources, et des **traces** pour relier une requête
> à ses lignes de log. Tout est local, sans collecteur ni service externe : le but est de
> mesurer, pas de monter une plateforme d'observabilité avant d'en avoir besoin.

---

## 1. Logs

Format : **une ligne JSON par événement, sur stdout**.

Log d'accès (une ligne par requête) :

| Champ | Exemple | Rôle |
|---|---|---|
| `timestamp` | `2026-12-08T08:44:06.923Z` | date UTC |
| `level` | `info` / `error` | gravité (5xx = error) |
| `type` | `access` | nature de la ligne |
| `requestId` | `a878df8e-...` | corrélation ; aussi renvoyé dans `X-Request-Id` |
| `traceId` | `4bf92f35...` | identifiant de trace (128 bits) |
| `spanId` | `00f067aa...` | identifiant du span de cette requête |
| `method` | `POST` | méthode HTTP |
| `path` | `/tasks` | chemin sans query string |
| `status` | `201` | statut final |
| `durationMs` | `12.56` | durée mesurée |

Jamais journalisés : corps de requête, en-têtes d'autorisation, cookies,
mots de passe, jetons.

Les erreurs `500` écrivent en plus une ligne `type: "exception"` avec la pile
côté serveur, le `requestId` et les identifiants de trace. Le client ne reçoit
jamais ce détail.

## 2. Sondes

| Route | Vérifie | Usage |
|---|---|---|
| `GET /health` | le processus écoute | liveness |
| `GET /health/ready` | `SELECT 1` sur PostgreSQL | readiness |

`/health/ready` renvoie `503` (RFC 9457) si la base ne répond pas, sans exposer
d'adresse ni message du pilote.

## 3. Métriques Prometheus — `GET /metrics`

`GET /metrics` renvoie le **format texte d'exposition Prometheus**
(`text/plain; version=0.0.4`). Aucun collecteur n'est nécessaire : un serveur
Prometheus peut scraper la route directement.

| Métrique | Type | Labels | Ce qu'elle répond |
|---|---|---|---|
| `http_requests_total` | counter | `method`, `route`, `status` | débit et taux d'erreur par route |
| `http_request_duration_seconds` | histogram | `method`, `route` | p50/p95/p99 par route |
| `http_requests_in_flight` | gauge | — | saturation instantanée |
| `login_rate_limited_total` | counter | `axis` (`account` \| `address`) | refus du limiteur de débit lent (N1-4), par axe |
| `login_busy_total` | counter | — | refus de la porte de concurrence (N1-3) |
| `process_cpu_seconds_total` | counter | — | CPU consommé par le processus |
| `process_resident_memory_bytes` | gauge | — | mémoire résidente (RSS) |
| `nodejs_heap_size_used_bytes` | gauge | — | tas JavaScript utilisé |
| `nodejs_heap_size_total_bytes` | gauge | — | tas JavaScript total |
| `nodejs_external_memory_bytes` | gauge | — | mémoire des objets C++ |
| `process_start_time_seconds` | gauge | — | date de démarrage du processus |

Trois choix volontaires :

- **le label `route` est le gabarit Express** (`/tasks/:id`), jamais l'URL
  brute. Un client qui essaie des chemins aléatoires ne fait pas exploser le
  nombre de séries ; les tests e2e le vérifient ;
- **les refus de login n'ont pas de label à forte cardinalité** :
  `login_rate_limited_total` ne porte que `axis`, et `login_busy_total` n'a
  aucun label. Jamais l'e-mail, jamais l'adresse source. Trois séries fixes,
  même sous attaque ; les tests le vérifient ;
- **aucune bibliothèque cliente Prometheus**. Le format est petit et stable ;
  ajouter une dépendance avant d'en avoir mesuré le besoin serait une dette.

Une règle d'alerte prête à charger vit dans
`prometheus/alerts/login-refusals.rules.yml`. Ses seuils sont justifiés par la
re-mesure du 10 décembre 2026.

Les buckets de latence (secondes) sont : `0.005, 0.01, 0.025, 0.05, 0.1, 0.25,
0.5, 1, 2.5, 5, 10`. Ils couvrent une route en mémoire (< 5 ms) jusqu'à une
requête SQL saturée (> 5 s).

## 4. Traces simples — `traceparent`

Chaque requête crée un **span HTTP** et écrit une ligne JSON `type: "span"` :

```json
{"timestamp":"2026-12-08T09:32:11.309Z","level":"info","type":"span",
 "name":"GET /tasks","traceId":"0ce8b31693749f92c978f3e557f05b4c",
 "spanId":"c1ffe5e7e4f49894","parentSpanId":null,"durationMs":7.74,"status":200}
```

Le middleware :

1. lit l'en-tête W3C `traceparent` ; s'il est valide, il **rejoint** la trace
   (même `traceId`, `parentSpanId` = span appelant) ; sinon il démarre une
   nouvelle trace ;
2. renvoie un `traceparent` au client avec le nouveau `spanId` ;
3. écrit une ligne `span` et alimente les métriques HTTP.

Ce n'est pas encore OpenTelemetry : pas de collecteur, pas d'exportateur, pas
de collecteur global. C'est le plus petit objet qui répond aux deux questions de la
baseline : **quelle requête est-ce ?** et **combien de temps a pris son span
HTTP ?** Un SDK OpenTelemetry pourra remplacer ce middleware plus tard sans
toucher aux contrôleurs.

## 5. Comment regarder

```bash
# Métriques brutes
curl -s http://127.0.0.1:3000/metrics

# Un span et son log d'accès, avec le même traceId
curl -s http://127.0.0.1:3000/tasks?page=1\&limit=20 >/dev/null
```

Le lanceur de baseline (`load/baseline-runner.mjs`) lit déjà
`process_cpu_seconds_total` et `process_resident_memory_bytes` avant et après
la charge, puis calcule le CPU et la mémoire de la mesure.

## 6. Ce qui manque encore, volontairement

- export OpenTelemetry et collecteur de traces ;
- tableaux de bord Grafana et routage Alertmanager (les règles d'alerte, elles,
  existent pour les refus de login) ;
- métriques PostgreSQL (connexions, requêtes lentes) et du pool de connexions ;
- métriques métier (tâches créées, par statut).

Ces éléments viendront seulement quand une mesure montrera qu'ils manquent. La
première baseline (`docs/BASELINE-V0.md`) donne déjà une piste : le CPU est
loin d'être saturé, mais la queue de latence (p99) est vingt fois le p50. La
prochaine question est donc le **pool de connexions PostgreSQL** et la
**latence de la requête de liste**, pas d'ajouter un collecteur.
