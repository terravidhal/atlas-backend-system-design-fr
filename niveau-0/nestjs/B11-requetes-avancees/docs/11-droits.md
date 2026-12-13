# Droits, rôles et propriété d'une ressource

> **Date** : 6 décembre 2026.
> **But** : comprendre la différence entre authentification et autorisation,
> puis appliquer deux règles simples : un rôle donne un niveau d'accès, la
> propriété donne un droit sur une ligne précise.

## 1. Authentification et autorisation

L'**authentification** répond à « qui es-tu ? ». B05 s'en charge : un mot de
passe vérifié, une session serveur, un cookie `HttpOnly`.

L'**autorisation** répond à « as-tu le droit de faire cette action ? ». B10
s'en charge. Une session valide ne suffit pas : un utilisateur connecté ne doit
pas modifier le matériel d'un autre.

| Situation | Code HTTP | Pourquoi |
|---|---|---|
| Pas de cookie, session expirée, jeton inconnu | `401` | Il faut s'authentifier. Se reconnecter peut changer la réponse. |
| Session valide, rôle insuffisant | `403` | La personne est connue, mais son rôle ne permet pas l'action. |
| Session valide, pas propriétaire de la ressource | `403` | La personne est connue, mais la ressource ne lui appartient pas. |
| Ressource absente | `404` | Il n'y a rien à modifier ou à lire. |

Le `401` et le `403` ne racontent pas la même chose. Un client qui reçoit `401`
peut proposer une connexion ; un client qui reçoit `403` doit afficher un refus,
pas redemander un mot de passe.

## 2. Deux rôles

Le projet B garde volontairement peu de rôles :

| Rôle | Droits |
|---|---|
| `utilisateur` | publier un matériel, modifier ou retirer **ses** matériels, lire le catalogue |
| `admin` | les mêmes actions, plus la modification et le retrait des matériels de tous les comptes, et la liste des comptes |

Un rôle est une propriété du compte, stockée dans `utilisateur.role`. La
migration `0006` remplace l'ancienne liste (`membre`, `moderateur`, `admin`)
par deux valeurs et convertit les lignes existantes. Le type TypeScript
`Role` reprend la même liste : une faute de frappe se voit à la compilation.

Le rôle ne doit pas être accepté depuis le corps d'une requête. `POST
/utilisateurs` ignore un champ `role` grâce à la validation stricte du DTO :
un client ne choisit pas son propre rôle.

## 3. Une garde qui lit une métadonnée

NestJS exécute les gardes **avant** le contrôleur. Une garde peut donc refuser
la requête sans exécuter la moindre règle métier.

`GardeSession` (B05) vérifie le cookie et pose `requete.sessionActive`.
`GardeRoles` (B10) lit la métadonnée posée par `@Roles('admin')` et compare le
rôle de la session.

```ts
@Get()
@UseGuards(GardeSession, GardeRoles)
@Roles('admin')
lister(@Query() pagination: ListerUtilisateursDto) {
  // ...
}
```

L'ordre de `@UseGuards` compte : `GardeSession` d'abord, `GardeRoles` ensuite,
car la seconde a besoin de la session remplie par la première.

Le décorateur ne fait pas le contrôle. Il attache une métadonnée :

```ts
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
```

La garde la relit avec `Reflector` :

```ts
const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
  contexte.getHandler(),
  contexte.getClass(),
]);
```

`getAllAndOverride` privilégie la méthode sur la classe. Une route peut donc
être plus précise que son contrôleur.

## 4. Propriété d'une ressource

Un rôle dit « quel niveau », la propriété dit « quelle ligne ». Un utilisateur
ordinaire ne peut modifier que les matériels dont `proprietaire_id` vaut son
identifiant. Un administrateur passe outre.

La vérification est faite **dans le service**, après avoir chargé le minimum :

```ts
const materiel = await this.depot.trouverPourGestion(id);

if (!materiel) {
  throw new NotFoundException(/* ... */);
}

if (utilisateur.role !== 'admin' &&
    materiel.proprietaireId !== utilisateur.id) {
  throw accesRefuse('Seul le propriétaire ... peut effectuer cette action.');
}
```

Trois raisons de la mettre dans le service :

1. tous les appelants passent par la même règle (contrôleur, futur travailleur
   de file, script) ;
2. le contrôleur reste mince ;
3. le test unitaire peut vérifier la règle sans HTTP ni base.

Le dépôt ne reçoit qu'une vue minimale `MaterielGestion { id, proprietaireId }`.
Il n'a pas besoin du nom, des catégories ni du hash pour décider.

## 5. Le refus 403 au format RFC 9457

Le filtre global de B04 transforme toute `HttpException` en
`application/problem+json`. B10 ajoute un type dédié :

```json
{
  "type": "https://exemple.test/problem/acces-refuse",
  "title": "Accès refusé",
  "status": 403,
  "detail": "Seul le propriétaire de ce matériel ou un administrateur peut effectuer cette action.",
  "instance": "/materiels/42"
}
```

`instance` est le chemin réel de la requête. Le client peut traiter toutes les
erreurs avec le même code : `title`, `status`, `detail` et `instance` sont
toujours présents. Le détail ne révèle ni le hash, ni l'email, ni l'existence
d'un compte.

## 6. Pourquoi un `404` avant un `403` ?

Quand la ressource n'existe pas, le service renvoie `404`. Quand elle existe
mais appartient à quelqu'un d'autre, il renvoie `403`.

Certains systèmes préfèrent renvoyer `404` dans les deux cas pour ne pas
confirmer l'existence d'une ressource. C'est un compromis : ici, les
identifiants ne sont pas secrets et un `403` explicite aide le client. La règle
est écrite et testée ; elle pourra changer si le besoin de confidentialité
augmente.

## 7. Suppression logique

`DELETE /materiels/:id` ne supprime pas la ligne. Il remplit `masque_le` avec
la date du jour. Le catalogue public filtre déjà `masque_le IS NULL` depuis
B09. Les emprunts passés gardent donc une référence valide.

Le contrôleur répond `204`, sans corps. Une lecture suivante renvoie `404`.

## 8. Lister les comptes

`GET /utilisateurs` est réservé aux administrateurs. Deux gardes s'appliquent :
session puis rôle. La réponse est paginée et ne contient que `UtilisateurVue`,
jamais `motDePasseHash`.

```json
{
  "donnees": {
    "elements": [
      { "id": 1, "email": "camille@exemple.test", "role": "utilisateur" }
    ],
    "pagination": { "page": 1, "taille": 10, "total": 2, "nombre_pages": 1 }
  },
  "meta": { "chemin": "/utilisateurs", "methode": "GET" }
}
```

## 9. Tester les refus

Un test de droits doit prouver **le refus**, pas seulement le succès :

- sans session : `401` ;
- avec une session de rôle insuffisant : `403` et `application/problem+json` ;
- avec une session valide mais pas propriétaire : `403` ;
- avec le propriétaire : succès ;
- avec un administrateur : succès sur la ressource d'un autre ;
- après un refus, la donnée n'a pas changé en base.

Les tests unitaires couvrent la garde et le service avec des doublures. Les
tests d'intégration rejouent les mêmes cas contre un vrai PostgreSQL, avec de
vraies sessions et de vraies requêtes HTTP.

## 10. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `403` alors que l'utilisateur est propriétaire | identifiants comparés en texte et en nombre | convertir les `bigint` à la frontière du dépôt |
| `401` au lieu de `403` | `GardeRoles` s'exécute avant `GardeSession` | mettre `GardeSession` en premier dans `@UseGuards` |
| Toutes les routes renvoient `403` | métadonnée lue sur la mauvaise cible | vérifier `ROLES_KEY` et `getAllAndOverride` |
| `Nest can't resolve dependencies of GardeSession` | module qui utilise la garde n'importe pas `AuthModule` | importer `AuthModule` ou utiliser `forwardRef` |
| `GET /materiels/mes` renvoie `400` | route statique déclarée après `:id` | déclarer la route statique avant la route paramétrée |
| Un utilisateur modifie le matériel d'un autre | contrôle uniquement dans le contrôleur ou absent | vérifier la propriété dans le service |
| Le rôle `membre` viole la contrainte | migration `0006` non appliquée | `npm run migration:run` |
| La liste des comptes contient le hash | dépôt renvoie l'entité complète | renvoyer `UtilisateurVue` puis `UtilisateurReponse` |

## 11. Sources

Consultées le 6 décembre 2026.

- NestJS — Guards : <https://docs.nestjs.com/guards> — gardes, métadonnées,
  `Reflector` et rôles.
- NestJS — Authorization : <https://docs.nestjs.com/security/authorization> —
  politiques, refus `401` et `403`, vérification ligne par ligne.
- NestJS — Circular dependency :
  <https://docs.nestjs.com/fundamentals/circular-dependency> — `forwardRef`
  entre modules.
- OWASP — Authorization Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html>
  — moindre privilège, refus par défaut, tests des règles.
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/> — exigences de contrôle d'accès.
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html> — format des erreurs.
- MDN — 403 Forbidden :
  <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/403> —
  différence entre `401` et `403`.
- PostgreSQL 18 — `ALTER TABLE` :
  <https://www.postgresql.org/docs/18/sql-altertable.html> — ajout et
  remplacement d'une contrainte `CHECK`.
- TypeORM — Relations : <https://typeorm.io/docs/relations/relations> — relecture
  du chargement et des colonnes de relation.

Les explications et le code sont originaux. Aucun cours payant n'est utilisé.
