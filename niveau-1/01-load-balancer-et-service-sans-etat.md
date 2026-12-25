# Étape 1 — Load balancer et service sans état

> **Statut** : en cours. Ce document publie quatre **campagnes mesurées** de
> l'étape 1 : le **health check trop strict** (E1), le **health check trop
> laxiste** (E2, prouvé le 23 décembre 2026) et le **proxy saturé** (E3, non
> prouvé au premier essai du 24 décembre, **prouvé le 25 décembre 2026**). Les
> autres pannes, le runbook et le retour arrière seront ajoutés quand ils seront
> mesurés.
>
> **Tu es ici : étape 1 du niveau 1** (niveau en préparation). L'ordre officiel
> de lecture reste [PARCOURS.md](../PARCOURS.md).
>
> **Difficulté : lourde** — mesures de charge et conteneurs sur une machine
> dédiée.

> **Avant de commencer — partie lourde.** Pour rejouer cette mesure, il faut
> une machine avec plusieurs processeurs et de la mémoire libre, Docker et k6.
> Sur une machine faible, lis la page sans rejouer la charge ; les prérequis
> sont détaillés dans [docs/AVANT-DE-COMMENCER.md](../docs/AVANT-DE-COMMENCER.md).
> Le code du fil rouge vit dans [atlas-core/](../atlas-core/README.md) ; ce
> chapitre décrit ce que la mesure a prouvé, sans recopier le code.

## Pourquoi cette brique

Une API sans état peut être dupliquée derrière un load balancer : les sessions
ne vivent pas dans le processus, les données sont dans PostgreSQL. Mais un
load balancer ne se contente pas de répartir : il **sonde** chaque instance
avec `/health/ready` pour décider si elle peut recevoir du trafic.

La question de cette campagne est simple : **que se passe-t-il si la sonde est
trop stricte ?** Une sonde de santé doit répondre « cette instance peut-elle
servir ? », pas « est-elle rapide ? ». Si elle confond les deux, elle retire
du pool une instance parfaitement capable de servir, et toute la charge tombe
sur l'autre.

## L'hypothèse écrite avant le run

- Deux instances identiques (`api-1` et `api-2`), même image, même base.
- `api-2` reçoit une **lenteur bornée** sur sa readiness : 350 ms avant de
  vérifier la base, puis elle répond `200`. Une sonde directe la voit donc
  prête, et Docker la voit **Healthy**.
- Le profil HAProxy **strict** vérifie `api-2` toutes les **100 ms** avec
  `fall 1` : une seule réponse plus lente que ≈ 100 ms suffit à la retirer.
  `api-1` garde le check normal (**500 ms**, `fall 2`) et sert de témoin.
- Attendu : `api-2` sort du pool alors qu'elle peut servir ; la capacité
  perdue se voit dans le débit, le p95 et la répartition des sessions.

## Protocole

| Élément | Valeur |
|---|---|
| Date | 19 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Node | 24.22.1 |
| Base | PostgreSQL 18.7 |
| Proxy | HAProxy 3.0, un processeur au maximum |
| Instances | 2 API identiques, 2 processeurs et 2 Gio au maximum chacune |
| Charge | k6, 500 utilisateurs virtuels, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Pool PostgreSQL | 20 connexions par instance |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

La fenêtre de mesure a été vérifiée **avant et pendant** le run avec un
critère CPU réel : cœurs réellement inactifs, `iowait` et CPU volé (`steal`).
Un garde-fou attend une fenêtre calme avant de lancer la pile, journalise
pendant le run et abandonne proprement si l'hôte perd sa marge. Une grâce de
démarrage de 120 s couvre le démarrage de la pile elle-même. Ici, aucun
abandon n'a eu lieu : le run est **valide**.

## Résultats

### L'instance retirée pouvait servir

| Preuve | Valeur observée |
|---|---|
| Readiness directe d'`api-2` | **200 en 416 ms** (limite Docker : 4 000 ms) |
| Healthcheck Docker d'`api-2` | **Healthy** |
| Image | même image que `api-1` |
| Readiness directe d'`api-1` (témoin) | 200 en 77 ms |

### Le check strict l'a pourtant retirée

| Indicateur | Valeur observée |
|---|---|
| État final d'`api-2` dans HAProxy | **DOWN**, dernier check en **timeout L7** après 102 ms |
| Sessions servies par `api-2` | **0** |
| Sessions servies par `api-1` | **52 886** (100 %) |
| Requêtes totales | **52 886** |
| Échecs k6 | **30 (0,057 %)**, tous des `429` au login (porte de débit du login, sans lien avec le proxy) |
| `5xx`, `502`, `503`, `504` | **0** |

### Le coût de la capacité perdue

| Indicateur | Deux instances (référence) | Run E1 (une seule instance utile) |
|---|---:|---:|
| Débit du plateau sur 60 s | ≈ 848 req/s | ≈ 645 req/s |
| p50 `http_req_duration` | 9,61 ms | 160,57 ms |
| **p95 `http_req_duration`** | **75,58 ms** | **386,57 ms** |
| p99 `http_req_duration` | 149,64 ms | 578,18 ms |
| CPU max d'`api-1` (sur 2 cœurs) | 1,228 | **1,806 (90,3 %)** |
| CPU max de la base (sur 2 cœurs) | 1,565 | 1,401 (70,1 %) |
| CPU max de HAProxy (sur 1 cœur) | 0,447 | 0,438 (43,8 %) |
| Clients en attente sur le pool d'`api-1` | max 19 | **max 291** |

Le programme k6 sort en **code 99** : il signale que son seuil `p95 < 200 ms`
est franchi. Ce n'est pas une commande en échec ; avec une seule instance utile
pour absorber toute la charge, ce seuil est attendu. Le taux d'échec reste très
bas (0,057 %) et aucun `5xx` n'est observé. La base et le proxy ne sont pas
saturés : le goulot est **le CPU de l'instance qui a dû porter seule tout le
trafic**.

## Ce que la mesure prouve

- une instance **capable de servir** peut être **retirée du pool** par une
  sonde de santé trop stricte ;
- la perte est chiffrée : la répartition tombe à **100 % / 0 %**, le débit de
  plateau baisse d'environ **24 %**, le p95 est multiplié par **5,1**, et la
  file du pool de l'instance restante monte à **291** clients ;
- le check normal (500 ms, `fall 2`) n'a pas retiré `api-1`.

**Ce que la mesure ne prouve pas** : le profil normal n'est pas déclaré
« optimal » pour autant, et cette campagne ne teste ni le proxy saturé, ni le
pool saturé, ni le retour arrière. Le health check trop laxiste (E2), décrit
plus bas, est prouvé par une campagne séparée ; les autres briques de l'étape 1
restent en cours et ne sont pas présentées ici comme prouvées.

## Décision

Le check de santé doit mesurer la **capacité de servir**, pas la vitesse. Le
profil normal reste celui de référence ; le profil strict n'est pas retenu en
exploitation. La suite de l'étape 1 consiste à mesurer les autres pannes et à
écrire le runbook et le retour arrière, puis à publier le chapitre complet
quand la Definition of Done sera remplie.

## Deuxième campagne — health check trop laxiste (E2, prouvé le 23 décembre 2026)

> **Statut de cette campagne** : **prouvée** par le run du **23 décembre
> 2026**. L'instance tuée en plein plateau reste `UP 9/10` dans le pool
> jusqu'à la fin du run et reçoit du trafic : **840 échecs (2,096 %)** sur
> **40 082 requêtes**, **1 868 `5xx` visibles**. Un premier essai le
> **22 décembre** avait été interrompu par le résolveur DNS de Docker avant que
> la sonde laxiste puisse agir ; il est rappelé plus bas comme leçon de méthode.

### L'hypothèse et l'injection

Si la sonde est trop laxiste, une instance morte doit rester dans le pool et
continuer à recevoir du trafic. Pour la campagne E2 :

- `api-1` garde le check normal (500 ms, `fall 2`) et sert de témoin ;
- `api-2` utilise un profil **laxiste** : check toutes les **30 s**, retirée
  seulement après **10 échecs consécutifs** (`fall 10`), soit **300 s**, plus
  long que le run de 100 s ; dans ce profil laxiste seulement, les délais
  d'erreur DNS sont portés à **300 s** pour que le résolveur DNS de Docker ne
  retire pas le nom de l'instance tuée pendant le run ;
- `api-2` reçoit un **`SIGKILL`** en plein plateau ;
- attendu : `api-2` reste `UP` dans HAProxy, reçoit du trafic et les clients
  voient des erreurs (`502`/`503`/`504`) pendant le reste du plateau.

### Protocole

| Élément | Valeur |
|---|---|
| Date | 23 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Node / base / proxy | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Instances | 2 API identiques, 20 connexions de pool chacune |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

La fenêtre CPU a été vérifiée **avant et pendant** le run. Avant le départ :
`load1 = 1,93 < 4` et **7,57 / 8** cœurs inactifs, `iowait` 0,01 %, `steal`
0 %. Pendant le run : minimum **1,00 / 8** cœurs inactifs après la grâce de
démarrage, `iowait` max **0,45 %**, `steal` 0 %, **0 abandon** (101 relevés
uniques). Le run sort en **code 99** (seuils k6), pas en 97, et la sonde
`== restants:` est vide : le run est **valide**.

### Résultats

**L'injection a bien eu lieu.** `api-2` est tuée par `SIGKILL` à **01:33:07
UTC**, 80 s après le départ de k6, avec **1 requête en vol**. À la fin du run,
`api-2` est toujours **`UP 9/10`** dans le pool : `check_health = 9`,
`check_fall = 10`, `chkfail = 1`, `check_status = L4TOUT`,
`check_duration = 5000`. La sonde laxiste n'a compté qu'**un** échec sur les
10 nécessaires à un retrait ; l'instance morte est restée dans le pool
**≈ 45 s**, jusqu'au relevé final à **01:33:52.438**.

**Ce que la charge a vu** :

| Indicateur | Valeur observée |
|---|---|
| Requêtes k6 | **40 082** |
| Échecs k6 | **840 (2,096 %)** |
| Checks k6 en échec | **1 414** |
| Erreurs `5xx` visibles | **1 867 `503` + 1 `502`**, soit **1 868** lignes, toutes sur `api-2` (première à 01:33:07.395, dernière `503` à 01:33:44.281, ≈ 37 s) |
| Compteur `5xx` HAProxy | **1 870** (`econ = 1 869`, `wretr = 1 900`, `eresp = 21`, `srv_abrt = 19` côté `api-2`) |
| Sessions `api-1` / `api-2` | **20 608** / **22 507** |
| `http_req_duration` p95 / p99 | **79,48 ms** / **20 005,35 ms** (max 20 035,59 ms) |
| `read_duration` / `write_duration` / `login_duration` p99 | **20 006,61 ms** / **10 003,93 ms** / **10 004,04 ms** |
| CPU max `api-1` / `api-2` / base / HAProxy | 1,161 / 1,203 / 1,203 / 0,303 cœur |
| Attente max du pool (`api-1` / `api-2`) | 11 / 0 clients |

Le témoin `api-1` reste `UP`, avec **0 `5xx`** et **0 échec de sonde**. Le
programme k6 sort en **code 99** : il signale des seuils franchis (p99 et taux
d'échec), pas une commande en échec. On publie les deux vues sans les confondre
: **840 échecs k6 (2,096 %)** et **1 868 lignes `5xx` visibles** (1 870 au
compteur HAProxy).

### Le premier essai du 22 décembre : la leçon DNS

Le 22 décembre, la même injection avait été lancée sans modifier les délais
d'erreur DNS du profil laxiste. `api-2` avait été tuée à 01:34:09 UTC avec 33
requêtes en vol, mais HAProxy l'avait retirée **~12 s** plus tard en
**`MAINT (resolution)`**, avec le message `unspecified DNS error` et **0 échec
de health check** compté : c'est le **résolveur DNS de Docker** (`hold other
10s`) qui avait agi, pas la sonde laxiste. Pendant ces ~12 s, l'instance morte
avait tout de même produit **428 échecs (0,946 %)** et **805 `503` + 1 `502`**,
mais elle ne restait pas `UP` : **E2 n'était pas prouvé**.

Le goulot nommé était donc le **retrait par DNS**. Plus petite correction :
dans le profil laxiste uniquement, porter les délais d'erreur DNS à **300 s**
(`hold other`, `hold nx`, `hold refused`, `hold timeout`, `hold obsolete` à
300 s ; `hold valid 10s` inchangé). Le profil normal, `api-1`, le pool 20,
Argon2id `19 456 / 2 / 1`, les deux instances, l'absence de cache et l'absence
de retry n'ont pas changé. Le run du **23 décembre** ci-dessus valide cette
correction : `api-2` reste `UP 9/10` jusqu'à la fin et les erreurs sont bien
observées.

### Ce que la mesure prouve, et ce qu'elle ne prouve pas

- Elle **prouve** qu'un health check trop laxiste garde une instance morte dans
  le pool : `api-2` tuée reste **`UP 9/10`** jusqu'à la fin du run (≈ 45 s),
  sert **22 507 sessions** et la charge subit **840 échecs (2,096 %)** et
  **1 868 `5xx` visibles**, contre **100 échecs (0,284 %)** pour le check
  normal de référence (`c2`).
- Elle **ne prouve pas** que le profil laxiste soit un bon réglage
  d'exploitation : il est volontairement mauvais pour montrer le coût d'une
  sonde qui retire trop tard. Le profil normal reste la référence.
- Elle **ne prouve pas** les autres pannes de l'étape 1 (proxy saturé, pool
  saturé), la session locale oubliée, le runbook ni le retour arrière testé.

## Troisième campagne — proxy saturé, premier essai (E3, 24 décembre 2026, non prouvé)

> **Statut de cette campagne** : **mesurée mais non prouvée** par le run du
> **24 décembre 2026**. Le run est valide et le quota de 0,20 cœur sature bien
> HAProxy : **17 échantillons sur 28** à 0,18 cœur ou plus, max **0,277**, p95
> **436,92 ms** et **0 échec** sur **55 084 requêtes**. Mais le débit du plateau
> reste **≈ 725 req/s**, soit **−14,4 %** contre **847 req/s**, au-dessus du
> seuil pré-écrit **< 678 req/s** (−20 %). Le pool a aussi attendu (p95
> **21 / 19** clients, max **77 / 86**).

### L'hypothèse et l'injection

Si HAProxy est le goulot, limiter son CPU doit faire monter la latence, faire
baisser le débit d'au moins 20 % et laisser les deux API et la base sous 90 %
de leur cgroup.

Pour la campagne E3 :

- les deux instances, le profil de santé **normal**, le pool de 20, Argon2id
  `19 456 / 2 / 1`, 500 VU, le temps de réflexion 450–650 ms et le plateau de
  60 s ne changent pas ;
- seul le quota CPU de HAProxy passe de 1 cœur à **0,20 cœur**
  (`HAPROXY_CPUS=0.20`) ; aucun cache, aucune 3e instance, aucun retry ;
- le seuil de débit est écrit avant le run : **< 678 req/s** au plateau, soit
  au moins 20 % sous les **847 req/s** de référence `b-calm` (2 instances sans
  quota).

### Protocole

| Élément | Valeur |
|---|---|
| Date | 24 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Node / base / proxy | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Instances | 2 API identiques, 20 connexions de pool chacune |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Quota HAProxy | 0,20 cœur (1 cœur par défaut) |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3e instance, pas de retry |

La fenêtre CPU a été vérifiée **avant et pendant** le run. Avant le départ :
`load1 = 2,94 < 4` et **7,01 / 8** cœurs inactifs, `iowait` 0,01 %, `steal`
0 %. Pendant le run : minimum **1,25 / 8** cœurs inactifs après la grâce de
démarrage, `iowait` max **9,69 %** pendant la grâce puis **5,61 %** après,
`steal` 0 %, **0 abandon** (130 relevés uniques). Le run sort en **code 99**
(seuil k6 p95), pas en 97, et la sonde `== restants:` est vide : le run est
**valide**.

### Résultats

| Indicateur | Valeur observée |
|---|---|
| Requêtes k6 | **55 084** |
| Échecs k6 | **0** |
| `4xx` / `5xx` HAProxy | **0 / 0** |
| Répartition HAProxy | **50 / 50** (27 542 sessions par instance) |
| `http_req_duration` p95 / p99 | **436,92 ms** / **825,33 ms** |
| `http_req_duration` médiane / moyenne | **97,18 ms** / **143,72 ms** |
| `read` / `write` / `login` p99 | **838,77 ms** / **802,10 ms** / **832,44 ms** |
| CPU HAProxy ≥ 0,18 / 0,20 | **17 / 28** échantillons (max **0,277**, moyenne **0,155**) |
| CPU max `api-1` / `api-2` / base (sur 2 cœurs) | **1,380** / **1,292** / **1,449** |
| Attente du pool p95 (`api-1` / `api-2`) | **21 / 19** clients (max **77 / 86**) |
| Débit du plateau (journaux API) | **≈ 725 req/s** (724,0 sur 33 s pleines) |
| Débit du plateau (journal HAProxy incomplet) | 598,6 req/s sur les lignes présentes (**13,2 %** manquantes) |

**Le détail qui compte pour le débit.** Le journal d'accès HAProxy ne contient
que **47 810** lignes de requête pour **55 084** requêtes : **13,2 %** des
lignes manquent. Le lire seul donnerait **598,6 req/s**, sous le seuil, mais ce
n'est qu'un minimum biaisé. Les journaux API, complets sur la fin du plateau,
donnent **24 769 requêtes métier** en **34,159 s**, soit **725,1 req/s** (et
**724,0 req/s** sur 33 secondes pleines). C'est ce chiffre qui est comparé au
seuil pré-écrit.

**Le pool n'est pas innocent.** Contrairement à `b-calm` (attente p95 0, max
19 / 18), le pool a attendu pendant E3 : p95 **21 / 19** clients, max **77 /
86**, ouvert à 20 connexions sur 82 / 132 relevés et entièrement occupé sur
**17 / 132** par instance. Les CPU des API et de la base restent pourtant sous
leur cgroup (max 1,380 / 1,292 / 1,449 sur 2), et côté serveur la durée médiane
est **32,47 ms** (p95 **138,51 ms**) alors que le client k6 voit p95
**436,92 ms** : l'essentiel de la latence ajoutée est avant l'API, dans la
traversée du proxy limité. Le run ne sépare pas la part exacte du proxy et
celle du pool ; on retient que le proxy est le facteur dominant mais que le
pool a pu compter.

### Ce que la mesure prouve, et ce qu'elle ne prouve pas

- Elle **prouve** que le quota de 0,20 cœur est bien appliqué et que HAProxy
  sature : le CPU du proxy reste collé au plafond (17 / 28 échantillons ≥ 0,18,
  max 0,277), la latence client monte (p95 **436,92 ms** contre **75,58 ms**),
  sans aucune erreur et sans saturer les API ni la base.
- Elle **ne prouve pas** que le proxy est le seul goulot : le pool a attendu, et
  le run ne mesure pas la causalité exacte.
- Elle **ne prouve pas E3** : le débit du plateau (**≈ 725 req/s**) n'a pas
  baissé d'au moins 20 % sous **847 req/s** ; le seuil pré-écrit **< 678 req/s**
  n'est pas atteint.

### Décision

**E3 n'est pas prouvé par ce premier essai.** Le manque est nommé : le quota de **0,20 cœur** est
encore trop haut pour faire chuter le débit sous **678 req/s**. La plus petite
brique suivante est le même run avec **`HAPROXY_CPUS=0.10`** (moitié du quota)
et des journaux élargis à **50 Mo** pour mesurer le plateau sans troncature.
Les règles de ce second essai sont écrites **avant** le run ; le profil normal,
les deux instances, le pool 20, Argon2id et l'absence de cache et de retry ne
changent pas. Le détail chiffré est résumé dans [mesures.md](mesures.md).

## Quatrième campagne — proxy saturé, second essai (E3, prouvé le 25 décembre 2026)

> **En bref, pour débuter.** Le proxy est la porte d'entrée : toutes les requêtes
> passent par lui. Si la porte est trop étroite, les guichets derrière attendent
> du travail pendant que la file s'allonge dehors. Ici, on rétrécit exprès la
> porte et on vérifie que c'est bien elle qui bloque.

### Ce qui change par rapport au premier essai

Un seul réglage de panne : le quota CPU de HAProxy passe de 0,20 à **0,10 cœur**
(`HAPROXY_CPUS=0.10`). La taille maximale des journaux est aussi augmentée, pour
mieux lire le plateau. Machine, versions, charge, instances, pool et sécurité
sont ceux du premier essai. Les seuils ont été écrits la veille du run et n'ont
pas bougé.

Le run est **valide** : machine calme avant le départ (`load1` 3,48 et 7,27 / 8
cœurs inactifs), au moins 1,29 / 8 cœurs inactifs après la grâce de démarrage,
aucun abandon, aucun conteneur restant. Pendant la grâce, avant la charge, la
machine est descendue à 0,20 / 8 cœurs inactifs : c'est noté, et permis par la
règle. Le run sort en code 99, car le seuil k6 du p95 est franchi.

### Résultats face aux seuils

| Condition écrite avant le run | Mesure | Verdict |
|---|---|---|
| CPU du proxy ≥ 0,09 sur au moins 10 échantillons | **20 sur 31**, max **0,109** | remplie |
| p95 > 200 ms | **1 077,77 ms** (p99 1 648,49 ms) | remplie |
| Débit du plateau < 678 req/s | **494,8 req/s** (−41,6 %) | remplie |
| CPU des API et de la base < 1,8 / 2 | **1,017** / **1,161** / **1,165** | remplie |

Sur **40 765 requêtes** : **0 échec**, 0 `4xx`, 0 `5xx`, répartition 50 / 50.

| Quota du proxy | Débit du plateau | p95 | Échecs |
|---|---:|---:|---:|
| 1 cœur (`b-calm`) | 847 req/s | 75,58 ms | 0 |
| 0,20 cœur | ≈ 725 req/s | 436,92 ms | 0 |
| 0,10 cœur | **≈ 495 req/s** | **1 077,77 ms** | 0 |

**Comment le débit est compté.** Le journal du proxy est encore incomplet
(83,2 % des lignes) : on ne l'utilise pas. Les journaux des API contiennent
100 % des requêtes et couvrent les 60 secondes du plateau : ils servent de
source, comme prévu par la règle. Les lignes perdues sont dispersées pendant la
charge : le proxy privé de CPU semble perdre une partie de ses propres traces.
La cause exacte n'est pas prouvée.

**Et le pool ?** Il a encore attendu par à-coups (p95 **8 / 5** clients, max
**37 / 25**), mais moins qu'au premier essai (p95 21 / 19), alors que la latence
a plus que doublé. Il n'explique donc pas la hausse. Sa part exacte n'est pas
mesurée.

### La leçon

1. **Un proxy a un plafond, comme une API ou une base.** Ajouter des instances
   derrière un proxy saturé ne sert à rien.
2. **Zéro erreur ne veut pas dire que tout va bien.** Tout répond avec succès,
   mais une requête sur vingt prend plus d'une seconde. Surveille la latence et
   le CPU du proxy, pas seulement les erreurs.
3. **Mesure des deux côtés.** Sur le plateau, l'API répond en 34 ms en moyenne
   (p95 68 ms). Le client, lui, voit un p95 de 1 078 ms sur le run. L'attente est
   donc hors de l'API.
4. **La panne peut abîmer sa propre preuve.** Vérifie qu'un journal est complet
   avant d'y compter quoi que ce soit.

### Ce que la mesure ne prouve pas

Un seul run par quota, sur une machine partagée et à des jours différents : ce
n'est ni une loi entre CPU et débit, ni la capacité d'une production. Le run ne
dit pas non plus que le proxy est le seul facteur de latence.

### Décision

**E3 est prouvé.** En service normal, le proxy garde 1 cœur : à cette charge, il
n'en a utilisé que 0,447 au maximum. La panne suivante est le **pool saturé**
(E4) : 2 connexions par instance au lieu de 20. Ses règles sont déjà écrites ;
elle n'est pas encore mesurée.

## Où lire la suite

- Le résumé des campagnes : [mesures.md](mesures.md).
- Le programme et la méthode : [programme/PROGRAMME.md](../programme/PROGRAMME.md).
- Le code et les preuves dans le dépôt : [atlas-core/README.md](../atlas-core/README.md).

---

**Étape précédente :** [00 — Une seule machine](00-etape-0-une-seule-machine.md) · **Étape suivante :** [programme — Étape 1, load balancer et service sans état](../programme/PROGRAMME.md)
