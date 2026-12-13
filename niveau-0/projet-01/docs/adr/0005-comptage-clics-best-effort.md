# ADR-0005 — Comptage des clics synchrone, en ajout seul et best-effort

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Le système reçoit environ 100 000 redirections par jour. Les statistiques doivent donner le total de clics, le premier et le dernier clic. Un lien peut devenir viral et concentrer beaucoup d'écritures.

La redirection est l'action la plus importante : elle doit rester rapide et disponible. Le comptage est une analyse, pas la raison d'être du service. Il ne doit pas transformer une panne d'écriture analytique en panne de redirection.

Le projet 1 n'a ni file de messages ni cache. Ces briques arriveront plus tard, seulement si une mesure le justifie.

## Décision

- Chaque redirection réussie insère **une ligne dans `clics`** (`lien_id`, `clique_le`).
- L'insertion se fait **pendant la requête**, après la lecture du lien et avant la réponse `302`.
- Le comptage est **best-effort** : si l'insertion échoue, la redirection reste `302`. L'échec est loggé et compté dans une métrique.
- Il n'y a **pas de colonne `total_clics`** dans `liens`. Les statistiques se calculent avec `COUNT(*)`, `MIN` et `MAX` sur `clics`.
- Les clics sont **en ajout seul** : aucune mise à jour, aucun verrou sur la ligne du lien.

## Alternatives considérées

1. **Compteur `total_clics` dans `liens`** — refusé : chaque clic ferait un `UPDATE` sur la même ligne. Un lien viral créerait un point chaud et des verrous, et le compteur pourrait diverger des lignes de clics.
2. **File de messages pour compter en asynchrone** — refusé en v1 : c'est une brique supplémentaire, prévue au niveau 1, étape 5 (files, outbox, DLQ). Le volume actuel ne la justifie pas encore.
3. **Compteur Redis** — refusé en v1 : Redis arrive au niveau 1, étape 2 (cache), et la limitation de débit dans l'exercice 02. Le compteur devrait aussi être réconcilié avec la base.
4. **Compter uniquement dans les logs** — refusé : les statistiques ne seraient pas interrogeables avec l'API et dépendraient de l'outil de logs.

## Conséquences

- **Positives** :
  - pas de contention sur la ligne du lien ;
  - la redirection survit à une panne du comptage ;
  - l'historique est complet et rejouable pour recalculer des statistiques.
- **Négatives** :
  - une panne de la base au moment de l'insertion perd des clics ;
  - `COUNT(*)` peut devenir lent sur un lien à plusieurs millions de clics ;
  - la table `clics` grossit d'environ 36,5 millions de lignes par an et demande une purge ou une agrégation.
- **Actions** :
  - indexer `clics (lien_id, clique_le)` et surveiller le plan de la requête de statistiques ;
  - ajouter une métrique `click_insert_failed` à l'étape 9 ;
  - prévoir une agrégation quotidienne ou un cache au niveau 1, étape 2, après mesure ;
  - conserver 24 mois de clics, puis agréger.
