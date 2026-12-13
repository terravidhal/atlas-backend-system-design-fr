# Routes de l'API — Prêt de matériel entre voisins

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Contrat** : [`openapi.yaml`](../openapi.yaml) (OpenAPI 3.1).
> **Format d'erreur** : RFC 9457, `application/problem+json`.

## 1. Conventions

- Les ressources sont au pluriel : `/utilisateurs`, `/materiels`, `/emprunts`.
- Les identifiants sont des entiers positifs (type PostgreSQL `bigint`).
- Les dates de calendrier utilisent le format `date` (RFC 3339, section 5.6).
- Les horodatages utilisent le format `date-time` (RFC 3339).
- Une erreur répond toujours avec le même schéma `Problem`.
- Les listes sont paginées avec `page` et `limit` (maximum 100).
- Les actions qui changent l'état d'un emprunt sont des sous-ressources :
  `/emprunts/{id}/acceptation`, `/emprunts/{id}/refus`, `/emprunts/{id}/retour`.
- L'authentification utilise un cookie de session nommé `session`. Le mécanisme
  sera construit au chapitre B05 ; le contrat le décrit déjà.

## 2. Tableau des routes

| Méthode | Route | Auth | Succès | Erreurs | Rôle |
|---|---|---|---|---|---|
| `GET` | `/sante` | non | `200` | — | vérifier que l'API répond |
| `POST` | `/utilisateurs` | non | `201` | `400`, `409` | créer un compte |
| `POST` | `/sessions` | non | `201` | `400`, `401`, `429` | se connecter |
| `DELETE` | `/sessions` | session | `204` | `401` | se déconnecter |
| `GET` | `/materiels` | non | `200` | `400` | lister le catalogue |
| `POST` | `/materiels` | session | `201` | `400`, `401`, `403` | publier un matériel |
| `GET` | `/materiels/{id}` | non | `200` | `404` | lire une fiche |
| `POST` | `/emprunts` | session | `201` | `400`, `401`, `403`, `409` | demander un prêt |
| `GET` | `/emprunts/{id}` | session | `200` | `401`, `403`, `404` | lire un emprunt |
| `POST` | `/emprunts/{id}/acceptation` | session | `200` | `401`, `403`, `404`, `409` | accepter |
| `POST` | `/emprunts/{id}/refus` | session | `200` | `401`, `403`, `404`, `409` | refuser |
| `POST` | `/emprunts/{id}/retour` | session | `200` | `401`, `403`, `404`, `409` | déclarer le retour |
| `GET` | `/utilisateurs/moi/emprunts` | session | `200` | `401` | lister ses propres emprunts |

Les routes de modération (`POST /moderation/utilisateurs/{id}/suspension`) et de
signalement seront ajoutées au contrat au chapitre B10. Elles existent dans les
exigences, pas encore dans le contrat minimal.

## 3. Détail des cas importants

### Créer un compte

```http
POST /utilisateurs
Content-Type: application/json

{
  "email": "voisin@exemple.test",
  "nom": "Camille",
  "mot_de_passe": "un-mot-de-passe-de-12-caracteres-minimum"
}
```

Réponse `201` :

```json
{
  "id": 1,
  "email": "voisin@exemple.test",
  "nom": "Camille",
  "role": "membre",
  "statut": "actif",
  "cree_le": "2026-12-04T10:00:00Z"
}
```

Un email déjà utilisé renvoie `409` :

```json
{
  "type": "https://exemple.test/problem/email-deja-utilise",
  "title": "Email déjà utilisé",
  "status": 409,
  "detail": "Un compte existe déjà avec cet email.",
  "instance": "/utilisateurs"
}
```

### Demander un prêt

```http
POST /emprunts
Content-Type: application/json
Cookie: session=...

{
  "materiel_id": 12,
  "debut_le": "2026-01-10",
  "retour_prevu_le": "2026-01-17"
}
```

- `201` : la demande est créée au statut `en_attente`.
- `400` : dates incohérentes (retour avant début).
- `403` : compte suspendu ou matériel appartenant à l'emprunteur.
- `409` : chevauchement avec un emprunt actif.

## 4. Ce qui est réellement implémenté en B01

Seule la route `GET /sante` existe dans le code du chapitre. Les autres routes
sont **conçues** dans le contrat et seront implémentées progressivement :

| Chapitre | Routes |
|---|---|
| B03 | `POST /utilisateurs` |
| B05 | `POST /sessions`, `DELETE /sessions` |
| B09 | `GET /materiels`, `POST /materiels`, `GET /materiels/{id}` |
| B10 | emprunts et modération |

Cette séparation est volontaire : le contrat est écrit avant le code, puis le
code le rejoint. C'est la règle de la méthode.

## 5. Sources

- OpenAPI Specification 3.1.0 :
  <https://spec.openapis.org/oas/v3.1.0.html>.
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>.
- RFC 9110 — HTTP Semantics :
  <https://www.rfc-editor.org/rfc/rfc9110.html>.
- RFC 3339 — Date and Time on the Internet :
  <https://www.rfc-editor.org/rfc/rfc3339.html>.
- Zalando RESTful API Guidelines :
  <https://opensource.zalando.com/restful-api-guidelines/>.
