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

## Étape 0

Le détail de l'étape 0 (une seule machine, pool PostgreSQL) est dans
[00 — Une seule machine](00-etape-0-une-seule-machine.md).
