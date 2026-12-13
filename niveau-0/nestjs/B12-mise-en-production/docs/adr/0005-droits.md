# ADR-0005 — Deux rôles et propriété vérifiée dans le service

> **Date** : 6 décembre 2026.
> **Statut** : proposé, à valider par le décideur.
> **Contexte** : chapitre B10, après B09 (relations) et B05 (session serveur).

## 1. Contexte

B05 authentifie un compte et protège des routes avec `GardeSession`. Mais toute
session valide peut encore modifier n'importe quel matériel. Le projet a besoin
de deux niveaux :

- un compte ordinaire gère ses propres objets ;
- un administrateur peut intervenir sur tous les objets et consulter les
  comptes.

Le modèle initial de B02 autorisait trois rôles (`membre`, `moderateur`,
`admin`). Aucune règle métier n'utilise `moderateur`. Garder trois valeurs
complique la lecture sans apporter de droit réel.

## 2. Décision

1. **Deux rôles seulement** : `utilisateur` et `admin`. La migration `0006`
   convertit `membre` et `moderateur` en `utilisateur`, remplace la contrainte
   `CHECK` et change la valeur par défaut.
2. **Un décorateur `@Roles(...)` et une garde `GardeRoles`** lisent une
   métadonnée avec `Reflector`. `GardeRoles` s'exécute après `GardeSession`.
3. **La propriété est vérifiée dans le service**, avec une vue minimale
   `MaterielGestion { id, proprietaireId }`. Un administrateur passe outre ;
   un utilisateur ordinaire ne peut agir que sur ses lignes.
4. **Les refus sont des `403` RFC 9457** avec un type dédié
   `https://exemple.test/problem/acces-refuse`.
5. **La liste des comptes** `GET /utilisateurs` est réservée aux admins et ne
   renvoie jamais le hash du mot de passe.
6. **La suppression d'un matériel est logique** : `masque_le` reçoit la date,
   la ligne reste pour les emprunts passés.

## 3. Alternatives écartées

| Alternative | Pourquoi elle n'est pas retenue ici |
|---|---|
| Une bibliothèque de politiques externe | une dépendance de plus pour deux règles simples ; le cours montre d'abord le mécanisme NestJS |
| Vérifier la propriété dans le contrôleur | la règle serait dupliquée dès qu'un autre appelant arrive |
| Vérifier la propriété dans une garde | la garde devrait charger la ressource, puis le service la rechargerait ; le `404` arriverait avant le `403` |
| Garder `membre` et `moderateur` | aucun droit ne les distingue ; trois valeurs sans usage réel |
| Supprimer physiquement un matériel | casserait les références des emprunts passés |

## 4. Conséquences

- Le type `Role` et la contrainte SQL disent la même chose.
- Un oubli de `@Roles` sur une route d'administration la rendrait accessible à
  tout utilisateur connecté : la revue de code doit vérifier chaque route.
- Un `403` confirme l'existence de la ressource. C'est accepté pour ce projet ;
  un futur besoin de confidentialité pourra transformer certains `403` en
  `404`.
- `UtilisateursModule` et `AuthModule` se référencent mutuellement : les deux
  utilisent `forwardRef`. Une restructuration pourra supprimer ce cycle plus
  tard.
- Les décisions de conception restent inchangées : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM 1.1.4, TypeScript 6.0.3 et `synchronize: false`.

## 5. Références

- NestJS — Guards : <https://docs.nestjs.com/guards>.
- NestJS — Authorization : <https://docs.nestjs.com/security/authorization>.
- NestJS — Circular dependency :
  <https://docs.nestjs.com/fundamentals/circular-dependency>.
- OWASP — Authorization Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>.
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>.
