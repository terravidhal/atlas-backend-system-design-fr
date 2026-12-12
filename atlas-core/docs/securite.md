# Sécurité — authentification, sessions et isolation multi-tenant

> **Pour toi.** Ce document décrit ce qui est **vraiment** en place après la
> semaine 5, ce qui reste ouvert, et comment le vérifier. Ce n'est pas une
> certification : c'est un modèle de menace honnête. Une phrase sans test ou
> sans mesure est marquée comme hypothèse ou comme travail futur.

- **Date** : 8 décembre 2026.
- **Périmètre** : `atlas/atlas-core`, semaines 1 à 5.
- - **Aucun secret dans le dépôt** : seul `.env.example` est versionné.

---

## 1. Actifs à protéger

| Actif | Pourquoi il compte |
|---|---|
| Mots de passe des comptes | un vol permet de se faire passer pour un utilisateur |
| Jetons d'accès et de rafraîchissement | un vol ouvre une session |
| Données d'un workspace (tâches, membres) | elles ne doivent jamais fuiter vers un autre tenant |
| Base PostgreSQL | elle contient les hachages et l'état des sessions |
| Disponibilité de la machine de labo partagée | elle héberge des sites en production |
| Secret de signature `JWT_SECRET` | s'il fuit, un attaquant peut forger des jetons d'accès |

---

## 2. Comptes et mots de passe

### 2.1 Hachage Argon2id

- Algorithme : **Argon2id**, celui recommandé par l'OWASP pour les mots de passe.
- Implémentation : `crypto.argon2` **natif de Node.js** (depuis Node 24.7).
  Aucun module natif tiers à compiler, donc pas de binaire opaque dans l'image.
- Paramètres par défaut : `m = 19456 KiB` (19 MiB), `t = 2`, `p = 1`
  (le minimum OWASP).
- Chaque hash contient ses propres paramètres dans une chaîne PHC
  (`$argon2id$v=19$m=...,t=...,p=...$sel$hash`). Changer le coût plus tard ne
  casse donc pas les comptes existants.
- Le sel est aléatoire (16 octets) et unique par hash. Le mot de passe n'est
  **jamais** journalisé, renvoyé par l'API ou stocké en clair.
- Le coût est mesuré : voir `../../niveau-0/04-auth-et-isolation.md`. Sur cette
  machine, un hash Argon2id prend environ **41 ms en médiane**.

### 2.2 Politique de mot de passe

- Longueur : 12 à 128 caractères. La borne haute limite le travail inutile et
  l'abus d'entrée.
- L'API ne compose pas de liste de mots de passe interdits : c'est un travail
  futur. La longueur minimale est la seule règle actuelle.

### 2.3 Énumération des comptes

- À la connexion, une adresse inconnue et un mauvais mot de passe renvoient le
  **même** `401` et le même message.
- Quand l'adresse n'existe pas, l'API calcule quand même un hash Argon2id de
  référence (« dummy ») pour réduire l'écart de temps. Ce n'est pas une preuve
  parfaite, mais cela évite de répondre en 2 ms pour un compte absent et en
  40 ms pour un compte existant.

---

## 3. Sessions : accès court, refresh avec rotation

### 3.1 Jeton d'accès

- Format : **JWT HS256** signé avec `JWT_SECRET` (au moins 32 caractères).
- Durée : **15 minutes** par défaut (`JWT_ACCESS_TTL_SECONDS=900`).
- Contenu : `sub` (identifiant utilisateur), `email`, `type: "access"`, `iat`,
  `exp`, `jti`. Aucun secret ni donnée sensible dans le jeton.
- Vérification stricte : signature, algorithme, type, expiration. Un jeton
  malformé, expiré, signé avec un autre secret ou modifié est refusé.
- Un jeton d'accès **ne se révoque pas** individuellement : il expire vite.
  C'est le compromis assumé d'un jeton court. La session se révoque côté refresh.

### 3.2 Jeton de rafraîchissement

- Format : chaîne opaque aléatoire de **256 bits** (base64url), pas un JWT.
- Stockage : seul son **SHA-256** est en base. Une fuite de la base ne donne pas
  de session utilisable.
- Durée : **30 jours** par défaut (`JWT_REFRESH_TTL_SECONDS=2592000`).
- **Rotation** : chaque rafraîchissement crée un nouveau jeton, révoque l'ancien
  et les enregistre dans une même `family_id`. La mise à jour est atomique
  (`UPDATE ... WHERE revoked_at IS NULL`) : deux rotations concurrentes ne
  peuvent pas produire deux sessions valides.
- **Détection de réutilisation** : si un jeton déjà tourné est présenté, toute
  la famille est révoquée et l'API renvoie `401`. C'est le signal d'un jeton
  volé.
- **Déconnexion** : le jeton de refresh présenté révoque sa famille entière.

### 3.3 Ce que cela ne fait pas

- Pas de révocation immédiate des jetons d'accès déjà émis (ils vivent au plus
  15 minutes).
- Pas de liste de révocation distribuée : une seule base, un seul processus.
- Pas encore de nettoyage automatique des jetons expirés : les lignes s'accumulent.
  Un travail planifié est à ajouter quand le volume le justifiera.

---

## 4. Autorisation et isolation multi-tenant

### 4.1 Modèle

- Un **workspace** est le tenant. Il a un propriétaire (`owner_id`) et des
  **membres** (`workspace_members`) avec un rôle : `owner` ou `member`.
- Une tâche appartient à un workspace (`tasks.workspace_id`) et n'est lisible
  que dans ce workspace.
- Chaque route de workspace ou de tâche passe par **deux gardes** :
  1. `JwtAuthGuard` : jeton d'accès valide, utilisateur encore existant ;
  2. `WorkspaceAccessGuard` : le paramètre `:workspaceId` correspond à une
     adhésion réelle. Les actions de propriétaire exigent `role = owner`.

### 4.2 Codes de réponse choisis

| Situation | Réponse | Raison |
|---|---|---|
| Pas de jeton / jeton invalide | `401` | il faut s'authentifier |
| Workspace inconnu **ou** pas membre | `404` | on ne révèle pas l'existence d'un workspace |
| Membre, mais action réservée au propriétaire | `403` | l'utilisateur sait qu'il est membre, mais n'a pas le droit |
| Tâche d'un autre workspace | `404` | même raison que pour le workspace |
| Doublon d'e-mail / de membre | `409` | conflit d'état |

### 4.3 Défense en profondeur

Le garde vérifie l'accès, mais le dépôt SQL filtre **aussi** par
`workspace_id` à chaque lecture, mise à jour et suppression. Une erreur de
garde ne suffirait donc pas à exposer les données d'un autre workspace. Les
tests d'isolation le vérifient de bout en bout : deux utilisateurs, deux
workspaces, lecture et écriture croisées refusées.

---

## 5. Menaces et réponses actuelles

| Menace | Réponse en place |
|---|---|
| Mot de passe volé dans la base | Argon2id + sel aléatoire ; aucun mot de passe en clair |
| Fuite de jeton de refresh dans la base | seul un SHA-256 est stocké |
| Jeton de refresh rejoué | rotation atomique + révocation de la famille |
| Jeton d'accès forgé | signature HMAC SHA-256 vérifiée en temps constant |
| Accès aux données d'un autre tenant | gardes de ressource + filtre `workspace_id` en SQL |
| Énumération des workspaces | `404` pour un non-membre, pas `403` |
| Énumération des e-mails | même `401` et même coût de hachage |
| Rafale de logins | borne de concurrence (4 hachages + 4 en file) et `429` + `Retry-After` ; voir la note de conception correspondante |
| Attaque lente et répartie | fenêtre glissante par compte (**3/60 s**) et par adresse (**6/60 s**), `429` + `Retry-After`, contrôle **avant** la lecture du compte ; voir la fiche de mesure de la limitation de débit |
| Entrée invalide | DTO + `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`) |
| Fuite de détail technique | `500` neutre ; détail seulement dans les logs serveur |
| Secret dans Git | `.env.example` uniquement ; `.env` ignoré |
| Injection SQL | requêtes paramétrées TypeORM ; aucune concaténation de valeur |
| Conteneur trop gourmand | limites CPU/RAM, `pids_limit`, `restart: "no"` |
| Accès réseau large | ports sur `127.0.0.1` uniquement |

---

## 6. Ce qui n'est pas encore couvert

Ces points sont **connus** et volontairement laissés pour une brique dédiée.
Aucun n'est présenté comme résolu.

- **Limitation de débit et verrouillage de compte** : une **borne de
  concurrence** sur le login existe depuis la brique de concurrence (4 hachages simultanés, 4 en
  file, puis `429` + `Retry-After`). Un **limiteur de débit lent**
  la complète : fenêtre glissante par compte (**3 tentatives / 60 s**) et par
  adresse (**6 / 60 s**), contrôle avant toute lecture du compte, `429` +
  `Retry-After`, réponse identique pour un compte connu et inconnu. Mesuré le
  10 décembre 2026 : sur 10 devinettes/s réparties sur 60 comptes et 20
  adresses, les devinettes admises passent de **300/300 (0 % de refus)** à
  **120/300 (60 % de refus)**, avec **0 `429`** sur les logins légitimes ; voir
  la section correspondante de ce document.
  **Ce qui reste ouvert** : le limiteur est **par processus** (pas partagé
  entre instances), un attaquant peut encore consommer la fenêtre d'un compte
  victime (gêne d'au plus 60 s, pas de verrouillage), et un NAT peut gêner
  plusieurs utilisateurs d'une même adresse. Le **verrouillage de compte**
  n'existe toujours pas, par choix (déni de service par verrouillage).
  **Mesure du trou avant la brique** : voir la fiche de mesure locale.
- **TLS / HTTPS** : non terminé dans l'application. En production, un proxy doit
  terminer TLS ; sinon les jetons circulent en clair.
- **Vérification d'e-mail et réinitialisation de mot de passe** : absentes.
- **MFA** : absente.
- **Révocation immédiate des jetons d'accès** : non, par choix (TTL court).
- **Rotation du secret `JWT_SECRET`** : non outillée. Une rotation invalide tous
  les jetons d'accès en cours.
- **Nettoyage des refresh tokens expirés** : non planifié.
- **Journal d'audit** : pas de table d'audit des connexions ou des actions.
- **Sauvegarde / restauration PostgreSQL** : non traité ici.
- **Protection CSRF** : non applicable pour l'instant, l'API n'utilise pas de
  cookie de session. Si un cookie est ajouté, ce point devient obligatoire.
- **En-têtes de sécurité HTTP** (HSTS, CSP, etc.) : non ajoutés.
- **Analyse des dépendances et scan d'image** : à brancher en semaine 6.

---

## 7. Gestion des secrets

- `JWT_SECRET` est **obligatoire** et validé au démarrage : moins de 32
  caractères arrête l'application.
- `.env.example` contient une valeur de développement (`dev_only...`). Elle ne
  doit jamais servir en production.
- Générer un secret réel : `openssl rand -hex 32` (64 caractères hexadécimaux).
- Le secret ne doit apparaître ni dans les logs, ni dans une réponse HTTP, ni
  dans l'image Docker. L'API ne le journalise jamais.
- Les mots de passe PostgreSQL de démonstration (`dev_only`) sont des valeurs de
  labo, pas des secrets de production.

---

## 8. Règles pour la machine de labo partagée

- Ne jamais lancer un conteneur sans limites (`--cpus 2 --memory 2g`).
- Ne tester la charge que sur une instance locale, en priorité basse, avec un
  délai maximal.
- Arrêter et supprimer les conteneurs de test à la fin (`down -v`).
- Ne jamais monter le socket Docker dans l'application.
- Ne jamais exposer un dashboard ou une base sur `0.0.0.0`.

---

## 9. Preuves et vérifications

- Tests d'isolation : `test/isolation.e2e-spec.ts` (deux utilisateurs, deux
  workspaces, `404` et `403` attendus).
- Tests d'authentification : `test/auth.e2e-spec.ts` (hachage non exposé,
  rotation, réutilisation, déconnexion, `/auth/me`).
- Test de surcharge du login : `test/auth-login-limit.e2e-spec.ts` (`429`,
  `Retry-After`, `problem+json`) et `src/auth/login-hash-limiter.spec.ts`.
- Test du limiteur de débit lent : `src/auth/login-rate-limiter.spec.ts`
  (fenêtre, compte, adresse, casse, absence de fuite) et
  `test/auth-login-rate-limit.e2e-spec.ts` (`429`, `Retry-After`, réponse
  identique pour un compte connu et inconnu).
- Tests unitaires : `src/auth/password.spec.ts`, `src/auth/jwt.spec.ts`,
  `src/auth/refresh-token.spec.ts`.
- Mesure du coût : `../../niveau-0/04-auth-et-isolation.md`. Les fichiers bruts
  restent locaux.

Une phrase de ce document sans test correspondant est une intention, pas une
garantie.
