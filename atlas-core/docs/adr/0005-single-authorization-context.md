# ADR-0005 — Un contexte d'autorisation en une seule requête

- **Statut** : accepté
- **Date** : 2026-12-09
- **Décideur** : toi
- **Remplacé par** : —
- **Portée** : `atlas/atlas-core`

## Contexte

Une lecture authentifiée (`GET /workspaces/:workspaceId/tasks`) exécutait
**quatre requêtes SQL** : rechargement du compte (`JwtAuthGuard`), vérification
de l'adhésion (`WorkspaceAccessGuard`), puis `COUNT(*)` et `SELECT` paginé de la
liste. À 160 req/s, cela faisait environ **640 requêtes SQL par seconde** pour une
seule route de lecture.

Le bilan N0 nomme ce coût d'autorisation, amplifié par le pool PostgreSQL à
**10 connexions**. Le programme impose la règle : mesurer → nommer le goulot →
plus petite brique → re-mesurer. Cette ADR ne corrige donc que la partie
**mesurée** : les deux requêtes d'autorisation par appel.

Une trace réelle (`load/sql-trace.mjs`, log SQL de TypeORM, un seul `GET`) a
confirmé les quatre statements avant de changer le code.

## Décision

Pour les routes qui portent un `:workspaceId`, on calcule **un contexte
d'autorisation en une seule requête** :

```sql
SELECT user.id, user.email,
       member.workspace_id, member.user_id, member.role, member.created_at
FROM "users" "user"
LEFT JOIN "workspace_members" "member"
  ON "member"."user_id" = "user"."id"
 AND "member"."workspace_id" = $1
WHERE "user"."id" = $2
```

Le `WorkspaceAccessGuard` lit ce contexte :

- aucune ligne → le compte n'existe plus → `401` ;
- ligne sans adhésion → compte vivant, non-membre → `404` ;
- ligne avec adhésion → contrôle de rôle inchangé → `403` si insuffisant.

Le `JwtAuthGuard` ne recharge le compte que **hors** route à `:workspaceId`.
Sur une route workspace, le `WorkspaceAccessGuard` qui suit fait la vérification
autoritaire (compte + adhésion) dans la même requête. Partout ailleurs
(`/auth/me`, `GET/POST /workspaces`), le rechargement reste : un compte supprimé
est toujours refusé.

L'isolation ne change pas : le garde vérifie l'adhésion **et** le dépôt des
tâches filtre toujours par `workspace_id`.

## Alternatives considérées

1. **Supprimer complètement le rechargement du compte** — rejeté : un compte
   supprimé pourrait encore créer un workspace avec un jeton encore signé, ou
   lire `/auth/me`, jusqu'à l'expiration du jeton.
2. **Mettre l'adhésion en cache** — rejeté pour l'instant : introduit une
   invalidation à maintenir sans mesure qui la justifie.
3. **Agrandir le pool PostgreSQL** — rejeté : à 160 req/s, 10 connexions sont
   ouvertes mais seulement 1 à 3 sont actives au prélèvement ; le pool n'est pas
   observé en train de faire la queue. Retirer une requête suffit à faire tomber
   le CPU PostgreSQL de moitié.
4. **Fusionner `COUNT` et `SELECT` en une requête** — reporté : brique
   indépendante, à mesure séparément.
5. **Un contexte d'autorisation en cache de requête (Nest `Scope.REQUEST`)** —
   rejeté : plus de plomberie et des providers à durée de requête, alors qu'un
   seul `LEFT JOIN` suffit et que le reste se règle avec les gardes existants.

## Conséquences

- **Positives** : 4 → 3 requêtes SQL par lecture (–25 %) ; à 160 req/s sur
  l'hôte, CPU PostgreSQL de 0,365 à 0,180–0,285 cœur, CPU API de 0,454 à
  0,350–0,361 cœur ; p95 de 25,7 à 14,3–16,3 ms ; aucune isolation affaiblie ;
  130 tests verts, dont un nouveau test « compte supprimé → 401 ».
- **Négatives** : le dépôt des workspaces porte un read model qui joint `users`
  (lecture seule, aucune règle du domaine utilisateur dupliquée) ; le
  `JwtAuthGuard` a un chemin conditionnel qu'il faut garder aligné avec la
  présence du `WorkspaceAccessGuard`.
- **Risque à surveiller** : une nouvelle route avec `:workspaceId` qui
  n'appliquerait pas `WorkspaceAccessGuard` sauterait la vérification de compte.
  Le couplage doit rester explicite dans les contrôleurs et les tests.
- **Conditions de retrait / révision** : si une mesure instrumentée montre que
  les 3 requêtes restantes ne sont plus le limitant, ou que l'attente dans le
  pool devient mesurable, rouvrir cette ADR (brique N1-1 : durée SQL et attente
  de pool).
