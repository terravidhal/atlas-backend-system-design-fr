# ADR-0003 — Erreurs RFC 9457 et logs JSON corrélés

- **Statut** : accepté
- **Date** : 2026-12-08
- **Décideur** : toi
- **Remplacé par** : —

## Contexte

Une API sans contrat d'erreur stable casse ses clients. Une API sans logs
corrélés rend le support impossible : on ne sait pas quelle ligne de log
correspond à quelle requête.

## Décision

1. **Erreurs** : un filtre global renvoie toujours
   `application/problem+json` conforme à la RFC 9457 (`type`, `title`,
   `status`, `detail`, `instance`, plus `errors` pour la validation). Une erreur
   inconnue devient un `500` neutre ; le détail reste dans les logs.
2. **Logs** : un middleware attribue un `X-Request-Id` (entrant s'il est sain,
   sinon généré), le renvoie au client, et écrit une ligne JSON par requête avec
   `method`, `path`, `status`, `durationMs` et `requestId`.
3. **Interdits** : jamais de corps de requête, d'en-tête d'autorisation, de
   cookie ou de mot de passe dans les logs.

## Alternatives considérées

1. **Format d'erreur maison** — rejeté : chaque client devrait apprendre un
   format de plus, et les erreurs changeraient d'une route à l'autre.
2. **Logs texte** — rejeté : difficiles à agréger et à corréler.
3. **Tout journaliser pour déboguer** — rejeté : un journal ne doit pas devenir
   une fuite de données personnelles ou de jetons.

## Conséquences

- **Positives** : un seul format d'erreur, des logs exploitables, une requête
  traçable de bout en bout par son identifiant.
- **Négatives** : un peu de code commun à maintenir ; il faudra ajouter les
  métriques et les traces plus tard, car les logs ne suffisent pas.
- **Conditions de retrait** : aucune prévue ; le format et la corrélation sont
  des fondations.
