# Mise en production — notes du chapitre B12

> **Date** : 6 décembre 2026.
> Ce document complète `GUIDE.md`. Il explique ce qu'est une image, pourquoi on
> découpe la construction en plusieurs étapes, comment appliquer les migrations
> au déploiement, comment distinguer une sonde de vie d'une sonde de
> disponibilité et pourquoi les logs sortent sur la sortie standard.
>
> **Ce qui a été vérifié réellement.** Les commandes `npm ci`, `npm run lint`,
> `npm test`, `npm run build`, `npm run typecheck` ont été exécutées dans ce
> dossier. La migration de production compilée a été appliquée sur un
> PostgreSQL 18.7 jetable démarré par `embedded-postgres`, sans Docker : les
> sept migrations ont été exécutées. **Docker n'a pas été lancé** dans cet
> environnement. Les commandes `docker build` et `docker compose up` sont donc
> données pour être rejouées, sans sortie inventée.

## 1. Image, conteneur, registre

Trois mots à ne pas confondre :

| Mot | Définition |
|---|---|
| **Image** | un système de fichiers figé, construit une fois, avec le code et ses dépendances |
| **Conteneur** | un processus lancé à partir d'une image, avec sa propre vue du réseau et du disque |
| **Registre** | un dépôt d'images (Docker Hub, GHCR, un registre privé) d'où l'on tire une image |

Une image ne « tourne » pas. On construit une image, on la pousse dans un
registre, puis un serveur la télécharge et démarre un conteneur. Le même
artefact peut être démarré plusieurs fois : c'est ce qui rend un déploiement
reproductible.

## 2. Construction multi-étapes

Le `Dockerfile` a deux étapes :

```text
construction  →  image complète avec TypeScript et les dépendances de test
production    →  Node + dépendances de production + `dist/`
```

La première étape compile. La seconde copie seulement le résultat. Cela donne
une image plus petite et, surtout, sans compilateur ni outils de test : moins de
surface d'attaque et moins de fichiers à mettre à jour.

Points importants du fichier :

1. **L'ordre des `COPY`** place `package.json` et `package-lock.json` avant le
   code. Docker réutilise la couche `npm ci` tant que le verrou ne change pas.
2. **`npm ci --omit=dev`** installe uniquement les dépendances de production.
3. **`COPY --from=construction /app/dist ./dist`** récupère l'application et les
   migrations compilées.
4. **`USER node`** abandonne les privilèges. L'application écoute sur `3000`, un port non
   privilégié : elle n'a pas besoin de droits élevés.
5. **`HEALTHCHECK`** appelle `docker/healthcheck.mjs`, qui interroge la route
   `/sante/pret`.

Le fichier `.dockerignore` évite d'envoyer `node_modules`, `dist`, `coverage`,
les fichiers `.env` réels et les données locales de PostgreSQL au démon Docker.
Sans lui, le contexte de construction peut devenir énorme et un `.env` oublié
pourrait entrer dans l'image.

## 3. Migrations au déploiement

La règle de B09 reste vraie : `synchronize: false`. Le schéma ne change que par
migration. La question du déploiement est **quand** les appliquer.

B12 choisit de les appliquer **au démarrage du conteneur**, dans
`docker/entrypoint.sh` :

```sh
node ./node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js
exec node dist/main.js
```

Pour que cela fonctionne sans TypeScript dans l'image finale :

- `npm run build` compile `src/` avec Nest, puis `migrations/` avec
  `tsconfig.migrations.json` ;
- les fichiers arrivent dans `dist/migrations/*.js` ;
- `optionsDepuisEnvironnement()` choisit `dist/migrations/*.js` quand
  `NODE_ENV=production`, et `migrations/*.ts` sinon ;
- `MIGRATIONS_AU_DEMARRAGE=false` permet de désactiver l'étape si le
  déploiement confie les migrations à une tâche séparée.

Deux stratégies existent :

| Stratégie | Avantage | Risque |
|---|---|---|
| au démarrage du conteneur | simple, rien à orchestrer | plusieurs instances peuvent démarrer en même temps |
| tâche de déploiement séparée | un seul exécutant, contrôlé | il faut une étape de plus dans le pipeline |

Pour une seule instance, la première suffit. Avec plusieurs instances, la
seconde est préférable : TypeORM prend un verrou, mais mieux vaut ne pas
dépendre de ce détail pour la disponibilité.

**Vérification réelle du chapitre.** Sur un PostgreSQL 18.7 jetable, la commande
`npm run migration:run:prod` a trouvé et appliqué les sept migrations :

```text
7 migrations were found in the source code.
7 migrations are new migrations must be executed.
...
MIGRATIONS=7
 - CreerSchemaInitial1764850000000
 - AjouterContraintesEtIndex1764850100000
 - AjouterEmailNormaliseUtilisateur1764850200000
 - AjouterSessionsEtTentatives1764850300000
 - AjouterCategoriesEtLiaisons1764850400000
 - AjouterRolesAdminEtUtilisateur1764850500000
 - AjouterIndexRechercheEtStatistiques1764850600000
```

Cette vérification ne demande pas Docker : `embedded-postgres` démarre un vrai
PostgreSQL, puis la CLI TypeORM utilise les fichiers compilés.

Le JavaScript compilé a ensuite été démarré localement avec
`NODE_ENV=production` sur la même base jetable. `GET /sante/pret` a répondu
`200` avec `{"donnees":{"statut":"ok","base":"ok"}}`, et le journal a écrit
`GET /sante/pret 200`. Ce n'est pas un déploiement : c'est la preuve que
l'artefact compilé et la configuration de production fonctionnent ensemble.

## 4. Sonde de vie et sonde de disponibilité

Les deux routes ne répondent pas à la même question.

| Route | Question | Dépendance | Usage |
|---|---|---|---|
| `GET /sante` | le processus répond-il ? | aucune | liveness : redémarrer si la route ne répond plus |
| `GET /sante/pret` | peut-on servir du trafic ? | PostgreSQL | readiness : retirer du trafic si la base est absente |

`GET /sante` reste volontairement trivial. Si elle interrogeait la base, un
orchestrateur redémarrerait l'application à cause d'une panne de base, ce qui ne
répare rien.

`GET /sante/pret` exécute `SELECT 1`. En cas d'échec, elle renvoie `503` au
format RFC 9457 :

```json
{
  "type": "https://exemple.test/problem/base-indisponible",
  "title": "Service indisponible",
  "status": 503,
  "detail": "La base de données ne répond pas pour le moment.",
  "instance": "/sante/pret"
}
```

Le détail technique du pilote reste dans les logs du serveur. Le client reçoit
un message neutre, sans adresse de base ni identifiant.

`docker/healthcheck.mjs` appelle `/sante/pret` avec `fetch` et un délai maximal
de quatre secondes. Aucun paquet n'est ajouté : `fetch` est fourni par Node.

## 5. Logs

The Twelve-Factor App demande d'écrire les logs sur la sortie standard, pas dans
un fichier géré par l'application. Le serveur ou l'orchestrateur collecte le
flux, l'horodate et le route vers un outil d'observation.

B12 applique trois règles :

1. **stdout par défaut** : Nest et notre middleware écrivent sur la sortie
   standard. Aucun fichier de log n'est créé.
2. **pas de données sensibles** : le journal d'accès écrit la méthode, le chemin
   sans query string, le statut et la durée. Il n'écrit ni corps, ni en-tête, ni
   cookie.
3. **niveau contrôlé par l'environnement** : Nest peut être configuré pour être
   plus ou moins bavard ; `DATABASE_LOGGING` reste séparé et vaut `false` par
   défaut.

Le middleware `journaliserRequetes()` écoute l'événement `finish` de la réponse.
Il voit donc le statut final, après les gardes et le filtre d'erreurs. Un
exemple de ligne :

```text
[Nest] ... LOG [HTTP] GET /sante 200 1.2 ms
```

## 6. Variables et secrets

B12 ne crée pas de nouvelle variable obligatoire. Il réutilise celles de B08 :

| Variable | Rôle | Défaut |
|---|---|---|
| `NODE_ENV` | environnement | `development` ; `production` dans l'image |
| `PORT` | port HTTP | `3000` |
| `DATABASE_URL` | connexion PostgreSQL | aucune : obligatoire |
| `DATABASE_LOGGING` | logs SQL | `false` |

Deux variables concernent uniquement le déploiement local :

| Variable | Rôle | Défaut |
|---|---|---|
| `MIGRATIONS_AU_DEMARRAGE` | appliquer les migrations dans l'entrypoint | `true` |
| `PORT_LOCAL` | port publié par docker compose sur la machine hôte | `3000` |

Règles de secrets :

- `.env.example` est versionné et ne contient que des valeurs de développement ;
- `.env`, `.env.*` et `.env.production` sont ignorés par Git et par Docker ;
- en production, `DATABASE_URL` et le mot de passe PostgreSQL viennent de
  l'environnement du serveur ou d'un gestionnaire de secrets ;
- un secret commité reste dans l'historique Git : il faut le révoquer, pas
  seulement le supprimer.

Le mot de passe `POSTGRES_PASSWORD` de `docker-compose.yml` est une valeur de
démonstration. Il ne doit jamais servir sur un serveur exposé.

## 7. Ordre de démarrage avec Compose

Docker Compose démarre les conteneurs dans l'ordre des dépendances, mais
« démarré » ne veut pas dire « prêt ». `depends_on` avec
`condition: service_healthy` attend que le `healthcheck` de PostgreSQL réussisse
avant de créer le conteneur de l'API.

Le `healthcheck` de la base utilise `pg_isready`. Celui de l'API utilise
`/sante/pret`. La chaîne complète est donc :

```text
PostgreSQL accepte les connexions
  → l'entrypoint applique les migrations
  → Node démarre
  → /sante/pret répond 200
  → Compose marque l'API « healthy »
```

## 8. Durcissement déjà présent et pistes

Ce que B12 active :

- utilisateur non privilégié (`USER node`) ;
- système de fichiers en lecture seule dans Compose, avec `/tmp` inscriptible ;
- suppression de toutes les capacités Linux (`cap_drop: ALL`) ;
- `no-new-privileges:true` ;
- dépendances de production seulement dans l'image finale ;
- secrets absents de l'image et du dépôt ;
- healthchecks distincts pour la base et l'API.

Ce que B12 ne fait pas encore, et qui appartient à un vrai déploiement :

- pousser l'image dans un registre et signer l'image ;
- terminer TLS devant l'API (le cookie de session est `Secure` en production) ;
- gérer les sauvegardes et la restauration PostgreSQL ;
- utiliser un gestionnaire de secrets (Vault, secret manager de l'hébergeur) ;
- ajouter un reverse proxy, un limiteur par IP ou des en-têtes de sécurité ;
- déployer sur Kubernetes ou plusieurs machines.

## 9. Commandes de vérification

Sans Docker, dans ce dossier :

```bash
npm ci
npm run lint
npm test
npm run build
npm run typecheck
```

Avec Docker, à rejouer sur une machine qui a Docker :

```bash
docker compose build
docker compose up -d
docker compose ps
curl -s http://localhost:3000/sante
curl -s http://localhost:3000/sante/pret
docker compose logs --tail=20 api
docker compose down
```

On ne donne pas de sortie Docker dans ce document : elle n'a pas été produite
dans cet environnement. Les résultats des tests Node, eux, sont réels et sont
dans `README.md`.

## 10. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `Cannot find module '/app/dist/main.js'` | `npm run build` a échoué ou `dist` n'a pas été copié | vérifier l'étape de construction et `COPY --from` |
| `relation "utilisateur" does not exist` | migrations non appliquées | laisser `MIGRATIONS_AU_DEMARRAGE=true` ou lancer `migration:run:prod` |
| `password authentication failed` | mot de passe ou URL incorrects | vérifier `DATABASE_URL`, encoder les caractères spéciaux |
| `EACCES: permission denied` | fichier copié sans droit de lecture pour `node` | copier avec les bons droits, ne pas écrire dans l'image |
| `unhealthy` alors que l'API répond | `/sante/pret` échoue : la base est absente | lire `docker compose logs api` et l'état de `db` |
| `ECONNREFUSED db:5432` | l'API démarre avant PostgreSQL | garder `condition: service_healthy` |
| Le cookie de session n'est pas renvoyé | `Secure` exige HTTPS | terminer TLS devant l'API |
| `pg_trgm` absent | extension non installée | la migration `0007` l'active ; vérifier `postgresql-contrib` |
| Image trop grosse | dépendances de développement incluses | garder `npm ci --omit=dev` dans l'étape finale |

## 11. Sources

Consultées le 6 décembre 2026.

- Docker — Multi-stage builds :
  <https://docs.docker.com/build/building/multi-stage/>
- Docker — Dockerfile reference :
  <https://docs.docker.com/reference/dockerfile/>
- Docker — Build context et `.dockerignore` :
  <https://docs.docker.com/build/building/context/>
- Docker — Control startup and shutdown order in Compose :
  <https://docs.docker.com/compose/how-tos/startup-order/>
- Docker — Compose file reference :
  <https://docs.docker.com/reference/compose-file/>
- Docker Hub — image officielle `node:24.22.1-bookworm-slim` :
  <https://hub.docker.com/_/node>
- PostgreSQL 18 — `pg_isready` :
  <https://www.postgresql.org/docs/18/app-pg-isready.html>
- TypeORM — Migrations setup : <https://typeorm.io/docs/migrations/setup/>
- NestJS — Logger : <https://docs.nestjs.com/techniques/logger>
- NestJS — Configuration :
  <https://docs.nestjs.com/techniques/configuration>
- The Twelve-Factor App — XI. Logs : <https://12factor.net/logs>
- OWASP — Docker Security Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html>
- Node.js — Global objects, `fetch` : <https://nodejs.org/api/globals.html>
- MDN — 503 Service Unavailable :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/503>

Les explications et le code sont originaux. Aucun texte d'un cours payant n'est
repris.
