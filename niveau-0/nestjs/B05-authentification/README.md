# Chapitre B05 — Authentification de zéro

Ce dossier est un projet NestJS complet et autonome. Il part du code final du
chapitre B04 : comptes utilisateurs, validation, hachage Argon2id, enveloppe de
réponse, erreurs RFC 9457 et pagination. B05 ajoute la connexion par mot de
passe, une session serveur dans un cookie `HttpOnly`, une garde sur les routes
protégées, la déconnexion et la limitation des essais.

Le guide pas à pas, les explications de fichiers, les erreurs fréquentes et
l'exercice corrigé sont dans [`GUIDE.md`](GUIDE.md). Le choix de la session
serveur est expliqué dans
[`docs/adr/0002-sessions-serveur.md`](docs/adr/0002-sessions-serveur.md).

## Objectif

À la fin de ce chapitre :

- on se connecte avec un email et un mot de passe vérifié par Argon2id ;
- le serveur ouvre une session et remet un jeton dans un cookie `HttpOnly`,
  `SameSite=Lax` et `Secure` en production ;
- la base ne stocke que l'empreinte SHA-256 du jeton ;
- une garde NestJS protège `GET /sessions/moi` et `DELETE /sessions` ;
- la déconnexion supprime la session côté serveur ;
- cinq échecs de connexion en quinze minutes donnent une réponse `429` ;
- un email inconnu, un mot de passe faux et un compte suspendu renvoient le
  même message générique ;
- les tests unitaires et e2e passent, dont un parcours complet contre un vrai
  PostgreSQL.

## Prérequis

- Node.js **22.22.3 ou plus récent** (Node 26.14.0 est recommandé).
- npm, fourni avec Node.js.
- Avoir suivi le chapitre **B04**.
- Docker **ou** `embedded-postgres` pour la base locale.

Vérifie ta version :

```bash
node --version
npm --version
```

## Démarrage rapide

### 1. Installer et configurer

```bash
npm ci
cp .env.example .env
```

### 2. Démarrer PostgreSQL

Option A, si Docker est accessible :

```bash
docker compose up -d
```

Option B, sinon :

```bash
npm run db:start
```

Les deux options utilisent le port 5432. Ne les lance pas en même temps.

### 3. Créer le schéma et les données

Dans un second terminal :

```bash
npm run migration:run
npm run seed
```

### 4. Lancer l'API

```bash
npm run start:dev
```

Crée un compte :

```bash
curl -s -X POST http://localhost:3000/utilisateurs \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "voisin@exemple.test",
    "nom": "Camille",
    "mot_de_passe": "un-mot-de-passe-de-12-caracteres"
  }'
```

Connecte-toi. Le cookie de session est écrit dans `cookies.txt` :

```bash
curl -s -c cookies.txt -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{
    "email": "voisin@exemple.test",
    "mot_de_passe": "un-mot-de-passe-de-12-caracteres"
  }'
```

Réponse attendue (`201`) :

```json
{
  "donnees": {
    "utilisateur_id": 4,
    "expire_le": "2026-12-05T18:00:00.000Z"
  },
  "meta": {
    "chemin": "/sessions",
    "methode": "POST",
    "horodatage": "2026-12-05T10:00:00.000Z"
  }
}
```

Lis la session courante avec le cookie :

```bash
curl -s -b cookies.txt http://localhost:3000/sessions/moi
```

Déconnecte-toi :

```bash
curl -s -b cookies.txt -X DELETE http://localhost:3000/sessions -i
```

Réponse attendue : `204 No Content`. Le même cookie ne fonctionne plus.

Tu peux aussi utiliser les comptes du seed. Leur mot de passe de démonstration
est `demonstration-locale-2026` :

```bash
curl -s -c cookies.txt -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"camille@exemple.test","mot_de_passe":"demonstration-locale-2026"}'
```

Ce mot de passe n'est pas un secret réel : il ne sert qu'à une base locale. Ne
commit jamais `cookies.txt` ni un fichier `.env`.

## Routes

| Méthode | Route | Réponse | Rôle |
|---|---|---|---|
| `GET` | `/sante` | enveloppe `{statut:"ok"}` | vérifier que l'API répond |
| `POST` | `/utilisateurs` | un compte ou `400`/`409` | créer un compte |
| `GET` | `/utilisateurs/{id}` | un compte ou `400`/`404` | lire un compte |
| `POST` | `/sessions` | une session ou `400`/`401`/`429` | se connecter |
| `GET` | `/sessions/moi` | la session courante ou `401` | route protégée |
| `DELETE` | `/sessions` | `204` ou `401` | se déconnecter |
| `GET` | `/materiels?page=&taille=` | page de matériels ou `400` | lire le catalogue |
| `GET` | `/materiels/{id}` | un matériel ou `400`/`404` | lire une fiche |

Les autres routes du contrat (`openapi.yaml`) seront implémentées aux chapitres
suivants. Les droits par rôle arrivent en B10.

## Commandes utiles

| Commande | Ce qu'elle fait |
|---|---|
| `npm run start:dev` | démarre Nest avec rechargement |
| `npm run build` | compile dans `dist/` |
| `npm run lint` | analyse le code |
| `npm test` | tests unitaires puis e2e |
| `npm run test:unit` | tests unitaires seulement |
| `npm run test:e2e` | tests e2e avec un PostgreSQL jetable |
| `npm run typecheck` | vérifie les types |
| `npm run migration:show` | affiche l'état des migrations |
| `npm run migration:run` | applique les migrations |
| `npm run migration:revert` | annule la dernière migration |
| `npm run migration:create` | crée un fichier de migration vide |
| `npm run seed` | insère les données de démonstration |
| `npm run db:start` | démarre `embedded-postgres` |
| `npm run db:stop` | arrête la base démarrée par `db:start` |

## Structure

```text
B05-authentification/
  src/
    main.ts                             démarre Nest et branche la configuration
    app.module.ts                       module racine
    config/
      application.ts                    pipes, intercepteurs et filtre communs
      database.config.ts                lit DATABASE_URL et liste les entités
      data-source.ts                    DataSource pour la CLI et le seed
      validation.ts                     pipe de validation commun
    common/
      serialisation/utilisateur-reponse.ts  @Exclude / @Expose, jamais de hash
      interception/                     enveloppe et temps de réponse
      filtres/filtre-exceptions-http.ts format RFC 9457 unique
    base-de-donnees/
      base-de-donnees.module.ts         branche TypeORM dans Nest
      entites/
        utilisateur.entity.ts           table utilisateur
        materiel.entity.ts              table materiel
        emprunt.entity.ts               table emprunt
        session-utilisateur.entity.ts   sessions serveur
        tentative-connexion.entity.ts   comptage des échecs
    utilisateurs/
      utilisateurs.controller.ts        POST et GET /utilisateurs/:id
      utilisateurs.service.ts           création, unicité, lecture interne
      dto/creer-utilisateur.dto.ts      corps attendu et validation
      domain/                           contrats du dépôt et du hachage
      infrastructure/                   adaptateurs TypeORM et Argon2id
    auth/
      auth.controller.ts                POST /sessions, GET /sessions/moi,
                                        DELETE /sessions
      auth.service.ts                   connexion, déconnexion, validation
      garde-session.ts                  garde NestJS des routes protégées
      dto/connexion.dto.ts              corps attendu à la connexion
      domain/                           contrats session et tentatives
      infrastructure/
        depot-session.typeorm.ts        stockage des sessions
        depot-tentative-connexion.typeorm.ts  comptage des échecs
        generateur-jeton.ts             jeton 256 bits et empreintes SHA-256
        cookies.ts                      lecture et attributs du cookie
    catalogue/                          GET /materiels et /materiels/:id
    sante/                              GET /sante
    seed/                               données de démonstration
  migrations/
    1764850000000-CreerSchemaInitial.ts
    1764850100000-AjouterContraintesEtIndex.ts
    1764850200000-AjouterEmailNormaliseUtilisateur.ts
    1764850300000-AjouterSessionsEtTentatives.ts
  test/
    base-de-donnees.e2e-spec.ts         e2e B02 et pagination B04
    utilisateurs.e2e-spec.ts            e2e B03 et sérialisation B04
    auth.e2e-spec.ts                    e2e du parcours d'authentification
    support/base-de-test.ts             démarre la base jetable
  docs/
    06-authentification.md              explications détaillées
    adr/0002-sessions-serveur.md        choix de la session serveur
  scripts/postgres-embedded.mjs         option B sans Docker
  docker-compose.yml                    option A avec Docker
  .env.example                          noms des variables, aucune valeur secrète
  openapi.yaml                          contrat d'API du projet B
```

## Versions

Les versions sont figées et vérifiées le 5 décembre 2026 auprès du registre npm
(les mêmes données que `npm view`). B05 n'ajoute aucune dépendance : il réutilise
NestJS 12, TypeORM 1.1.4, `argon2` 0.45.2 et `node:crypto`.

| Outil ou paquet | Version |
|---|---|
| Node.js recommandé | `26.14.0` |
| npm utilisé pour le verrou | `11.19.1` |
| `@nestjs/core` | `12.6.3` |
| `typeorm` | `1.1.4` |
| `@nestjs/typeorm` | `12.0.3` |
| `pg` | `8.23.1` |
| `argon2` | `0.45.2` |
| `class-validator` | `0.15.1` |
| `class-transformer` | `0.5.1` |
| `tsx` | `4.23.15` |
| Vitest | `5.1.2` |
| PostgreSQL | `18.7` |
| `embedded-postgres` (option locale) | `18.7.0-beta.19` |

La liste complète est dans [`../docs/VERSIONS.md`](../docs/VERSIONS.md).

## Vérification

```bash
npm ci
npm run lint
npm test
npm run build
npm run typecheck
```

Résultats mesurés sur la machine de rédaction (Node 24.22.1) :

```text
Tests unitaires : 15 fichiers, 69 tests passés
Tests e2e       : 3 fichiers, 28 tests passés (PostgreSQL réel)
Lint            : OK
Build           : OK
Typecheck       : OK
```

Les tests e2e couvrent le parcours complet (inscription, connexion, session,
déconnexion), les messages génériques, le compte suspendu, la session expirée
et la limitation des essais.

## Décisions

- Session serveur plutôt que JWT : révocation immédiate et déconnexion réelle.
- Jeton opaque de 256 bits ; la base ne garde que son empreinte SHA-256.
- Cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production.
- Durée de session de huit heures.
- Cinq échecs par email et par fenêtre de quinze minutes, puis `429`.
- Messages de connexion génériques, avec vérification factice pour l'email
  inconnu.
- Aucune nouvelle dépendance : `node:crypto` suffit pour le jeton.

Toutes ces décisions sont proposées, à valider par le décideur.

## Limitations connues

- pas de réinitialisation de mot de passe ;
- pas de vérification d'email ;
- pas de MFA ;
- pas de jeton CSRF pour les formulaires inter-sites ;
- pas de limite par adresse IP ;
- pas de nettoyage planifié des sessions expirées ;
- les droits par rôle arrivent en B10.

## Sources

- NestJS — Guards : <https://docs.nestjs.com/guards>
- NestJS — Cookies : <https://docs.nestjs.com/techniques/cookies>
- NestJS — Authentication : <https://docs.nestjs.com/security/authentication>
- OWASP — Session Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>
- OWASP — Authentication Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
- OWASP — Cross-Site Request Forgery Prevention Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- NIST SP 800-63B-4 :
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>
- MDN — `Set-Cookie` :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie>
- Node.js — `crypto` : <https://nodejs.org/api/crypto.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>

Aucun cours payant n'est utilisé. Les explications et le code sont originaux.

## Licence

MIT. Voir [`LICENSE`](LICENSE).
