# Authentification de zéro — mot de passe, session et garde

> **Date** : 5 décembre 2026.
> **But** : expliquer comment une API vérifie un mot de passe, ouvre une
> session, protège une route et ferme la session, sans Passport et sans jeton
> JWT. Toutes les décisions sont proposées, à valider par le décideur.

## 1. S'authentifier n'est pas autoriser

Deux questions different souvent :

- **Authentification** : « qui es-tu ? ». On vérifie un email et un mot de
  passe, puis on ouvre une session.
- **Autorisation** : « as-tu le droit ? ». On vérifie un rôle ou une
  propriété. Ce sujet arrive en B10.

B05 traite la première question. Une route protégée répond seulement si une
session valide accompagne la requête. Le rôle et les droits restent pour plus
tard.

```mermaid
flowchart LR
    A["Inscription<br/>B03"] --> B["Connexion<br/>email + mot de passe"]
    B --> C{"Mot de passe<br/>correct ?"}
    C -->|non| D["401<br/>message générique"]
    C -->|oui| E["Créer une session<br/>en base"]
    E --> F["Cookie HttpOnly<br/>avec le jeton"]
    F --> G["Route protégée<br/>garde NestJS"]
    G --> H["Déconnexion<br/>supprimer la session"]
```

## 2. Vérifier le mot de passe

À l'inscription, B03 a stocké une empreinte Argon2id. À la connexion, on ne
« déchiffre » rien : on recalcule l'empreinte du mot de passe fourni avec le
même sel et les mêmes paramètres, puis on compare.

Le paquet `argon2` expose `verify`. Le code traite une empreinte illisible
comme un simple échec, pas comme une panne serveur.

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant A as AuthService
    participant U as DepotUtilisateur
    participant H as HacheurArgon2
    participant S as DepotSession

    C->>A: POST /sessions { email, mot_de_passe }
    A->>A: normaliser l'email
    A->>A: compter les échecs récents
    alt trop d'échecs
        A-->>C: 429 Trop de tentatives
    else sous le seuil
        A->>U: trouverDetailParEmail(email)
        alt compte inconnu
            A->>H: verifierFactice(mot_de_passe)
        else compte connu
            A->>H: verifier(hash, mot_de_passe)
        end
        alt échec ou compte suspendu
            A->>A: enregistrer un échec
            A-->>C: 401 Identifiants invalides
        else succès
            A->>S: creer(utilisateur_id, hash du jeton, expiration)
            A-->>C: 201 + Set-Cookie
        end
    end
```

### Pourquoi une empreinte factice pour un email inconnu

Si l'API répondait immédiatement pour un email inconnu et lentement pour un
email connu, un attaquant pourrait deviner l'existence d'un compte en mesurant
le temps. On vérifie donc un mot de passe contre une empreinte factice, calculée
une seule fois par processus. Le coût ressemble à une vraie vérification.

Ce n'est pas une protection parfaite : la latence réseau varie. C'est une
barrière de plus, pas la seule.

## 3. Session serveur ou jeton JWT

Deux grandes familles existent.

| Critère | Session serveur (choix de B05) | Jeton JWT autoporteur |
|---|---|---|
| Où vit l'état | en base ou dans un cache serveur | dans le jeton lui-même |
| Révocation immédiate | oui : on supprime la ligne | non : il faut une liste de révocation ou une courte durée |
| Déconnexion | supprime la session | supprime le jeton côté client, pas côté serveur |
| Taille | petit identifiant opaque | plus gros, contient des droits |
| Fuite du jeton | révocable en un appel | utilisable jusqu'à expiration |
| Passage à l'échelle | nécessite un stockage partagé | sans état, plus simple à répartir |
| Risque principal | vol de cookie, CSRF | vol de jeton, mauvaise vérification de signature |

B05 choisit la **session serveur** pour une raison pédagogique et concrète : on
peut expliquer la révocation, la déconnexion et l'expiration avec une simple
table PostgreSQL. Pour ce projet, la révocation immédiate compte plus que le
passage à l'échelle sans état.

JWT n'est pas mauvais. C'est un autre compromis. Si le projet devait servir des
millions de requêtes réparties sur plusieurs machines sans cache partagé, un
jeton court avec rotation de refresh token serait plus adapté. Le choix devrait
alors être écrit dans un nouvel ADR.

```mermaid
flowchart TD
    A["Besoin : se connecter"] --> B{"Révocation immédiate<br/>indispensable ?"}
    B -->|oui| C["Session serveur<br/>choix B05"]
    B -->|non| D{"Plusieurs services<br/>sans stockage partagé ?"}
    D -->|oui| E["Jeton court<br/>+ refresh token"]
    D -->|non| C
```

### Ce que dit l'OWASP

L'OWASP Session Management Cheat Sheet recommande notamment :

- un identifiant de session à forte entropie, au moins 128 bits ;
- un cookie `HttpOnly`, `Secure` en production et `SameSite` adapté ;
- une expiration, une invalidation à la déconnexion et un nouvel identifiant à
  la connexion (pas de fixation de session) ;
- jamais d'identifiant de session dans une URL.

L'OWASP ASVS 5.0.0 regroupe ces règles dans les chapitres **V2
(Authentication)** et **V3 (Session Management)**. Ce chapitre cite ces deux
chapitres sans inventer de numéro de clause précis.

## 4. Le jeton et le cookie

Le jeton est une valeur aléatoire de **256 bits**, produite par
`crypto.randomBytes(32)` et encodée en `base64url`. Il est remis au client dans
un cookie nommé `session`.

La base ne stocke **pas** le jeton en clair : elle stocke son empreinte
SHA-256. Si la base est copiée, l'attaquant ne peut pas rejouer les jetons. Un
hash SHA-256 suffit ici : le jeton est déjà aléatoire et de haute entropie,
contrairement à un mot de passe.

```mermaid
flowchart LR
    A["randomBytes(32)"] --> B["Jeton en clair<br/>dans le cookie"]
    A --> C["SHA-256"]
    C --> D["jeton_hash<br/>en base"]
    B --> E["Le navigateur le renvoie"]
    E --> F["La garde recalcule SHA-256"]
    F --> D
```

### Les attributs du cookie

| Attribut | Valeur B05 | Pourquoi |
|---|---|---|
| `HttpOnly` | oui | JavaScript ne peut pas lire le jeton ; une faille XSS ne suffit pas à le voler |
| `Secure` | oui en production | le cookie ne circule que sur HTTPS |
| `SameSite` | `Lax` | le cookie n'accompagne pas une requête POST venue d'un autre site |
| `Path` | `/` | le cookie sert toutes les routes de l'API |
| `Expires` | date de fin de session | le navigateur oublie le cookie après expiration |

`SameSite=Lax` réduit le risque de CSRF, mais ne le supprime pas pour tous les
navigateurs et tous les cas. Une application qui accepte des formulaires
inter-sites doit ajouter un jeton CSRF ou exiger un en-tête personnalisé. B05 ne
le fait pas encore et le dit clairement.

## 5. La garde NestJS

Une garde (`CanActivate`) décide si une route peut s'exécuter. Elle s'exécute
avant le contrôleur.

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant G as GardeSession
    participant A as AuthService
    participant S as DepotSession
    participant U as DepotUtilisateur
    participant CT as AuthController

    C->>G: GET /sessions/moi + cookie
    G->>G: lireCookie("session")
    alt cookie absent
        G-->>C: 401 Authentification requise
    else cookie présent
        G->>A: validerSession(jeton)
        A->>S: trouverParJetonHash(SHA-256(jeton))
        alt session absente ou expirée
            A-->>G: null
            G-->>C: 401 Authentification requise
        else session valide
            A->>U: trouverVueParId(utilisateur_id)
            U-->>A: utilisateur public
            A-->>G: SessionActive
            G->>G: requete.sessionActive = session
            G->>CT: la route s'exécute
            CT-->>C: 200 + données
        end
    end
```

Points importants :

- la garde ne vérifie pas le rôle : c'est B10 ;
- elle recharge l'utilisateur pour qu'une suspension prenne effet tout de suite ;
- elle supprime une session expirée au passage ;
- elle ne lit jamais le jeton en clair dans la base.

## 6. La déconnexion

`DELETE /sessions` supprime la ligne de session, puis efface le cookie. Le même
jeton ne fonctionne plus, même si quelqu'un l'a copié avant la déconnexion.

Une déconnexion qui ne ferait qu'effacer le cookie côté navigateur ne serait pas
une vraie déconnexion : un jeton volé resterait valide jusqu'à expiration.

## 7. Limiter les essais de connexion

Sans limite, un attaquant peut essayer des milliers de mots de passe. B05
applique une limite simple :

- fenêtre de **15 minutes** ;
- au plus **5 échecs** pour un même email normalisé ;
- au-delà, réponse `429` avec un champ d'extension
  `retry_after_secondes`.

La clé de comptage est une empreinte SHA-256 de l'email, pas l'email en clair.
Ainsi, la table des tentatives ne révèle pas quels emails ont été essayés.

```mermaid
flowchart TD
    A["Tentative de connexion"] --> B["Compter les échecs<br/>des 15 dernières minutes"]
    B --> C{"5 échecs ou plus ?"}
    C -->|oui| D["429 Trop de tentatives"]
    C -->|non| E["Vérifier le mot de passe"]
    E --> F{"Correct ?"}
    F -->|non| G["Enregistrer un échec<br/>401 générique"]
    F -->|oui| H["Effacer les échecs<br/>créer la session"]
```

Limites connues :

- le comptage se fait par email, pas par adresse IP. Un attaquant qui change
  d'email n'est pas ralenti. En production, on ajoute une limite par IP ou par
  empreinte de client au niveau d'un reverse proxy ;
- deux requêtes simultanées peuvent passer juste sous le seuil. Une
  production utiliserait un compteur atomique dans un cache partagé ;
- aucun nettoyage automatique des vieilles lignes n'est fait. Une tâche
  planifiée pourra s'en charger plus tard.

## 8. Ne pas révéler si l'email existe

Tous les échecs de connexion renvoient le même `401` :

```json
{
  "type": "https://exemple.test/problem/identifiants-invalides",
  "title": "Identifiants invalides",
  "status": 401,
  "detail": "Email ou mot de passe incorrect.",
  "instance": "/sessions"
}
```

Le texte ne dit jamais « cet email n'existe pas » ni « ce mot de passe est
faux ». Un compte suspendu reçoit le même message. Le temps de réponse est
égalisé par une vérification factice.

C'est une règle de l'OWASP Authentication Cheat Sheet : les messages d'erreur
d'authentification doivent être génériques.

## 9. Ce que B05 ne fait pas encore

- pas de réinitialisation de mot de passe ;
- pas de vérification d'email par lien ;
- pas de second facteur (MFA) ;
- pas de rotation du jeton à chaque requête ;
- pas de jeton CSRF pour les formulaires inter-sites ;
- pas de limite par adresse IP ;
- pas de nettoyage planifié des sessions expirées ;
- pas de droits par rôle (B10).

Ces sujets ne sont pas oubliés : ils sont hors du périmètre de ce chapitre.

## 10. Erreurs à éviter

| Erreur | Pourquoi c'est dangereux |
|---|---|
| stocker le jeton en clair | une copie de la base donne des sessions utilisables |
| mettre le jeton dans l'URL | il finit dans les journaux, l'historique et les référents |
| cookie sans `HttpOnly` | une faille XSS peut lire le jeton |
| cookie `Secure` absent en production | le jeton circule en clair sur le réseau |
| message « email inconnu » | permet d'énumérer les comptes |
| session jamais supprimée à la déconnexion | un jeton volé reste valide |
| durée de session infinie | un vol de cookie devient permanent |
| identifiant de session réutilisé après connexion | risque de fixation de session |
| comparer les mots de passe avec `===` | ne vérifie pas l'empreinte Argon2id |
| journaliser le corps de `/sessions` | le mot de passe se retrouve dans les logs |

## 11. Sources

Consultées le 5 décembre 2026.

- NestJS — Guards : <https://docs.nestjs.com/guards>
- NestJS — Cookies : <https://docs.nestjs.com/techniques/cookies>
- NestJS — Authentication (présentation générale, sans Passport) :
  <https://docs.nestjs.com/security/authentication>
- OWASP — Session Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>
- OWASP — Authentication Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
- OWASP — Cross-Site Request Forgery Prevention Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 (chapitres V2 et V3) : <https://asvs.owasp.org/>
- NIST SP 800-63B-4 — Digital Identity Guidelines :
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>
- MDN — `Set-Cookie` :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie>
- Node.js — `crypto` :
  <https://nodejs.org/api/crypto.html>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- TypeORM — site officiel (entités et décorateurs) : <https://typeorm.io/>
