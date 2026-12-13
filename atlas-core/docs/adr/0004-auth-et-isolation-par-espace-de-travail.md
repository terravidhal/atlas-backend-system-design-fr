# ADR-0004 — Argon2id, JWT court et isolation par workspace

- **Statut** : accepté
- **Date** : 2026-12-08
- **Décideur** : toi
- **Remplacé par** : —

## Contexte

Jusqu'à la semaine 4, l'API était publique : les tâches n'avaient ni compte ni
tenant. Avant d'ouvrir l'API, il faut des comptes, des sessions et une garantie
qu'un utilisateur ne lit pas les données d'un autre. La machine de labo est partagée et
l'application reste un monolithe modulaire.

## Décision

1. **Mots de passe** : Argon2id via `node:crypto` (Node 24.7+), paramètres
   OWASP par défaut (`m=19456`, `t=2`, `p=1`), sel aléatoire, encodage PHC.
2. **Sessions** : JWT d'accès HS256 de 15 minutes, plus un refresh **opaque**
   de 256 bits stocké en SHA-256. Chaque refresh tourne dans une famille ;
   réutiliser un jeton révoqué révoque toute la famille.
3. **Isolation** : un workspace est le tenant. Une adhésion (`owner`/`member`)
   est vérifiée par `WorkspaceAccessGuard` sur chaque route à `:workspaceId`.
   Le dépôt SQL filtre aussi par `workspace_id`.
4. **Refus** : `401` sans jeton, `404` pour un non-membre, `403` pour un membre
   sans le rôle requis.

## Alternatives considérées

1. **bcrypt** — solide, mais Argon2id est le choix OWASP actuel et le module
   natif de Node évite une dépendance compilée supplémentaire.
2. **JWT de longue durée** — rejeté : un jeton volé resterait valide des jours
   et ne serait pas révocable sans liste noire.
3. **Session en cookie** — possible, mais l'API est consommée par des clients
   HTTP ; un jeton Bearer est plus simple ici. Si un cookie arrive, la protection
   CSRF devient obligatoire.
4. **Rôle global plutôt que par workspace** — rejeté : un utilisateur peut être
   propriétaire d'un workspace et simple membre d'un autre.

## Conséquences

- **Positives** : comptes et isolation prouvés par des tests ; coût du hachage
  mesuré (~35–41 ms) ; sessions révocables ; aucune dépendance native tierce.
- **Négatives** : Node 24.7+ requis ; un jeton d'accès reste valide jusqu'à
  15 minutes après une déconnexion ; le login coûte un hash Argon2id ; les
  refresh expirés ne sont pas encore nettoyés.
- **Conditions de retrait** : changer d'algorithme ou de format seulement via un
  nouvel ADR, avec une mesure et une migration des hashes/jetons.
