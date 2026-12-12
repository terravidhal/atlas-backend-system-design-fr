# Runbook — démarrer, arrêter, diagnostiquer

## 1. Démarrage local

```bash
npm ci
cp .env.example .env
docker compose -p atlas-core up -d db   # ou: npm run db:start
npm run migration:run
npm run start:dev
```

## 2. Vérifier

```bash
curl -s http://127.0.0.1:3000/health
curl -s http://127.0.0.1:3000/health/ready
```

- `/health` doit répondre `200 {"status":"ok"}`.
- `/health/ready` doit répondre `200 {"status":"ok","database":"ok"}`.

## 3. Arrêt

```bash
docker compose -p atlas-core down -v
```

ou `npm run db:stop`. Le `down -v` supprime le volume de développement : c'est
voulu pour un labo, jamais pour une production.

## 4. Incident : l'API ne démarre pas

1. Lire l'erreur de configuration : `DATABASE_URL` manquante ou mal formée, ou
   `JWT_SECRET` absent ou trop court (moins de 32 caractères), arrête le
   démarrage **exprès**.
2. Vérifier que PostgreSQL écoute :
   `docker compose -p atlas-core ps`, ou `pg_isready -h 127.0.0.1 -p 55432`.
3. Vérifier les migrations : `npm run migration:show`.
4. Vérifier les logs JSON : la ligne `Bootstrap` indique le port et
   l'environnement, sans secret.

## 4.1 Incident : tous les logins renvoient 401

- Vérifier qu'un compte existe (`POST /auth/register`).
- Vérifier que `JWT_SECRET` n'a pas changé entre deux démarrages : un nouveau
  secret invalide tous les jetons d'accès en cours.
- Un refresh déjà utilisé est refusé **et** révoque sa famille : c'est voulu.
  Se reconnecter avec le mot de passe.

## 5. Incident : `/health/ready` renvoie 503

- La base est arrêtée, lente, ou le pool est saturé.
- Le détail technique est dans les logs serveur, pas dans la réponse.
- Redémarrer la base, puis réessayer. Ne pas redémarrer l'API en boucle : elle
  est vivante, c'est sa dépendance qui manque.

## 6. Incident : une route renvoie 500

1. Récupérer le `X-Request-Id` renvoyé au client.
2. Chercher ce `requestId` dans les logs JSON : la ligne `exception` contient la
   pile.
3. Corriger, ajouter un test qui échoue, puis relancer.

## 7. Retour arrière

- Une migration : `npm run migration:revert` (une migration à la fois).
- Dans l'image, avec la même configuration que l'API :

  ```sh
  docker compose -p atlas-core run --rm --no-deps --entrypoint node api \
    ./node_modules/typeorm/cli.js migration:revert -d dist/config/data-source.js
  ```

- Une image : redéployer le tag précédent, puis vérifier `/health/ready`.
- Le schéma ne se modifie jamais à la main en production.

## 7.1 Vérifier un déploiement complet

```sh
POSTGRES_PORT_LOCAL=55445 PORT_LOCAL=3100 \
  sudo sh scripts/compose-smoke.sh
```

Le script construit l'image, applique les migrations au démarrage, exécute le
parcours HTTP authentifié, revert la dernière migration, vérifie que la table
`users` a disparu, puis ré-applique les migrations. Il nettoie tout à la fin.

## 7.2 Vérifier le contrat

```sh
npm run openapi:check     # openapi.yaml à jour
npm run test:contract     # réponses réelles contre le contrat
```

## 8. Nettoyage d'un labo

```bash
docker compose -p atlas-core down -v
docker compose -p atlas-core-test -f compose.test.yaml down -v --remove-orphans
```

Ne jamais lancer `docker system prune` global sur la machine de labo partagée.
