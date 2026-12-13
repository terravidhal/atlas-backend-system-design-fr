# 04 — Système de connexion

<!-- parcours-nav:start -->
> **Tu es ici : étape 19 sur 47 du parcours.** Bloc : Exercices, exercice 04.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : moyen.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une application web a maintenant des comptes utilisateurs. On veut un système
de connexion qui :

- crée un compte avec un email et un mot de passe ;
- connecte un utilisateur et garde la session ouverte pendant une journée de
  travail ;
- ferme la session à la déconnexion, et permet de fermer toutes les sessions
  d'un compte ;
- résiste au vol de mot de passe, au vol de cookie et aux essais en série ;
- ne révèle pas si un email existe ;
- permet de réinitialiser un mot de passe oublié ;
- peut ajouter une seconde vérification (code à usage unique ou clé physique) ;
- reste utilisable sur plusieurs appareils et plusieurs instances de l'API.

**Hors périmètre** : gestion des rôles détaillée, fédération d'identité par un
réseau social, facturation, profils publics, messagerie.

C'est le sujet de l'exercice. Ce n'est pas une implémentation prête à copier :
les choix de sécurité doivent être relus et adaptés au produit.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui se connecte : un humain, un service, un appareil ? | Un humain peut utiliser un gestionnaire de mots de passe ; un service utilise une clé |
| Quel est le pire scénario : compte volé, service indisponible, données fausses ? | Il fixe les priorités de sécurité |
| Combien de tentatives légitimes par jour ? | Une limite trop basse bloque les vrais utilisateurs |
| Que fait un utilisateur qui perd son mot de passe ? | La récupération est une porte d'entrée aussi sensible que la connexion |
| Quels appareils sont utilisés ? | Ordinateur partagé, téléphone personnel, navigateur ancien |
| Combien de temps une session doit-elle vivre ? | Plus elle vit, plus un jeton volé reste utile |
| Que doit-on pouvoir révoquer, et en combien de temps ? | Un administrateur doit pouvoir couper un compte |
| Quelles données personnelles sont conservées ? | Email, adresse IP, en-tête de navigateur, journal de connexion |
| Quelles obligations légales s'appliquent ? | Durée de conservation, droit d'accès, effacement |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | créer un compte avec un email unique et un mot de passe solide |
| Fonction obligatoire | ouvrir une session serveur et poser un cookie `HttpOnly` |
| Fonction obligatoire | fermer la session côté serveur, pas seulement côté navigateur |
| Fonction obligatoire | limiter les essais de connexion par compte et par origine |
| Fonction optionnelle | seconde vérification, appareils de confiance |
| Fonction optionnelle | passkeys, connexion sans mot de passe |
| Critère d'acceptation | un email inconnu et un mot de passe faux donnent la même réponse et un temps comparable |
| Critère d'acceptation | un cookie volé ne survit pas à la déconnexion côté serveur |
| Critère d'acceptation | la 6e tentative en 15 minutes est refusée avec `429` |
| Contrainte | la vérification d'un mot de passe ne bloque pas la boucle d'événements |
| Contrainte | aucune donnée de mot de passe en clair, ni en mémoire durable, ni en journal |
| Refus | un jeton JWT autoporteur impossible à révoquer avant son expiration |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à poser les
calculs, pas à décrire un système réel. Chaque hypothèse doit être confirmée
par une mesure ou une décision produit.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Comptes actifs | 20 000 000 | compter la table |
| H-02 | Connexions tentées au pic | 200 /s | mesure des journaux |
| H-03 | Sessions vivantes au pic | 15 000 000 | compter les sessions non expirées |
| H-04 | Taille d'une ligne de session | 200 octets | mesurer la base |
| H-05 | Validations de session au pic | 20 000 /s | mesure de l'API |
| H-06 | Part des validations servies par un cache | 95 % | mesure du cache |
| H-07 | Appareils moyens par compte | 2 | décision produit |
| H-08 | Durée d'une session | 8 h | décision de sécurité |
| H-09 | Temps de vérification Argon2id | 50 ms | banc d'essai sur le matériel réel |
| H-10 | Mémoire Argon2id | 19 Mio | paramètre de B05, à mesurer |
| H-11 | Essais autorisés par fenêtre | 5 par 15 min | décision produit |

### 3.2 Charge de connexion

```text
connexions tentées au pic = 200 /s
durée de la fenêtre       = 15 min = 900 s
essais maximum stockés    = 200 × 900
                          = 180 000 lignes
```

Ces 180 000 lignes correspondent au pire cas où toutes les tentatives
échouent. En pratique, on efface ou on agrège les lignes anciennes.

### 3.3 Coût du hachage de mot de passe

```text
vérifications au pic = 200 /s
temps par vérification = 50 ms = 0,05 s
CPU nécessaire = 200 × 0,05
               = 10 secondes de CPU par seconde
               = 10 cœurs
```

Conclusion : à 200 connexions par seconde, il faut environ 10 cœurs uniquement
pour vérifier les mots de passe, en supposant 50 ms par vérification. Ce chiffre
doit être mesuré. Si le pic est plus élevé, on ne baisse pas les paramètres
Argon2id sans décision écrite : on met les vérifications en attente, on limite
les essais, ou on ajoute des machines.

### 3.4 Stockage des sessions

```text
sessions vivantes = 15 000 000
taille brute = 15 000 000 × 200 octets
             = 3 000 000 000 octets
             ≈ 3 Go
avec index et marge × 2 = 6 Go
```

Avec 2 appareils par compte et 20 000 000 de comptes, le maximum théorique est
40 000 000 de sessions. Mais toutes ne sont pas vivantes en même temps : la
durée de 8 h limite le nombre. Il faut mesurer, pas supposer.

### 3.5 Validations de session

```text
validations au pic = 20 000 /s
servies par le cache = 20 000 × 95 %
                     = 19 000 /s
lectures en base = 20 000 - 19 000
                 = 1 000 /s
```

Sans cache, la base reçoit 20 000 lectures par seconde. C'est possible avec un
réplica bien dimensionné, mais c'est un goulot à surveiller. Le cache doit être
invalidé à la déconnexion ; un cache trop long garde une session fermée
ouverte.

### 3.6 Entropie du jeton de session

Un jeton de 32 octets aléatoires fait 256 bits. En base64url, chaque caractère
porte 6 bits :

```text
caractères = 256 / 6
           ≈ 42,7
donc 43 caractères
```

On stocke seulement l'empreinte SHA-256 du jeton, pas le jeton en clair :

```text
taille du jeton en clair = 43 caractères
taille de l'empreinte     = 32 octets (SHA-256)
```

Ainsi, une copie de la base ne permet pas de rejouer les sessions.

### 3.7 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence de connexion p50, p95, p99 | expérience utilisateur |
| temps Argon2id réel | dimensionner les cœurs |
| taux d'échec par compte et par IP | détecter une attaque |
| nombre de sessions vivantes | prévoir le stockage |
| taux de succès du cache de session | régler le TTL |
| taux de réinitialisations de mot de passe | détecter un abus |
| nombre de comptes verrouillés | éviter de bloquer les vrais utilisateurs |

---

## 4. API

### 4.1 Routes publiques

| Méthode | Route | Rôle | Codes |
|---|---|---|---|
| `POST` | `/v1/accounts` | créer un compte | `201`, `409`, `422` |
| `POST` | `/v1/sessions` | se connecter | `201`, `401`, `429` |
| `DELETE` | `/v1/sessions` | se déconnecter | `204`, `401` |
| `GET` | `/v1/sessions/moi` | lire la session courante | `200`, `401` |
| `POST` | `/v1/password-resets` | demander un lien de réinitialisation | `202` |
| `POST` | `/v1/password-resets/{jeton}` | choisir un nouveau mot de passe | `204`, `400` |
| `POST` | `/v1/mfa/challenges` | démarrer une seconde vérification | `201`, `401` |
| `POST` | `/v1/mfa/challenges/{id}` | vérifier un code | `200`, `401`, `429` |

La demande de réinitialisation répond toujours `202`, même si l'email est
inconnu. Sinon, l'API devient un outil pour tester l'existence des comptes.

### 4.2 Connexion

Requête :

```http
POST /v1/sessions
Content-Type: application/json

{
  "email": "voisin@exemple.test",
  "mot_de_passe": "une phrase longue et facile à retenir"
}
```

Réponse :

```http
HTTP/1.1 201 Created
Set-Cookie: session=...; HttpOnly; Secure; SameSite=Lax; Path=/; Expires=...
Content-Type: application/json

{
  "utilisateur_id": "123",
  "expire_le": "2026-12-05T22:00:00Z"
}
```

Le corps ne contient jamais le jeton : il part uniquement dans le cookie
`HttpOnly`.

### 4.3 Échec de connexion

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/problem+json

{
  "type": "https://exemple.test/problem/identifiants-invalides",
  "title": "Identifiants invalides",
  "status": 401,
  "detail": "Email ou mot de passe incorrect.",
  "instance": "/v1/sessions"
}
```

Le même message part pour un email inconnu, un mot de passe faux et un compte
suspendu. Le code `401` et le format `problem+json` sont cohérents avec la RFC
9110 et la RFC 9457.

### 4.4 Trop de tentatives

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 900
Content-Type: application/problem+json

{
  "type": "https://exemple.test/problem/trop-de-tentatives",
  "title": "Trop de tentatives",
  "status": 429,
  "detail": "Trop d'essais de connexion. Réessaie dans 15 minutes.",
  "instance": "/v1/sessions",
  "retry_after_secondes": 900
}
```

### 4.5 Déconnexion de tous les appareils

| Méthode | Route | Rôle | Codes |
|---|---|---|---|
| `DELETE` | `/v1/accounts/moi/sessions` | révoquer toutes les sessions | `204`, `401` |

Cette route est utile après un vol de téléphone ou un soupçon de compromission.
Elle exige une session valide et écrit un événement d'audit.

---

## 5. Modèle de données

### 5.1 Comptes

```sql
CREATE TABLE utilisateurs (
  id                 bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email              text NOT NULL,
  email_normalise    text NOT NULL,
  mot_de_passe_hash  text NOT NULL,
  statut             text NOT NULL DEFAULT 'actif'
                     CHECK (statut IN ('actif', 'suspendu', 'supprime')),
  email_verifie_le   timestamptz,
  cree_le            timestamptz NOT NULL DEFAULT now(),
  modifie_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (email_normalise)
);
```

L'index unique sur l'email normalisé protège la règle « un email, un compte »
même si deux requêtes arrivent en même temps. L'application ne doit pas se
contenter d'un `SELECT` avant l'insertion : deux connexions simultanées
peuvent passer le test et créer deux comptes.

### 5.2 Sessions

```sql
CREATE TABLE sessions (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  utilisateur_id bigint NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  jeton_hash     text NOT NULL UNIQUE,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  dernier_usage  timestamptz NOT NULL DEFAULT now(),
  expire_le      timestamptz NOT NULL,
  revoque_le     timestamptz,
  ip_hash        text,
  appareil       text
);

CREATE INDEX sessions_utilisateur_idx ON sessions (utilisateur_id);
CREATE INDEX sessions_expire_idx ON sessions (expire_le);
```

`ON DELETE CASCADE` est un choix : supprimer un compte doit supprimer ses
sessions. Si la loi impose une conservation, on préfère l'anonymisation et on
ne supprime pas la ligne.

### 5.3 Tentatives de connexion

```sql
CREATE TABLE tentatives_connexion (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  cle_email       text NOT NULL,
  cle_origine     text,
  reussie         boolean NOT NULL,
  tentative_le    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX tentatives_email_temps_idx
  ON tentatives_connexion (cle_email, tentative_le);
CREATE INDEX tentatives_origine_temps_idx
  ON tentatives_connexion (cle_origine, tentative_le);
```

On stocke une empreinte de l'email et, si besoin, une empreinte de l'adresse
IP. Une adresse IP brute est une donnée personnelle : il faut écrire pourquoi
on la garde et combien de temps.

### 5.4 Réinitialisation de mot de passe

```sql
CREATE TABLE reinitialisations_mot_de_passe (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  utilisateur_id bigint NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  jeton_hash     text NOT NULL UNIQUE,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  expire_le      timestamptz NOT NULL,
  utilise_le     timestamptz
);
```

Le jeton de réinitialisation est à usage unique et de courte durée. Il est
stocké haché, comme un jeton de session.

### 5.5 Secondes vérifications

```sql
CREATE TABLE methodes_mfa (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  utilisateur_id bigint NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  type           text NOT NULL CHECK (type IN ('totp', 'webauthn', 'code_email')),
  secret_chiffre text,
  cle_publique   text,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  confirme_le    timestamptz,
  dernier_usage  timestamptz
);
```

Un secret TOTP et une clé publique WebAuthn n'ont pas la même sensibilité. Le
secret TOTP doit être chiffré au repos ; la clé publique peut rester en clair.

### 5.6 Journal d'audit

```sql
CREATE TABLE audit_connexion (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  utilisateur_id bigint,
  action         text NOT NULL,
  resultat       text NOT NULL,
  ip_hash        text,
  horodatage     timestamptz NOT NULL DEFAULT now()
);
```

Ce journal répond à « qui a fait quoi, quand ». Il ne contient ni mot de passe,
ni jeton, ni adresse IP en clair si une empreinte suffit.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Navigateur"] -->|"HTTPS"| LB["Répartiteur de charge"]
    LB --> A1["API session 1"]
    LB --> A2["API session 2"]
    A1 -->|"écriture sessions"| PG[("PostgreSQL<br/>source de vérité")]
    A2 -->|"écriture sessions"| PG
    A1 -->|"lecture session"| R[("Cache de session<br/>TTL court")]
    A2 -->|"lecture session"| R
    A1 -->|"lire comptes"| REP[("Réplica<br/>lecture")]
    A2 -->|"lire comptes"| REP
    A1 -->|"lien de réinitialisation"| Q["File de notifications"]
    A2 -->|"lien de réinitialisation"| Q
    Q --> MAIL["Service d'e-mail"]
    A1 -->|"audit"| LOG["Journal d'audit"]
    A2 -->|"audit"| LOG
```

### 6.1 Chemin d'une connexion

1. Le navigateur envoie email et mot de passe sur `POST /v1/sessions`.
2. L'API normalise l'email et vérifie la limite d'essais.
3. Elle lit le compte. Si le compte n'existe pas, elle vérifie quand même un
   faux hash pour dépenser un temps comparable.
4. Elle vérifie le mot de passe avec Argon2id.
5. En cas de succès, elle crée un jeton aléatoire, stocke son empreinte et la
   date d'expiration.
6. Elle pose le cookie `HttpOnly` et renvoie l'identifiant et l'expiration.
7. En cas d'échec, elle enregistre la tentative et renvoie `401`.

### 6.2 Chemin d'une requête protégée

1. Le navigateur envoie le cookie.
2. L'API calcule l'empreinte du jeton.
3. Elle cherche la session dans le cache, puis dans la base si le cache manque.
4. Elle vérifie que la session n'est pas expirée ni révoquée, et que le compte
   est actif.
5. Elle attache l'utilisateur à la requête, puis appelle le contrôleur.

### 6.3 Déconnexion

1. L'API supprime la session en base.
2. Elle invalide l'entrée de cache.
3. Elle efface le cookie avec les mêmes attributs de chemin.
4. Elle écrit un événement d'audit.

Si le cache n'est pas invalidé, un cookie volé peut encore être accepté
pendant la durée du TTL. C'est un compromis à écrire : TTL court, ou
invalidation active.

---

## 7. Choix et compromis

### 7.1 Session serveur ou jeton autoporteur

| Sujet | Session serveur | Jeton JWT autoporteur |
|---|---|---|
| Révocation | immédiate en supprimant la ligne | difficile avant expiration |
| Lecture | une lecture par requête, ou cache | vérification locale, sans base |
| Taille | identifiant opaque | jeton plus gros |
| Vol | révocable | valable jusqu'à expiration |
| Multi-service | partage d'une base ou d'un cache | partage d'une clé publique |

Choix proposé : **session serveur opaque**, car la révocation compte plus que
la lecture locale pour une application de comptes. Si un service a besoin de
vérifier sans appeler la base, on ajoute un cache partagé, pas un JWT
irrévocable.

### 7.2 Argon2id ou bcrypt

Argon2id est recommandé par l'OWASP pour les nouveaux systèmes. Il résiste aux
attaques par GPU et par canal auxiliaire. bcrypt reste acceptable, mais il a
une limite de longueur d'entrée et ne bénéficie pas de la mémoire configurable
de la même façon. On garde les paramètres de B05 tant qu'une mesure ne montre
pas un coût trop élevé.

### 7.3 Cookie ou en-tête `Authorization`

| Sujet | Cookie `HttpOnly` | En-tête `Authorization` |
|---|---|---|
| Accès JavaScript | non | oui, si le jeton est dans le stockage du navigateur |
| XSS | le jeton n'est pas lisible | un jeton volé peut être lu |
| CSRF | risque à traiter | pas de cookie automatique |
| Applications mobiles | peu pratique | naturel |
| API tierce | peu pratique | naturel |

Choix proposé : cookie `HttpOnly`, `Secure`, `SameSite=Lax` pour le navigateur.
Les applications mobiles et les services utilisent un en-tête avec un jeton
d'API séparé, pas le cookie.

### 7.4 Limite par compte ou par origine

| Sujet | Limite par compte | Limite par origine |
|---|---|---|
| Force brute sur un compte | efficace | dépend de nombreuses origines |
| Attaque distribuée | moins efficace | efficace si l'origine est fiable |
| Faux positifs | un utilisateur bloqué | plusieurs utilisateurs derrière une même origine |

Choix proposé : **les deux**. Une limite par compte protège un compte ciblé ;
une limite par origine ralentit une attaque distribuée. Les deux seuils sont
à mesurer.

### 7.5 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Stockage du mot de passe | Argon2id | mot de passe chiffré réversible | un chiffrement réversible fuit si la clé fuit |
| Stockage du jeton | empreinte SHA-256 | jeton en clair | une copie de la base ne doit pas ouvrir les sessions |
| Session | serveur, révocable | JWT de 30 jours | révocation immédiate |
| Cookie | `HttpOnly`, `SameSite=Lax`, `Secure` | stockage local | XSS et CSRF |
| Réinitialisation | jeton court, usage unique | lien permanent | un vieux lien ne doit plus marcher |
| Message d'erreur | identique pour tous les échecs | message précis | énumération de comptes |
| Limite | compte + origine | compte seul | attaque distribuée |
| MFA | optionnel puis obligatoire pour les comptes sensibles | obligatoire pour tous dès le début | adoption progressive |

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Compte | Usurpation par mot de passe volé | Argon2id, MFA, détection d'essais |
| Session | Usurpation par cookie volé | `HttpOnly`, `Secure`, révocation, rotation |
| Email | Fausse réinitialisation | jeton court, usage unique, notification |
| Origine | Fausse IP par un en-tête | ne faire confiance qu'au proxy connu |
| Connexion | Répudiation d'une action | journal d'audit horodaté |
| Base | Fuite de données | hash de mot de passe, hash de jeton, chiffrement des secrets |
| API | Déni de service | limite par compte et par origine, file bornée |
| Compte | Élévation de privilèges | rôles vérifiés côté serveur, pas dans le cookie |
| Utilisateur | Énumération | réponse et temps identiques pour tous les échecs |

### 8.2 Points sensibles

- **Énumération** : la réponse `401` est identique pour un email inconnu et un
  mot de passe faux. Le temps de réponse doit aussi rester comparable, sinon
  un attaquant mesure la différence.
- **Force brute** : la limite par compte et par origine est appliquée avant la
  vérification du mot de passe. Sinon, chaque essai coûte un hachage.
- **Credential stuffing** : les listes de mots de passe volés circulent. On
  peut vérifier un mot de passe contre une liste de mots de passe compromis,
  sans envoyer le mot de passe complet au service de vérification.
- **Cookie** : `HttpOnly` empêche la lecture par JavaScript. `SameSite=Lax`
  réduit le CSRF. `Secure` interdit l'envoi sur une connexion non chiffrée.
- **CSRF** : pour les routes qui modifient l'état, on ajoute un jeton CSRF ou
  on vérifie l'origine de la requête. `SameSite=Lax` ne suffit pas toujours.
- **Fixation de session** : on crée un nouveau jeton à chaque connexion et on
  invalide l'ancien. On ne réutilise jamais un identifiant fourni par le client.
- **Vol de session** : on peut lier la session à une empreinte d'appareil, mais
  cela casse l'usage légitime sur plusieurs appareils. Le choix doit être écrit.
- **Réinitialisation** : le jeton expire vite, il est à usage unique, et son
  utilisation ferme les autres sessions. On envoie un email de notification.
- **Secrets** : la clé de signature, le secret TOTP et les clés du fournisseur
  d'email ne sont pas dans le code ni dans le dépôt. On les stocke dans un
  coffre de secrets et on les fait tourner.
- **Journal** : on ne journalise jamais un mot de passe, un jeton brut ou un
  cookie. On journalise un identifiant d'événement et une empreinte.
- **Données personnelles** : on écrit la durée de conservation des tentatives
  et du journal d'audit. On prévoit l'effacement ou l'anonymisation.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Email inconnu et mot de passe quelconque | `401`, même message, temps comparable |
| Mot de passe faux sur un compte existant | `401`, même message |
| 6e tentative en 15 minutes | `429` avec `Retry-After` |
| 100 tentatives depuis 100 origines | la limite par compte tient |
| Cookie après déconnexion | `401` |
| Cookie modifié d'un caractère | `401` |
| Session expirée | `401`, ligne supprimée |
| Compte suspendu avec session valide | `401`, session supprimée |
| Lien de réinitialisation réutilisé | `400` |
| Lien de réinitialisation expiré | `400` |
| Connexion avec un mot de passe de 1 caractère | `422` |
| Injection SQL dans l'email | aucun effet, requête paramétrée |

---

## 9. Lien avec notre code

Le chapitre B05 de `niveau-0/nestjs` contient déjà une bonne partie de ce
système. On le lit avant de répondre, puis on compare.

| Sujet | Fichier | Ce qu'on y trouve |
|---|---|---|
| Hachage | [`../nestjs/B05-authentification/src/utilisateurs/infrastructure/hacheur-argon2.ts:15`](../nestjs/B05-authentification/src/utilisateurs/infrastructure/hacheur-argon2.ts) | Argon2id, 19 Mio, deux passages |
| Hash factice | [`.../hacheur-argon2.ts:33`](../nestjs/B05-authentification/src/utilisateurs/infrastructure/hacheur-argon2.ts) | même temps pour un email inconnu |
| Durée de session | [`../nestjs/B05-authentification/src/auth/auth.service.ts:33`](../nestjs/B05-authentification/src/auth/auth.service.ts) | 8 heures |
| Limite d'essais | [`.../auth.service.ts:36`](../nestjs/B05-authentification/src/auth/auth.service.ts) | fenêtre de 15 minutes, 5 essais |
| Comptage avant vérification | [`.../auth.service.ts:67`](../nestjs/B05-authentification/src/auth/auth.service.ts) | la limite est vérifiée avant Argon2id |
| Enregistrement d'un échec | [`.../auth.service.ts:89`](../nestjs/B05-authentification/src/auth/auth.service.ts) | une ligne par échec |
| Réinitialisation après succès | [`.../auth.service.ts:93`](../nestjs/B05-authentification/src/auth/auth.service.ts) | le compteur repart à zéro |
| Validation de session | [`.../auth.service.ts:117`](../nestjs/B05-authentification/src/auth/auth.service.ts) | lecture de la session à chaque requête |
| Délai `Retry-After` | [`.../auth.service.ts:180`](../nestjs/B05-authentification/src/auth/auth.service.ts) | calcul du délai |
| Jeton de 32 octets | [`.../auth/infrastructure/generateur-jeton.ts:6`](../nestjs/B05-authentification/src/auth/infrastructure/generateur-jeton.ts) | 256 bits aléatoires |
| Cookie | [`.../auth/infrastructure/cookies.ts:54`](../nestjs/B05-authentification/src/auth/infrastructure/cookies.ts) | `HttpOnly`, `SameSite=Lax`, `Secure` en production |
| Table des sessions | [`.../base-de-donnees/entites/session-utilisateur.entity.ts:11`](../nestjs/B05-authentification/src/base-de-donnees/entites/session-utilisateur.entity.ts) | empreinte du jeton unique |
| Table des tentatives | [`.../base-de-donnees/entites/tentative-connexion.entity.ts:12`](../nestjs/B05-authentification/src/base-de-donnees/entites/tentative-connexion.entity.ts) | une ligne par échec, email haché |

Ce que B05 ne fait pas encore, et que l'exercice ajoute :

- la limite par adresse IP en plus de la limite par email ;
- le cache de session et son invalidation à la déconnexion ;
- la réinitialisation de mot de passe ;
- la seconde vérification ;
- la révocation de toutes les sessions ;
- la rotation de session à la connexion ;
- le nettoyage planifié des sessions et des tentatives anciennes ;
- la mesure du temps Argon2id sur le matériel réel.

Le lien avec B05 est volontairement précis : on ne prétend pas qu'un composant
existe s'il n'existe pas. Les manques sont écrits, pas cachés.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : authentifier un humain, garder une session révocable, résister
   au vol et aux essais en série, sans révéler l'existence d'un compte.
2. **Échelle** : 200 connexions/s au pic, 15 000 000 de sessions vivantes,
   20 000 validations/s. Avec 50 ms par vérification, 200 connexions/s coûtent
   environ 10 cœurs.
3. **Stockage** : 15 000 000 × 200 octets ≈ 3 Go, 6 Go avec index. Le jeton
   fait 32 octets, on stocke son empreinte SHA-256.
4. **Mot de passe** : Argon2id avec les paramètres de B05, sel aléatoire par
   compte, hash factice pour les emails inconnus.
5. **Session** : jeton opaque aléatoire, empreinte en base, cookie `HttpOnly`,
   `Secure`, `SameSite=Lax`, durée de 8 h, révocation immédiate.
6. **API** : `POST /v1/sessions`, `DELETE /v1/sessions`, `GET /v1/sessions/moi`,
   réinitialisation, MFA. Erreurs en `problem+json`, `429` avec `Retry-After`.
7. **Données** : comptes, sessions, tentatives, réinitialisations, méthodes MFA,
   audit. Contraintes d'unicité et index sur les dates.
8. **Limite** : par compte et par origine, appliquée avant le hachage. Le
   stockage des tentatives est purgé après la fenêtre utile.
9. **Sécurité** : réponses et temps identiques, CSRF, rotation de session,
   notification de réinitialisation, secrets hors du code, journal sans secret.
10. **Mesure** : latence, temps Argon2id, taux d'échec, sessions vivantes, taux
    de succès du cache, réinitialisations.

### 10.2 Ce qui distingue une bonne réponse

- Elle distingue **authentification** (qui es-tu ?) et **session** (comment le
  prouver à chaque requête ?).
- Elle explique la révocation, pas seulement la création du jeton.
- Elle traite l'énumération et le temps de réponse, pas seulement le message.
- Elle choisit une limite par compte **et** une limite par origine.
- Elle nomme le coût CPU du hachage.
- Elle dit ce qui se passe si le cache de session est en retard.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Stocker le mot de passe chiffré | hash Argon2id à sens unique |
| Stocker le jeton de session en clair | stocker une empreinte |
| JWT de 30 jours sans révocation | session serveur ou liste de révocation |
| Message « email inconnu » | message unique pour tous les échecs |
| Vérifier le mot de passe avant la limite | compter d'abord, hachage ensuite |
| Cookie sans `HttpOnly` | le jeton devient lisible par XSS |
| `SameSite=None` sans raison | préférer `Lax` ou `Strict` |
| Déconnexion qui efface seulement le cookie | supprimer la session en base |
| Réinitialisation avec un lien permanent | jeton court et usage unique |
| Limite par email seule | ajouter une limite par origine |
| Journaliser le cookie ou le mot de passe | journaliser un identifiant d'événement |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Session serveur ou JWT ?

**Réponse.** Je choisis selon le besoin de révocation. Une session serveur
stocke un identifiant opaque et permet de fermer un appareil immédiatement :
la déconnexion supprime la ligne, et la requête suivante est refusée. Un JWT
autoporteur évite une lecture à chaque requête, mais il reste valable jusqu'à
son expiration, sauf si j'ajoute une liste de révocation ou des jetons très
courts avec rafraîchissement. Pour une application de comptes, je préfère une
session serveur, avec un cache partagé pour la lecture. Si plusieurs services
doivent vérifier sans appeler la base, j'utilise un cache de session, pas un
JWT de longue durée.

### Question 2 — Comment empêches-tu de deviner si un email existe ?

**Réponse.** Je renvoie le même code et le même message pour un email inconnu,
un mot de passe faux et un compte suspendu. Je fais aussi attention au temps :
si le compte n'existe pas, je vérifie un hash factice pour dépenser un temps
comparable à une vraie vérification. Je limite les essais par compte et par
origine. Pour la réinitialisation, je réponds toujours `202` et j'envoie un
email seulement si le compte existe. Enfin, je ne mets pas de différence
visible dans les en-têtes ou dans la taille de la réponse.

### Question 3 — Que fais-tu si un cookie de session est volé ?

**Réponse.** D'abord, je peux révoquer la session côté serveur : la ligne est
supprimée ou marquée révoquée, et le cache est invalidé. Ensuite, je prévois
une rotation de session à chaque connexion et, si possible, à chaque changement
de privilège. Je limite la durée de vie et j'ajoute une détection d'usage
anormal, par exemple un changement d'appareil ou d'origine. Pour les comptes
sensibles, j'exige une seconde vérification. Enfin, je prévois une route
« fermer toutes mes sessions » et une notification à l'utilisateur. Le cookie
`HttpOnly` et `Secure` réduit le risque de vol, mais ne l'élimine pas.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| OWASP — Authentication Cheat Sheet | <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html> | règles de base d'une connexion |
| OWASP — Password Storage Cheat Sheet | <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html> | Argon2id et paramètres |
| OWASP — Session Management Cheat Sheet | <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html> | cookie, expiration, révocation |
| OWASP — CSRF Prevention Cheat Sheet | <https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html> | protéger les routes qui modifient l'état |
| OWASP — Credential Stuffing Prevention | <https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html> | listes de mots de passe volés |
| OWASP ASVS | <https://asvs.owasp.org/> | liste de vérification de sécurité |
| NIST SP 800-63B | <https://pages.nist.gov/800-63-4/sp800-63b.html> | authentification et gestion des secrets |
| RFC 9106 — Argon2 | <https://www.rfc-editor.org/rfc/rfc9106.html> | fonctionnement d'Argon2 |
| RFC 6265 — HTTP State Management | <https://www.rfc-editor.org/rfc/rfc6265.html> | cookies |
| RFC 9110 — HTTP Semantics | <https://www.rfc-editor.org/rfc/rfc9110.html> | codes `401`, `429` |
| RFC 9457 — Problem Details | <https://www.rfc-editor.org/rfc/rfc9457.html> | format d'erreur |
| MDN — Set-Cookie | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie> | attributs du cookie |
| W3C — Web Authentication Level 3 | <https://www.w3.org/TR/webauthn-3/> | clés physiques et passkeys |
| CWE-307 | <https://cwe.mitre.org/data/definitions/307.html> | essais d'authentification excessifs |
| PostgreSQL — Transaction Isolation | <https://www.postgresql.org/docs/current/transaction-iso.html> | deux créations simultanées |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [03 — Cache distribué](03-cache-distribue.md) · **Étape suivante :** [05 — Service de notifications](05-service-notifications.md)
<!-- parcours-nav-footer:end -->
