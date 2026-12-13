# Choix techniques — Prêt de matériel entre voisins

> **Statut** : propositions, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Règle** : un choix technique se justifie par une contrainte du projet, pas
> par la mode. Chaque refus a une condition de réévaluation.

## 1. Décisions proposées

| Sujet | Choix proposé | Raison | Statut |
|---|---|---|---|
| Runtime | Node.js 26 LTS (fenêtre 22.22.3+, 24.15+) | LTS, compatible NestJS 12 | proposé, à valider par le décideur |
| Framework | NestJS 12 | modules, injection de dépendances, documentation officielle | proposé, à valider par le décideur |
| Style d'API | REST + OpenAPI 3.1 | contrat lisible, testable, outillage courant | proposé, à valider par le décideur |
| Erreurs | RFC 9457 (`application/problem+json`) | format stable entre toutes les routes | proposé, à valider par le décideur |
| Base | PostgreSQL 18.7 | contraintes fortes, transactions, jointures | proposé, à valider par le décideur |
| ORM | TypeORM 1.1.4 + `@nestjs/typeorm` 12.0.3 | intégration Nest officielle, migrations explicites | accepté (validé pour ce parcours, ADR-0001) |
| Migrations | CLI TypeORM, `synchronize: false` | schéma versionné et reproductible | proposé, à valider par le décideur |
| Authentification | session côté serveur + cookie `HttpOnly`, `Secure`, `SameSite` | révocation simple, pas de jeton lisible côté client | proposé, à valider par le décideur |
| Mots de passe | Argon2id | recommandation OWASP et NIST | proposé, à valider par le décideur |
| PostgreSQL local | Docker Compose si Docker est accessible, sinon `embedded-postgres` | même version en local et en CI, ou zéro dépendance système | proposé, à valider par le décideur |
| Architecture | monolithe modulaire sur une machine | petite équipe, transactions locales, coût faible | proposé, à valider par le décideur (ADR-0002) |
| Hébergement | une machine + sauvegarde externe | budget limité, charge inconnue | proposé, à valider par le décideur |
| Observabilité | logs JSON, métriques et traces plus tard | mesurer avant d'ajouter des briques | proposé, à valider par le décideur |
| Tests | Vitest + supertest, PostgreSQL réel en intégration | prouver le contrat et les contraintes | proposé, à valider par le décideur |

## 2. Architecture proposée

```mermaid
flowchart LR
    U["Clients HTTP"] -->|"HTTPS"| RP["Reverse proxy TLS"]
    RP --> API["Monolithe modulaire NestJS"]
    API --> DB[("PostgreSQL")]
    DB --> BKP[("Sauvegarde externe")]

    subgraph API["API NestJS"]
        ID["identite"]
        CAT["catalogue"]
        EMP["emprunt"]
        MOD["moderation"]
        NOT["notifications"]
    end
```

Modules prévus :

| Module | Responsabilité | Ne fait pas |
|---|---|---|
| `identite` | comptes, connexion, rôles | lire les emprunts d'un autre module |
| `catalogue` | matériels, visibilité | décider d'un prêt |
| `emprunt` | demandes, acceptation, retour | gérer les mots de passe |
| `moderation` | suspension, masquage, journal | modifier un emprunt |
| `notifications` | messages à envoyer | stocker les données métier |

Règle : un module ne lit pas les tables d'un autre module. Il appelle une
interface ou réagit à un événement. Cette règle sera appliquée à partir du
chapitre B03.

## 3. Ce qui est vrai dans B01

- Le squelette démarre avec `npm ci && npm run start:dev`.
- La route `GET /sante` répond `{"statut":"ok"}`.
- Les tests unitaires et e2e de la santé passent.
- Le dossier de conception est écrit : exigences, modèle, routes, choix.
- **Il n'y a ni base branchée, ni ORM installé, ni authentification.** C'est
  volontaire : B01 conçoit, B02 branche la base.

## 4. Ce que B02 ajoutera

1. `typeorm@1.1.4`, `@nestjs/typeorm@12.0.3`, `pg@8.23.1` et `tsx@4.23.15`.
2. Une configuration de base de données validée au démarrage.
3. Les migrations `0001` et `0002` décrites dans
   [`02-modele-donnees.md`](02-modele-donnees.md).
4. Un premier dépôt derrière une interface, testé avec une vraie base.

## 5. Ce que l'on refuse au démarrage

| Refus | Pourquoi | Condition de réévaluation |
|---|---|---|
| Microservices | transactions distribuées et exploitation non justifiées | une mesure ou une contrainte d'équipe |
| Kubernetes | surdimensionné pour un seul service | plusieurs services et un besoin réel |
| Multi-région | aucun besoin de latence géographique prouvé | utilisateurs répartis et mesure |
| Cache Redis | pas de lecture répétée mesurée | une lecture chaude et un goulot mesuré |
| Base document ou graphe | données reliées et transactionnelles | un besoin de parcours ou de schéma libre |
| Recherche sémantique | besoin non prouvé | un besoin utilisateur documenté |

## 6. Sécurité dès la conception

La cible proposée est **ASVS niveau 2**, à valider par le décideur. Les points déjà
prévus :

- mots de passe hachés avec Argon2id, jamais stockés en clair ;
- session côté serveur, cookie `HttpOnly`, `Secure`, `SameSite` ;
- limitation des tentatives de connexion ;
- autorisation objet par objet : un utilisateur ne lit que ses emprunts ;
- validation de toutes les entrées avec des DTO ;
- requêtes SQL paramétrées, pas de concaténation ;
- erreurs génériques côté client, détail dans les logs internes ;
- secrets hors du dépôt ;
- journal d'audit pour les actions de modération.

Les contrôles seront testés au fil des chapitres B03 à B10. La liste de
vérification de référence est l'OWASP ASVS 5.0.0.

## 7. Tests prévus

| Niveau | Ce qu'on teste | Outil | Chapitre |
|---|---|---|---|
| Unitaire | contrôleurs, invariants | Vitest | B01, B06 |
| Intégration | dépôts, contraintes SQL | Vitest + PostgreSQL réel | B07 |
| E2E | routes, validation, erreurs | supertest | B01 à B10 |
| Sécurité | accès croisé, rôle, entrées | tests | B10 |
| Charge | lecture et écriture | k6 | atlas N0 |

## 8. Sources

- NestJS — First steps : <https://docs.nestjs.com/first-steps>.
- NestJS — Database : <https://docs.nestjs.com/techniques/database>.
- NestJS — Testing : <https://docs.nestjs.com/fundamentals/testing>.
- TypeORM — documentation : <https://typeorm.io/>.
- TypeORM — migrations : <https://typeorm.io/docs/migrations/setup/>.
- `@nestjs/typeorm` : <https://github.com/nestjs/typeorm>.
- PostgreSQL — documentation : <https://www.postgresql.org/docs/>.
- PostgreSQL — versions supportées :
  <https://www.postgresql.org/support/versioning/>.
- OpenAPI Specification 3.1.0 :
  <https://spec.openapis.org/oas/v3.1.0.html>.
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>.
- OWASP Password Storage Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>.
- NIST SP 800-63B-4 :
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>.
- Martin Fowler — Monolith First :
  <https://martinfowler.com/bliki/MonolithFirst.html>.
- The Twelve-Factor App : <https://12factor.net/>.
- Google SRE Book : <https://sre.google/sre-book/table-of-contents/>.
