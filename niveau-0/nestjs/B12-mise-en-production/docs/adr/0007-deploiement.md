# ADR-0007 — Déploiement : image multi-étapes, Compose et migrations au démarrage

> **Date** : 6 décembre 2026.
> **Statut** : proposé, à valider par le décideur.
> **Contexte** : chapitre B12, à partir du code final de B11. Aucun envoi sur
> GitHub, aucun déploiement réel dans cet environnement.

## Contexte

Jusqu'à B11, l'application se lance avec `npm run start:dev` sur une machine de
développement. Pour la mettre en production, il faut répondre à quatre
questions :

1. comment construire un artefact reproductible ?
2. comment démarrer PostgreSQL et l'API ensemble ?
3. quand appliquer les migrations ?
4. comment savoir si une instance peut recevoir du trafic ?

Les décisions de conception ne changent pas : Argon2id, session serveur de 8 heures,
cookie `HttpOnly`/`SameSite=Lax` (`Secure` en production), 5 essais par 15
minutes, erreurs RFC 9457, TypeORM 1.1.4, TypeScript 6.0.3 et
`synchronize: false`.

## Décision

1. **Image Docker multi-étapes.**
   - Étape `construction` : `node:24.22.1-bookworm-slim`, `npm ci`,
     `npm run build`.
   - Étape `production` : même base, `npm ci --omit=dev`, copie de `dist/` et de
     `docker/`.
   - L'image finale ne contient ni TypeScript, ni la CLI NestJS, ni les
     dépendances de test.

2. **Utilisateur non privilégié.** L'image se termine par `USER node`. L'application
   écoute sur `3000`, un port non privilégié.

3. **Migrations compilées et appliquées au démarrage.**
   - `npm run build` compile `src/` puis `migrations/` dans `dist/`.
   - `optionsDepuisEnvironnement()` choisit `dist/migrations/*.js` quand
     `NODE_ENV=production`.
   - `docker/entrypoint.sh` lance `migration:run:prod` avant `node dist/main.js`.
   - `MIGRATIONS_AU_DEMARRAGE=false` permet de déporter les migrations dans une
     tâche séparée.

4. **Deux sondes distinctes.**
   - `GET /sante` : vie du processus, sans dépendance.
   - `GET /sante/pret` : disponibilité, avec `SELECT 1` sur PostgreSQL.
   - Un échec de la seconde renvoie `503` RFC 9457.

5. **Logs sur la sortie standard.** Un middleware journalise méthode, chemin,
   statut et durée. Il n'écrit ni corps, ni en-tête, ni cookie. Aucun fichier de
   log n'est géré par l'application.

6. **Docker Compose pour la démonstration locale.** Deux services (`db` et
   `api`), `depends_on` avec `condition: service_healthy`, un volume nommé pour
   PostgreSQL et des healthchecks. L'API tourne avec un système de fichiers en
   lecture seule, `cap_drop: ALL` et `no-new-privileges:true`.

7. **Aucune nouvelle variable obligatoire.** B12 réutilise `NODE_ENV`, `PORT`,
   `DATABASE_URL` et `DATABASE_LOGGING` de B08, et ajoute seulement deux réglages
   de déploiement local : `MIGRATIONS_AU_DEMARRAGE` et `PORT_LOCAL`.

## Alternatives examinées

| Alternative | Pourquoi elle n'est pas retenue ici |
|---|---|
| `synchronize: true` | détruit la reproductibilité et peut supprimer des données |
| migration dans `main.ts` | mélange le démarrage HTTP et une opération de schéma, plus difficile à désactiver |
| une seule étape Docker | embarque compilateur et dépendances de test, image plus grosse et plus exposée |
| `node:latest` | version non reproductible ; le socle fige les versions |
| Kubernetes dès B12 | hors du périmètre de la formation ; Compose suffit à expliquer les notions |
| healthcheck qui interroge la base sur `/sante` | un incident de base provoquerait des redémarrages inutiles |

## Conséquences

- L'image est plus petite et ne contient pas de secrets.
- Le déploiement est reproductible : même image, mêmes migrations.
- Avec plusieurs instances, les migrations au démarrage peuvent se chevaucher :
  il faudra une tâche de déploiement séparée ou un verrou explicite.
- Le cookie `Secure` exige HTTPS : un vrai déploiement doit terminer TLS devant
  l'API. Compose en HTTP local ne suffit pas pour tester la connexion dans un
  navigateur.
- Le chapitre n'aborde pas le registre d'images, les sauvegardes, le
  gestionnaire de secrets ni le déploiement multi-machines : ce sont des sujets
  séparés.

## Vérification

- `npm ci`, `npm run lint`, `npm test`, `npm run build` et `npm run typecheck`
  passent dans ce dossier.
- La migration de production compilée a été appliquée sur un PostgreSQL 18.7
  jetable : sept migrations exécutées.
- `docker build` et `docker compose up` n'ont pas été exécutés dans cet
  environnement. Les commandes sont fournies dans `docs/13-mise-en-production.md`
  pour être rejouées sur une machine avec Docker.

## Références

- Docker — Multi-stage builds :
  <https://docs.docker.com/build/building/multi-stage/>
- Docker — Control startup and shutdown order in Compose :
  <https://docs.docker.com/compose/how-tos/startup-order/>
- TypeORM — Migrations setup : <https://typeorm.io/docs/migrations/setup/>
- The Twelve-Factor App — XI. Logs : <https://12factor.net/logs>
- OWASP — Docker Security Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html>
