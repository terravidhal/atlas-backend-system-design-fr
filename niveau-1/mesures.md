# Mesures du niveau 1

> **Statut** : résumé public des campagnes mesurées. Les journaux bruts restent
> hors du dépôt ; chaque chiffre est daté et accompagné de sa machine, de sa
> charge et des versions.
>
> **Tu es ici : niveau 1** (en préparation). L'ordre officiel de lecture reste
> [PARCOURS.md](../PARCOURS.md).
>
> **Difficulté : légère** en lecture ; rejouer une campagne est **lourd**.

## Étape 1 — health check trop strict (E1)

| Élément | Valeur |
|---|---|
| Date | 19 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Versions | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Instances | 2 API identiques, 20 connexions de pool chacune, HAProxy round-robin |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de retry |

**Injection** : `api-2` a une readiness ralentie de 350 ms (elle répond `200`) ;
le profil HAProxy strict la sonde toutes les 100 ms avec `fall 1`, tandis
qu'`api-1` garde le check normal (500 ms, `fall 2`). La fenêtre CPU a été
vérifiée calme avant et pendant le run (cœurs inactifs : 7,66 sur 8 avant,
minimum 1,59 sur 8 pendant ; `iowait` max 6,32 % hors démarrage ; `steal` 0 % ;
aucun abandon).

**Résultats** :

- `api-2` répond **200 en 416 ms** en direct et Docker la voit **Healthy**,
  mais HAProxy la garde **DOWN** (`L7TOUT` après 102 ms) : **0 session** servie.
- `api-1` sert **52 886 requêtes** (100 %) ; **30 échecs (0,057 %)**, tous des
  `429` au login ; **0 `5xx`**, **0 `502`/`503`/`504` ; p95 **386,57 ms**,
  p99 **578,18 ms** ; `k6` sort en code 99 sur le seul seuil p95.
- Débit du plateau : **≈ 645 req/s** contre **≈ 848 req/s** avec les deux
  instances en référence (**−24 %**) ; p95 **386,57 ms** contre **75,58 ms**.
- Ressources : `api-1` plafonne à **1,806 / 2 cœurs (90,3 %)** et sa file de
  pool monte à **291** clients en attente ; base **1,401 / 2 (70,1 %)** ;
  HAProxy **0,438 / 1 (43,8 %)** ; `api-2` presque inactive (0,165 cœur max).

**Décision** : le check strict retire une instance capable de servir ; le check
normal reste la référence. La campagne est valide et ce résultat est publié
dans [01 — Load balancer et service sans état](01-load-balancer-et-service-sans-etat.md).
Les autres pannes de l'étape 1 restent en cours.

## Étape 1 — health check trop laxiste (E2, prouvé)

| Élément | Valeur |
|---|---|
| Date | 23 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Versions | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Instances | 2 API identiques, 20 connexions de pool chacune, HAProxy round-robin |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

**Injection** : `api-1` garde le check normal (500 ms, `fall 2`) et sert de
témoin. `api-2` utilise un profil laxiste (`inter 30s`, `fall 10`, `rise 1`,
`timeout check 2s` : retrait après 10 échecs espacés de 30 s, soit 300 s), avec
les délais d'erreur DNS du profil laxiste portés à 300 s pour que Docker ne
retire pas le nom de l'instance tuée pendant le run. `api-2` reçoit un
`SIGKILL` en plein plateau, à **01:33:07 UTC**, 80 s après le départ de k6
(**1 requête en vol**). La fenêtre CPU a été vérifiée calme **avant et
pendant** : avant, `load1 = 1,93 < 4` et **7,57 / 8** cœurs inactifs ; pendant,
minimum **1,00 / 8** après la grâce de démarrage, `iowait` max **0,45 %**,
`steal` 0 %, **0 abandon** (101 relevés uniques). Le run sort en code **99**
(seuils k6), pas en 97, et la sonde `== restants:` est vide : le run est
**valide**.

**Résultats** :

- l'injection a eu lieu et `api-2` est restée **`UP 9/10`** dans le pool
  jusqu'à la fin du run, soit **≈ 45 s** après le `SIGKILL` (relevé final à
  01:33:52.438) ; `chkfail = 1`, `check_status = L4TOUT`,
  `check_duration = 5000` : la sonde laxiste n'a compté qu'un échec sur les 10
  nécessaires ;
- `api-2` a servi **22 507 sessions** ; `api-1` (témoin) est resté `UP`, avec
  **20 608 sessions** et **0 `5xx`** ;
- **840 échecs k6 sur 40 082 requêtes (2,096 %)**, **1 414 checks** en échec ;
  **1 867 `503` + 1 `502`** visibles, soit **1 868 lignes `5xx`**, toutes sur
  `api-2`, de **01:33:07.395** à **01:33:44.281** (≈ 37 s) ; compteur HAProxy
  **1 870 `5xx`** (`econ = 1 869`, `wretr = 1 900`, `eresp = 21`,
  `srv_abrt = 19` côté `api-2`) ;
- latences k6 : p95 **79,48 ms**, p99 **20 005,35 ms** (max 20 035,59 ms) ;
  `read_duration` p99 **20 006,61 ms**, `write_duration` p99 **10 003,93 ms**,
  `login_duration` p99 **10 004,04 ms** ;
- CPU max : `api-1` **1,161 / 2**, `api-2` **1,203 / 2**, base **1,203 / 2**,
  HAProxy **0,303 / 1** ; attente max du pool **11** / **0** clients.

**Décision** : **E2 est prouvé**. Tuée en plein plateau, `api-2` est restée
**`UP 9/10`** dans le pool, a reçu du trafic et produit **840 échecs
(2,096 %)** et **1 868 `5xx` visibles**, au-dessus du plancher de référence
(`c2` : 100 échecs, 0,284 %). Le `exit 99` est le résultat attendu de k6
(seuils de latence et de taux d'échec franchis), pas un run invalide. Un
premier essai le **22 décembre** avait été retiré en ~12 s par le résolveur DNS
de Docker (`MAINT (resolution)`), pas par la sonde : la correction a consisté à
porter les délais d'erreur DNS à 300 s dans le profil laxiste seulement. Le
profil normal, `api-1`, le pool 20, Argon2id et les deux instances n'ont pas
changé. Les autres pannes de l'étape 1 (proxy saturé, pool saturé), la session
locale oubliée, le runbook et le retour arrière restent en cours. Le détail est
dans [01 — Load balancer et service sans état](01-load-balancer-et-service-sans-etat.md).

## Étape 1 — proxy saturé, premier essai (E3, non prouvé)

| Élément | Valeur |
|---|---|
| Date | 24 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Versions | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Instances | 2 API identiques, 20 connexions de pool chacune, HAProxy round-robin |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

**Ce qui est injecté** : seul le quota CPU de HAProxy change, de 1 cœur par
défaut à **0,20 cœur** pour ce run (`HAPROXY_CPUS=0.20`). Le profil de santé
reste normal, les deux instances, le pool de 20, le temps de réflexion et
Argon2id ne changent pas. La fenêtre CPU a été vérifiée calme **avant et
pendant** : avant, `load1 = 2,94 < 4` et **7,01 / 8** cœurs inactifs ; pendant,
minimum **1,25 / 8** après la grâce de démarrage, `iowait` max **9,69 %**
pendant la grâce puis **5,61 %** après, `steal` 0 %, **0 abandon** (130 relevés
uniques). Le run sort en code **99** (seuil k6 p95), pas en 97, et la sonde
`== restants:` est vide : le run est **valide**.

**Résultats** :

- **55 084 requêtes**, **0 échec** k6, **0 `4xx` / 0 `5xx`** dans HAProxy ;
  répartition **50 / 50** (27 542 sessions par instance) ;
- latences k6 : p95 **436,92 ms**, p99 **825,33 ms**, moyenne **143,72 ms**,
  médiane **97,18 ms** ; `read_duration` p99 **838,77 ms**,
  `write_duration` p99 **802,10 ms**, `login_duration` p99 **832,44 ms** ;
- CPU HAProxy : **17 des 28** échantillons ≥ **0,18 / 0,20** (90 % du quota),
  max **0,277**, moyenne **0,155** ; la limite est bien appliquée ;
- CPU API et base sous leur cgroup de 2 cœurs : `api-1` max **1,380**,
  `api-2` max **1,292**, base max **1,449** ;
- débit du plateau : le journal d'accès HAProxy est **incomplet** (47 810
  lignes de requête pour 55 084 requêtes, soit **13,2 %** de lignes
  manquantes) et sa lecture naïve donnerait **598,6 req/s** ; les journaux API,
  complets sur la fin du plateau, donnent **24 769 requêtes métier en
  34,159 s = 725,1 req/s** (**724,0 req/s** sur 33 secondes pleines) ;
- le pool a aussi attendu : `waitingClients` p95 **21 / 19** clients, max
  **77 / 86**, ouverts à 20 connexions sur 82 / 132 relevés et entièrement
  occupés sur **17 / 132** par instance.

**Décision** : **E3 n'est pas prouvé par ce premier essai**. HAProxy sature et ajoute de la latence
(p95 ×5,8 par rapport aux **75,58 ms** de `b-calm`), mais le débit du plateau
reste **≈ 725 req/s**, soit **−14,4 %** contre les **847 req/s** de référence,
au-dessus du seuil pré-écrit **< 678 req/s** (−20 %). Le pool a pu compter un
peu dans la latence : le run ne permet pas d'affirmer que le proxy est le seul
goulot. Un second essai est préparé avec **0,10 cœur** (règles écrites avant le
run) et des journaux élargis à 50 Mo pour mesurer le plateau sans troncature.
Le détail est dans [01 — Load balancer et service sans état](01-load-balancer-et-service-sans-etat.md).

## Étape 1 — proxy saturé, second essai (E3, prouvé)

| Élément | Valeur |
|---|---|
| Date | 25 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Versions | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Instances | 2 API identiques, 20 connexions de pool chacune, HAProxy round-robin |
| Panne injectée | quota CPU de HAProxy à **0,10 cœur** (`HAPROXY_CPUS=0.10`) |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

**Résultats** :

- **40 765 requêtes**, **0 échec**, 0 `4xx`, 0 `5xx`, répartition 50 / 50 ;
- p95 **1 077,77 ms**, p99 **1 648,49 ms**, moyenne 391,39 ms, médiane 289,94 ms ;
- CPU HAProxy : **20 des 31** échantillons ≥ 0,09 / 0,10, max **0,109** ;
- CPU max `api-1` **1,017**, `api-2` **1,161**, base **1,165**, sur 2 cœurs chacun ;
- débit du plateau : **29 687 requêtes en 60 s = 494,8 req/s**, lu dans les
  journaux API complets (100 %) ; le journal HAProxy, complet à 83,2 % seulement,
  est écarté ;
- attente du pool : p95 **8 / 5** clients, max **37 / 25**.

**Décision** : **E3 est prouvé**. Les quatre conditions écrites avant le run sont
remplies : le débit baisse de **41,6 %** sous la référence de 847 req/s, et le
p95 est multiplié par 14, alors que les API et la base gardent de la marge. Le
détail et la leçon sont dans
[01 — Load balancer et service sans état](01-load-balancer-et-service-sans-etat.md).

## Étape 0

Le détail de l'étape 0 (une seule machine, pool PostgreSQL) est dans
[00 — Une seule machine](00-etape-0-une-seule-machine.md).
