# Réponses, erreurs et pagination

> **Date** : 5 décembre 2026.
> **But** : expliquer comment une API NestJS met en forme ses réponses, cache
> les champs sensibles, renvoie toujours une erreur lisible et pagine une liste.

## 1. Le problème

Une API qui répond parfois `{ "id": 4 }`, parfois `[{ "id": 4 }]`, parfois un
texte, oblige chaque client à écrire un cas particulier. Une erreur en français,
une autre en anglais, un `409` en texte et un `400` en objet rendent le
traitement encore plus fragile.

B04 fixe trois règles :

1. une réponse réussie a **toujours** la même enveloppe ;
2. une erreur a **toujours** le même format, décrit par la RFC 9457 ;
3. un champ ajouté par erreur dans un objet ne sort **jamais** par accident.

## 2. L'enveloppe de réponse

```json
{
  "donnees": { "id": 4, "nom": "Camille" },
  "meta": {
    "chemin": "/utilisateurs/4",
    "methode": "GET",
    "horodatage": "2026-12-05T10:00:00.000Z"
  }
}
```

- `donnees` contient ce que le contrôleur renvoie ;
- `meta` contient des informations sur la requête, pas sur la donnée métier.

Une liste paginée garde la même enveloppe :

```json
{
  "donnees": {
    "elements": [{ "id": 1, "nom": "Perceuse" }],
    "pagination": {
      "page": 1,
      "taille": 10,
      "total": 3,
      "nombre_pages": 1
    }
  },
  "meta": { "chemin": "/materiels", "methode": "GET", "horodatage": "..." }
}
```

```mermaid
flowchart LR
    A["Contrôleur<br/>renvoie la donnée"] --> B["ClassSerializerInterceptor<br/>retire les champs non exposés"]
    B --> C["EnveloppeReponseInterceptor<br/>ajoute donnees et meta"]
    C --> D["TempsReponseInterceptor<br/>ajoute X-Reponse-Temps"]
    D --> E["JSON envoyé au client"]
```

L'ordre est important. Sur le chemin de la réponse, Nest exécute les
intercepteurs dans l'ordre inverse de leur déclaration. On déclare donc
`Temps`, puis `Enveloppe`, puis `ClassSerializer` : la sérialisation se fait en
premier, et l'enveloppe ne contient que des champs propres.

## 3. Ne jamais laisser sortir le hash

Le mot de passe est haché en B03. Le hash reste un secret : il ne doit pas
apparaître dans une réponse, même partiellement.

Deux barrières sont posées :

1. le domaine manipule une vue sans hash (`UtilisateurVue`) pour les usages
   courants ;
2. la classe de réponse retire tout champ non exposé, même si quelqu'un
   l'ajoute plus tard.

```ts
@Exclude()
export class UtilisateurReponse {
  @Expose() id!: number;
  @Expose() email!: string;
  @Expose() nom!: string;
  @Expose() role!: string;
  @Expose() statut!: string;
  @Expose({ name: 'cree_le' }) creeLe!: string;

  // Présent dans l'objet, jamais dans le JSON.
  motDePasseHash?: string;
}
```

```mermaid
flowchart LR
    A["Ligne PostgreSQL<br/>mot_de_passe_hash"] --> B["UtilisateurDetail<br/>(interne)"]
    B --> C["UtilisateurReponse<br/>avec le hash dans l'objet"]
    C --> D["@Exclude / @Expose"]
    D --> E["JSON sans hash"]
```

Le test unitaire construit volontairement un objet qui contient le hash, puis
vérifie que `instanceToPlain` ne le garde pas. Le test e2e crée un compte, lit
la fiche et parcourt tout le JSON pour chercher `motDePasseHash`,
`mot_de_passe_hash` et la chaîne `$argon2id$`.

**À retenir.** La sérialisation n'est pas la seule protection : elle est la
dernière. On évite aussi de charger ou de transmettre le hash quand ce n'est pas
nécessaire.

## 4. Un format d'erreur unique

La RFC 9457 décrit un objet « problem details » :

```json
{
  "type": "about:blank",
  "title": "Requête invalide",
  "status": 400,
  "detail": "Le corps de la requête est invalide.",
  "instance": "/utilisateurs",
  "erreurs": ["L'email n'est pas valide."]
}
```

- `type` : identifiant du type de problème. `about:blank` est la valeur par
  défaut prévue par la RFC ;
- `title` : résumé lisible, stable pour un même statut ;
- `status` : code HTTP, répété dans le corps ;
- `detail` : explication pour cette requête précise ;
- `instance` : chemin demandé ;
- `erreurs` : liste des messages de validation, uniquement pour un `400`.

```mermaid
flowchart TD
    A["Exception levée"] --> B{"HttpException ?"}
    B -->|oui| C["Garder le statut<br/>et le message"]
    B -->|non| D["500 neutre<br/>détail caché au client"]
    C --> E["Ajouter type, title,<br/>status, detail, instance"]
    D --> E
    E --> F["Content-Type:<br/>application/problem+json"]
```

Une erreur inattendue ne montre jamais son message technique au client. Le
serveur la garde dans ses logs. Une fuite de pile d'appels ou de requête SQL est
une information utile pour un attaquant.

Depuis B05, une réponse `429` peut ajouter un champ d'extension
`retry_after_secondes`. La RFC 9457 autorise ces champs supplémentaires :

```json
{
  "type": "https://exemple.test/problem/trop-de-tentatives",
  "title": "Trop de tentatives",
  "status": 429,
  "detail": "Trop d'essais de connexion. Réessaie dans 15 minutes.",
  "instance": "/sessions",
  "retry_after_secondes": 900
}
```

## 5. Pagination simple

Une liste sans limite peut devenir très lourde. On demande donc deux nombres :

- `page`, à partir de 1 ;
- `taille`, entre 1 et 50 (10 par défaut).

```text
GET /materiels?page=2&taille=2
```

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant CT as CatalogueController
    participant S as CatalogueService
    participant D as DepotMaterielTypeOrm
    participant DB as PostgreSQL

    C->>CT: GET /materiels?page=2&taille=2
    CT->>S: listerMateriels({ page: 2, taille: 2 })
    S->>D: listerVisibles(2, 2)
    D->>DB: SELECT ... LIMIT 2 OFFSET 2<br/>+ COUNT
    DB-->>D: 1 ligne, total 3
    D-->>S: elements, total
    S-->>CT: elements + pagination
    CT-->>C: enveloppe JSON
```

`findAndCount` fait deux choses en un appel : il renvoie les lignes de la page
et le nombre total de lignes correspondantes. Le service calcule
`nombre_pages = ceil(total / taille)`.

La pagination par `page` et `taille` est simple à comprendre. Elle a une limite
connue : si des lignes sont insérées pendant que l'on parcourt les pages, une
même ligne peut apparaître deux fois. Les chapitres avancés expliqueront la
pagination par curseur, plus stable pour de gros volumes.

## 6. Ce que le chapitre ne fait pas encore

- B05 ajoute l'authentification et deux routes protégées (`DELETE /sessions` et
  `GET /sessions/moi`). La fiche `GET /utilisateurs/{id}` reste publique : les
  droits par rôle et par propriétaire arrivent en B10 ;
- pas de recherche ni de filtre : les requêtes avancées arrivent en B11 ;
- pas de pagination par curseur ;
- pas de liens `suivant` et `precedent` dans la réponse : les nombres suffisent
  pour ce niveau.

## 7. Sources

Consultées le 5 décembre 2026.

- NestJS — Interceptors : <https://docs.nestjs.com/interceptors>
- NestJS — Exception filters : <https://docs.nestjs.com/exception-filters>
- NestJS — Serialization : <https://docs.nestjs.com/techniques/serialization>
- NestJS — Validation : <https://docs.nestjs.com/techniques/validation>
- class-transformer — dépôt et documentation :
  <https://github.com/typestack/class-transformer>
- class-validator — dépôt et documentation :
  <https://github.com/typestack/class-validator>
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>
- RFC 9110 — HTTP Semantics (codes de statut) :
  <https://www.rfc-editor.org/rfc/rfc9110.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- OWASP API Security Top 10 — Broken Object Property Level Authorization :
  <https://owasp.org/API-Security/editions/2023/en/0xa3-broken-object-property-level-authorization/>
- OWASP — Error Handling Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html>
