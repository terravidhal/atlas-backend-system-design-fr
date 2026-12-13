# ADR-0002 — Authentification : session serveur ou jeton JWT

- **Statut** : proposé, à valider par le décideur
- **Date** : 2026-12-05
- **Décideurs** : toi
- **Remplacé par** : aucun
- **Reprise de** : aucun

## Contexte

Le projet B doit authentifier des personnes avec un email et un mot de passe.
Après la connexion, chaque requête protégée doit pouvoir identifier l'auteur.

Deux approches sont réalistes :

1. **session serveur** : un identifiant opaque, stocké en base, envoyé dans un
   cookie ;
2. **jeton JWT** : un jeton signé, autoporteur, vérifié sans lecture en base.

Le choix doit être écrit une fois, puis respecté par les chapitres suivants. Il
ne doit pas dépendre de la mode.

## Décision

Utiliser une **session serveur** avec un **jeton opaque de 256 bits**.

- Le jeton est remis dans un cookie `HttpOnly`, `SameSite=Lax`, `Secure` en
  production, avec une expiration de huit heures.
- La base stocke seulement l'empreinte SHA-256 du jeton.
- Une garde NestJS recharge la session et l'utilisateur à chaque requête
  protégée.
- La déconnexion supprime la ligne de session.
- La limitation des essais est elle aussi stockée en base.

Ce choix est **proposé, à valider par le décideur**. Il pourra être remplacé par un
nouvel ADR si le projet change de contraintes.

## Alternatives considérées

### 1. JWT autoporteur — non retenu pour B05

**Points forts**

- aucun état serveur : plusieurs instances peuvent vérifier la signature ;
- adapté à des services indépendants et à un fort volume ;
- peut transporter des droits dans des champs signés.

**Pourquoi il n'est pas retenu**

- la révocation immédiate demande une liste de révocation ou des jetons très
  courts avec refresh token ;
- une déconnexion ne supprime pas le jeton côté serveur ;
- la vérification de signature et la gestion des clés sont des notions
  supplémentaires pour un débutant ;
- un jeton mal stocké côté navigateur peut être volé plus facilement qu'un
  cookie `HttpOnly`.

### 2. Passport et `@nestjs/passport` — non retenu pour B05

**Points forts**

- stratégies standardisées, documentation riche ;
- intégration simple de fournisseurs externes.

**Pourquoi il n'est pas retenu**

- le chapitre veut montrer le mécanisme de zéro : lire un cookie, vérifier un
  mot de passe, ouvrir une session ;
- Passport ajoute une couche d'abstraction avant que l'élève ait vu le
  mécanisme ;
- un chapitre ultérieur pourra l'introduire comme outil, une fois le
  fonctionnement compris.

## Conséquences

### Positives

- révocation immédiate et déconnexion réelle ;
- un seul concept de stockage : une table PostgreSQL ;
- le jeton en base n'est pas réutilisable s'il est copié ;
- le code reste lisible sans dépendance d'authentification.

### Négatives

- la session dépend d'un stockage partagé pour fonctionner sur plusieurs
  instances ;
- chaque requête protégée fait une lecture supplémentaire ;
- il faut nettoyer les sessions expirées ;
- le cookie impose de comprendre `HttpOnly`, `Secure` et `SameSite`.

### Actions

1. B05 ajoute une migration pour `session_utilisateur` et
   `tentative_connexion`.
2. B05 ajoute une garde exportée par `AuthModule`.
3. Les chapitres suivants réutilisent la garde pour protéger leurs routes.
4. Un changement de mécanisme passera par un nouvel ADR.

## Références

Consultées le 5 décembre 2026.

- OWASP — Session Management Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html>
- OWASP — Authentication Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- NestJS — Guards : <https://docs.nestjs.com/guards>
- NestJS — Authentication : <https://docs.nestjs.com/security/authentication>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
