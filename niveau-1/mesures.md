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

## Étape 1 — health check trop laxiste (E2, tentative non prouvée)

| Élément | Valeur |
|---|---|
| Date | 22 décembre 2026 |
| Machine | 8 processeurs, environ 23 Gio, partagée |
| Versions | Node 24.22.1, PostgreSQL 18.7, HAProxy 3.0 |
| Charge | k6, 500 VU, temps de réflexion 450–650 ms, plateau 60 s (100 s au total) |
| Instances | 2 API identiques, 20 connexions de pool chacune, HAProxy round-robin |
| Sécurité | Argon2id `19 456 / 2 / 1` inchangé ; pas de cache, pas de retry |

**Injection** : `api-2` utilise un profil laxiste (check toutes les 30 s,
retrait après 10 échecs, soit 300 s) et reçoit un `SIGKILL` en plein plateau ;
`api-1` garde le check normal (500 ms, `fall 2`). La fenêtre CPU a été vérifiée
calme avant et pendant (cœurs inactifs : 7,06 sur 8 avant, minimum 0,72 sur 8
pendant ; `iowait` max 4,42 % ; `steal` 0 % ; aucun abandon). La charge 1 minute
de l'hôte est montée vers 10,9 en fin de run : elle compte le run et d'autres
travaux sur la machine partagée. Une porte `load1 < 4` avant le départ est
ajoutée pour la prochaine mesure.

**Résultats** :

- le `SIGKILL` a lieu à **01:34:09 UTC** avec **33 requêtes en vol** ;
- `api-2` n'est **pas restée `UP`** : HAProxy la passe en **`MAINT (resolution)`**
  environ **12 s** plus tard, avec le message `unspecified DNS error`, et
  **0 échec de health check** compté. C'est le **résolveur DNS de Docker**
  (`resolvers docker`, `hold other 10s`) qui l'a retirée, pas la sonde ;
- pendant ces ~12 s : **45 243 requêtes**, **428 échecs k6 (0,946 %)**,
  **702 checks** en échec, **805 `503` + 1 `502`** visibles, tous sur `api-2` ;
  compteur HAProxy **835 `5xx`** ; p95 **409,68 ms**, p99 **10 013,23 ms** ;
- sessions : `api-1` **31 896**, `api-2` **14 640** ; CPU max : `api-1`
  **1,588 / 2**, `api-2` **1,458 / 2**, base **1,343 / 2**, HAProxy
  **0,438 / 1** ; attente max du pool **217** / **70**.

**Décision** : **E2 n'est pas prouvé**, car l'instance morte n'est pas restée
`UP` dans le pool. Le goulot nommé est le **retrait par DNS**. Plus petite
correction : dans le profil laxiste uniquement, passer les délais d'erreur DNS
à **300 s** (`hold other`, `hold nx`, `hold refused`, `hold timeout`,
`hold obsolete` à 300 s ; `hold valid 10s` inchangé) et re-mesurer. Le profil
normal, le pool 20, Argon2id et les deux instances ne changent pas. Le détail
est dans [01 — Load balancer et service sans état](01-load-balancer-et-service-sans-etat.md).

## Étape 0

Le détail de l'étape 0 (une seule machine, pool PostgreSQL) est dans
[00 — Une seule machine](00-etape-0-une-seule-machine.md).
