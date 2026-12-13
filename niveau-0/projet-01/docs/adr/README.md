# Décisions d'architecture — Raccourcisseur d'URL

Un ADR par décision structurante. Un ADR n'est pas supprimé : il est remplacé par un nouveau qui le référence.

| Numéro | Titre | Statut | Date | Décision en une phrase |
|---|---|---|---|---|
| [0001](0001-monolithe-nestjs-postgresql.md) | Un monolithe NestJS et une base PostgreSQL | accepté | 2026-11-29 | Une seule API et une seule base, sans cache, file, broker ni microservice. |
| [0002](0002-codes-courts-base36.md) | Codes courts Base36 générés par le serveur | accepté | 2026-11-29 | 8 caractères `0-9a-z`, alias personnalisé de 4 à 12, unicité en base et retry. |
| [0003](0003-redirection-302.md) | Redirection temporaire 302 plutôt que permanente 301 | accepté | 2026-11-29 | `302` et `Cache-Control: no-store` pour compter, expirer et désactiver. |
| [0004](0004-openapi-3-1-et-rfc-9457.md) | Contrat OpenAPI 3.1 et erreurs RFC 9457 | accepté | 2026-11-29 | Le contrat est écrit avant le code ; toutes les erreurs sont en `application/problem+json`. |
| [0005](0005-comptage-clics-best-effort.md) | Comptage des clics synchrone, en ajout seul et best-effort | accepté | 2026-11-29 | Une ligne par clic, pas de compteur dénormalisé, un échec de comptage ne bloque pas la redirection. |
| [0006](0006-pas-authentification-v1.md) | Pas d'authentification ni de quota en v1 | accepté | 2026-11-29 | API locale uniquement ; authentification dans B05 et B10, limitation de débit dans l'exercice 02 et B05. |
| [0007](0007-sql-direct-et-pglite.md) | SQL direct en production, PGlite dans les tests | accepté | 2026-11-29 | `pg` et SQL direct en production, PGlite sans Docker pour tester les vraies contraintes. |

## Comment écrire un ADR

1. Copier le modèle de [`../../../../programme/METHODE.md`](../../../../programme/METHODE.md), étape 6.
2. Donner un numéro à quatre chiffres et un titre court.
3. Décrire le contexte sans opinion, puis la décision en une ou deux phrases.
4. Lister les alternatives et pourquoi elles ont été refusées.
5. Écrire les conséquences positives, négatives et les actions.
6. Mettre à jour ce tableau.

## Remplacement

Un ADR accepté ne se modifie pas pour changer une décision. On écrit un nouvel ADR, on met `remplacé par` dans l'ancien et on met à jour le tableau. Cela garde l'historique des raisons.
