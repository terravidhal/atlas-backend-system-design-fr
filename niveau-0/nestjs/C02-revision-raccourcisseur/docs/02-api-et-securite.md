# API, erreurs et sécurité

## 1. Réponses

Toutes les réponses réussies passent par l'enveloppe commune de B04 :

```json
{
  "donnees": {},
  "meta": {
    "chemin": "/liens",
    "methode": "GET",
    "horodatage": "2026-12-07T10:00:00.000Z"
  }
}
```

Les erreurs utilisent `application/problem+json` (RFC 9457) :

```json
{
  "type": "https://exemple.test/problem/lien-introuvable",
  "title": "Ressource introuvable",
  "status": 404,
  "detail": "Aucun lien ne correspond à ce code.",
  "instance": "/abcd1234"
}
```

## 2. Codes de statut

| Code | Quand |
|---|---|
| `200` | lecture, liste, modification, statistiques |
| `201` | création d'un compte, d'un lien ou d'une session |
| `204` | déconnexion, suppression logique |
| `302` | redirection vers l'URL d'origine |
| `400` | corps ou paramètres invalides, URL ou expiration refusée |
| `401` | session absente ou invalide |
| `403` | session valide mais droit insuffisant |
| `404` | lien, code ou compte inconnu |
| `409` | alias ou email déjà utilisé |
| `410` | lien expiré ou supprimé |
| `429` | plus de 5 essais de connexion en 15 minutes |
| `503` | base indisponible ou génération de code impossible |

## 3. Authentification et session

- Le mot de passe est haché avec Argon2id (`memoryCost` 19 456, `timeCost` 2,
  `parallelism` 1), comme en B03.
- Une connexion crée une session serveur de 8 heures. Le jeton aléatoire part
  dans un cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production.
- Seule l'empreinte SHA-256 du jeton est stockée en base.
- Cinq échecs dans une fenêtre de 15 minutes renvoient `429`.
- Le message d'échec est le même pour un email inconnu, un mauvais mot de passe
  ou un compte suspendu.

## 4. Droits

| Action | Qui |
|---|---|
| Créer un lien | toute session ; le propriétaire vient de la session |
| Lire un lien | tout le monde |
| Modifier ou supprimer | le propriétaire ou un `admin` |
| Lister les comptes | `admin` seulement |

Le service vérifie la propriété avant de modifier. Un autre utilisateur reçoit
`403`, pas `401` : se reconnecter ne changerait rien. Le refus ne révèle pas si
la ressource existe.

## 5. Redirection

- `302` et `Cache-Control: no-store`, jamais `301` : chaque clic doit repasser
  par l'API pour être compté.
- Le clic est écrit après la résolution du lien. Une erreur d'écriture est
  journalisée mais ne bloque pas la redirection.
- Aucune adresse IP, aucun `en-tête de navigateur`, aucun cookie n'est stocké.

## 6. Déploiement

- `Dockerfile` en deux étapes : construction avec les dépendances de
  développement, exécution avec `npm ci --omit=dev` et `USER node`.
- `docker compose` attend PostgreSQL (`service_healthy`) puis applique les
  migrations compilées avant de démarrer Node.
- `GET /sante` ne touche à rien ; `GET /sante/pret` exécute `SELECT 1` et renvoie
  `503` RFC 9457 si la base ne répond pas.
- Les logs d'accès sortent sur la sortie standard et ne contiennent ni corps, ni
  cookie, ni query string.
- Aucun secret réel n'est versionné ; seul `.env.example` est commité.
