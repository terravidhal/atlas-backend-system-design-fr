# Sujet — révision finale : le raccourcisseur d'URL

## 1. Pourquoi ce chapitre

Les chapitres A et B ont appris chaque brique séparément. C02 ne présente aucune
notion nouvelle : il demande de **tout remettre ensemble**, seul, à partir du
dossier [`projet-01`](../../../projet-01/README.md) du parcours.

Le projet 1 contient déjà une conception complète et une API NestJS en SQL
direct. C02 reprend son cahier des charges, mais impose les choix techniques de
la formation :

- modules NestJS et DTO ;
- TypeORM `1.1.4` avec `synchronize: false` et migrations versionnées ;
- authentification de B05 (Argon2id, session serveur de 8 heures, cookie
  `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes) ;
- droits de B10 (`utilisateur`, `admin`, propriété d'une ressource, refus `403`
  RFC 9457) ;
- requêtes avancées de B11 (recherche, filtres, tri, pagination, statistiques
  SQL, index justifiés) ;
- mise en production de B12 (Docker multi-étapes, Compose, migrations au
  démarrage, sondes, logs) ;
- tests unitaires, d'intégration et e2e.

## 2. Périmètre fonctionnel

| Méthode | Route | Accès | Rôle |
|---|---|---|---|
| `POST` | `/utilisateurs` | public | créer un compte |
| `POST` | `/sessions` | public | se connecter |
| `GET` | `/sessions/moi` | session | lire la session courante |
| `DELETE` | `/sessions` | session | se déconnecter |
| `GET` | `/liens` | public | lister, rechercher, filtrer, trier, paginer |
| `GET` | `/liens/etiquettes` | public | lister les étiquettes |
| `POST` | `/liens` | session | créer un lien au nom de la session |
| `GET` | `/liens/{id}` | public | lire un lien et ses statistiques |
| `PATCH` | `/liens/{id}` | propriétaire ou admin | modifier un lien |
| `DELETE` | `/liens/{id}` | propriétaire ou admin | suppression logique |
| `GET` | `/{code}` | public | redirection `302` et comptage |
| `GET` | `/statistiques/liens` | public | agrégats du raccourcisseur |
| `GET` | `/sante` | public | sonde de vie |
| `GET` | `/sante/pret` | public | sonde de disponibilité |
| `GET` | `/utilisateurs` | admin | lister les comptes |

## 3. Règles métier

- Un code court fait 4 à 12 caractères parmi `0-9` et `a-z`. Les codes réservés
  (`api`, `docs`, `etiquettes`, `liens`, `sante`, `sessions`, `statistiques`,
  `utilisateurs`) sont refusés.
- Sans alias, le serveur génère 8 caractères Base36 et réessaie en cas de
  collision.
- L'URL d'origine est absolue, en `http` ou `https`, sans identifiants, et fait
  1 à 2048 caractères.
- Une expiration facultative doit être strictement future.
- La suppression est logique : le code reste réservé et renvoie ensuite `410`.
- Un lien expiré ou supprimé renvoie `410 Gone`; un code inconnu renvoie `404`.
- Le comptage d'un clic est best-effort : une panne d'écriture du clic ne bloque
  pas la redirection.
- Toutes les erreurs utilisent `application/problem+json` (RFC 9457).

## 4. Données

Trois entités métier, plus les tables d'authentification de B05 :

- `utilisateur` : compte, rôle, statut, hash Argon2id ;
- `lien` : code, URL, dates, propriétaire ;
- `clic` : une ligne par redirection réussie ;
- `etiquette` et `lien_etiquette` : plusieurs-à-plusieurs ;
- `session_utilisateur` et `tentative_connexion` : sessions et limitation.

## 5. Différence avec `projet-01/api`

| Sujet | `projet-01/api` | C02 |
|---|---|---|
| Persistance | SQL direct avec `pg` / PGlite | TypeORM + migrations |
| Comptes | aucun (ADR-0006) | comptes, sessions, rôles |
| Propriété | aucune | propriétaire vérifié, admin |
| Recherche | filtre `code` exact | `q`, `statut`, `etiquette`, tri |
| Statistiques | par lien | par lien et globales |
| Déploiement | `start:prod` seulement | Docker, Compose, sondes |
| Tests | unitaires + e2e | unitaires + intégration + e2e |

Le dossier `projet-01` reste la référence de conception. C02 est le corrigé
technique demandé par la formation.
