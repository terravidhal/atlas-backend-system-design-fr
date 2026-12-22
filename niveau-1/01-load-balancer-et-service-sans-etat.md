# Étape 1 — Load balancer et service sans état

> **Statut** : en cours. Ce document publie le **premier résultat mesuré** de
> l'étape 1, le **health check trop strict** (E1), et la **tentative de health
> check trop laxiste** (E2), mesurée mais **non prouvée** et à refaire. Les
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
pool saturé, ni le retour arrière. L'essai de sonde trop laxiste (E2), décrit
plus bas, n'a pas encore prouvé ce mécanisme. Ces briques sont en cours et ne
sont pas présentées ici comme prouvées.

## Décision

Le check de santé doit mesurer la **capacité de servir**, pas la vitesse. Le
profil normal reste celui de référence ; le profil strict n'est pas retenu en
exploitation. La suite de l'étape 1 consiste à mesurer les autres pannes et à
écrire le runbook et le retour arrière, puis à publier le chapitre complet
quand la Definition of Done sera remplie.

## Deuxième campagne — health check trop laxiste (E2)

> **Statut de cette campagne** : **mesurée mais non prouvée**, à refaire. Le run
> est valide, mais une autre mécanique a retiré l'instance tuée avant que la
> sonde laxiste puisse le faire. On publie le résultat tel quel, sans le
> présenter comme une preuve de plus. La correction est préparée et une nouvelle
> mesure reste à faire.

### L'hypothèse et l'injection

Si la sonde est trop laxiste, une instance morte doit rester dans le pool et
continuer à recevoir du trafic. Pour l'essai E2 :

- `api-1` garde le check normal (500 ms, `fall 2`) et sert de témoin ;
- `api-2` utilise un profil **laxiste** : check toutes les **30 s**, retirée
  seulement après **10 échecs consécutifs** (`fall 10`), soit **300 s**, plus
  long que le run de 100 s ;
- `api-2` reçoit un **`SIGKILL`** en plein plateau ;
- attendu : `api-2` reste `UP` dans HAProxy, reçoit du trafic et les clients
  voient des erreurs (`502`/`503`/`504`) pendant le reste du plateau.

### Protocole

| Élément | Valeur |
|---|---|
| Date | 22 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Node / base / proxy | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Instances | 2 API identiques, 20 connexions de pool chacune |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de 3ᵉ instance, pas de retry |

La fenêtre CPU a été vérifiée **avant et pendant** le run (cœurs inactifs :
7,06 sur 8 avant, minimum 0,72 sur 8 pendant ; `iowait` max 4,42 % ; `steal`
0 % ; aucun abandon). La charge 1 minute de l'hôte est montée vers **10,9** en
fin de run : elle compte le run lui-même et d'autres travaux sur la machine
partagée. La règle écrite portait sur le CPU ; pour la prochaine mesure, une
porte `load1 < 4` **avant le départ** est ajoutée.

### Résultats

**L'injection a bien eu lieu.** `api-2` est tuée par `SIGKILL` à **01:34:09
UTC**, avec **33 requêtes en vol**. Mais à la fin, `api-2` n'est pas `UP` :
elle est **`MAINT (resolution)`**, avec **0 échec de health check** compté.

**Ce qui l'a retirée : le résolveur DNS de Docker, pas la sonde.** HAProxy suit
le nom du conteneur via `resolvers docker`. Quand le conteneur est tué, Docker
ne résout plus son nom ; après un délai de **10 s** sur l'erreur DNS
(`hold other 10s`), HAProxy met l'instance en **`MAINT (resolution)`** avec le
message `unspecified DNS error`. C'est arrivé environ **12 s** après le
`SIGKILL` (dernière `503` visible à **01:34:21.430**). La sonde laxiste, qui
n'aurait retiré `api-2` qu'après **300 s**, n'a jamais eu le temps d'agir.

**Ce qui s'est passé pendant ces ~12 s** :

| Indicateur | Valeur observée |
|---|---|
| Requêtes k6 | **45 243** |
| Échecs k6 | **428 (0,946 %)** |
| Checks k6 en échec | **702** |
| Erreurs `5xx` visibles | **805 `503` + 1 `502`**, toutes sur `api-2` (première à 01:34:09.761, dernière `503` à 01:34:21.430) |
| Compteur `5xx` HAProxy | **835** (`econ` 830, `srv_abrt` 30) |
| Sessions `api-1` / `api-2` | **31 896** / **14 640** |
| `http_req_duration` p95 / p99 | **409,68 ms** / **10 013,23 ms** (max 20 133,66 ms) |
| CPU max `api-1` / `api-2` / base / HAProxy | 1,588 / 1,458 / 1,343 / 0,438 cœur |
| Attente max du pool (`api-1` / `api-2`) | 217 / 70 clients |

Les **428 échecs** dépassent le plancher de référence de l'arrêt brutal déjà
mesuré (100 échecs, 0,284 %) et des `5xx` sont bien observés après le `SIGKILL`. Mais la règle de
preuve E2 exigeait que l'instance morte reste **`UP`** dans le pool ; ce n'est
pas le cas ici.

### Ce que la mesure prouve, et ce qu'elle ne prouve pas

- Elle montre qu'une instance tuée qui reste dans le pool produit bien des
  erreurs : **805 `503`**, **1 `502`**, **428 échecs** en ~12 s.
- Elle **ne prouve pas** que la sonde laxiste seule garde une instance morte
  dans le pool : le résolveur DNS de Docker a retiré `api-2` avant les 300 s.
  **E2 n'est donc pas prouvé** et sera re-mesuré.
- Elle rappelle une leçon de méthode : plusieurs mécanismes peuvent retirer une
  instance d'un pool ; il faut vérifier **lequel** a agi avant de conclure sur
  la sonde.

### Correction préparée pour re-mesurer E2

Dans le profil laxiste uniquement, les délais d'erreur DNS passent à **300 s**
(`hold other`, `hold nx`, `hold refused`, `hold timeout`, `hold obsolete` à
300 s ; `hold valid 10s` inchangé). La sonde laxiste reste `inter 30s`,
`fall 10`, `rise 1`, `timeout check 2s`. Le profil normal, `api-1`, le pool 20,
Argon2id `19 456 / 2 / 1`, les deux instances, l'absence de cache et l'absence
de retry ne changent pas. Une nouvelle mesure dira si `api-2` reste alors `UP`
jusqu'à la fin du run. En attendant, la correction est validée par les tests
du dépôt, pas par un chiffre de charge.

## Où lire la suite

- Le résumé de cette campagne : [mesures.md](mesures.md).
- Le programme et la méthode : [programme/PROGRAMME.md](../programme/PROGRAMME.md).
- Le code et les preuves dans le dépôt : [atlas-core/README.md](../atlas-core/README.md).

---

**Étape précédente :** [00 — Une seule machine](00-etape-0-une-seule-machine.md) · **Étape suivante :** [programme — Étape 1, load balancer et service sans état](../programme/PROGRAMME.md)
