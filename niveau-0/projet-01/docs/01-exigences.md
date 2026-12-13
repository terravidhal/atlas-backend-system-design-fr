# Exigences — Raccourcisseur d'URL

## 1. Contexte

- **Problème** : une URL longue est difficile à partager, à retenir et à suivre. On veut une API qui rend une URL courte, redirige vers l'original et donne un compteur de clics.
- **Utilisateurs** :
  - le client API, qui crée et gère les liens ;
  - le visiteur, qui ouvre un lien court dans un navigateur ;
  - l'exploitant, qui surveille les erreurs et les performances.
- **Périmètre inclus** : création, alias personnalisé, expiration, redirection, comptage, statistiques, liste paginée, désactivation.
- **Hors périmètre** : authentification, quota par client, cache, file de messages, broker, front-end, modération, domaine personnalisé.
- **Contraintes** :
  - une seule développeuse ou un seul développeur, à temps partiel ;
  - une seule API NestJS et une seule base PostgreSQL ;
  - pas de dépendance payante pour la version locale ;
  - on teste uniquement les API, sans interface graphique.

## 2. Acteurs

| Acteur | Ce qu'il veut faire | Droits |
|---|---|---|
| Client API | Créer un lien, lire ses statistiques, le désactiver | Toutes les routes `/liens` en v1 |
| Visiteur | Ouvrir un lien court et arriver sur la page d'origine | `GET /{code}` uniquement |
| Exploitant | Voir les erreurs, la latence et l'état de la base | Logs et métriques, pas de route métier |

En v1, il n'y a ni compte ni rôle. Cette limite est volontaire et décrite dans l'ADR-0006.

## 3. Exigences fonctionnelles

| ID | Exigence | Acteur | Règle métier | Priorité |
|---|---|---|---|---|
| F1 | Créer un lien court | Client API | `POST /liens` avec `url_originale` obligatoire ; renvoie `201`, `Location` et le lien créé | Must |
| F2 | Générer un code court | Système | Si aucun `code` n'est fourni, générer 8 caractères Base36 (`0-9a-z`) | Must |
| F3 | Accepter un alias personnalisé | Client API | `code` facultatif, 4 à 12 caractères `0-9a-z`, non réservé, unique | Should |
| F4 | Refuser une URL invalide | Système | Seules les URL absolues `http://` ou `https://` de 1 à 2048 caractères sont acceptées ; pas d'identifiants dans l'URL | Must |
| F5 | Rediriger un code connu | Visiteur | `GET /{code}` renvoie `302` avec `Location: url_originale` | Must |
| F6 | Compter un clic | Système | Chaque redirection réussie ajoute une ligne dans `clics` ; un échec de comptage ne bloque pas la redirection | Must |
| F7 | Lire les statistiques | Client API | `GET /liens/{id}` renvoie le lien, son statut, le total de clics, le premier et le dernier clic | Must |
| F8 | Lister les liens | Client API | `GET /liens` paginé par `page` et `limit`, trié par date de création | Should |
| F9 | Désactiver un lien | Client API | `DELETE /liens/{id}` remplit `supprime_le` ; le code renvoie ensuite `410` | Should |
| F10 | Faire expirer un lien | Client API | `expire_le` facultatif, dans le futur ; après la date, le code renvoie `410` | Should |
| F11 | Réserver certains codes | Système | `liens`, `sante`, `docs`, `api` sont refusés comme alias | Must |
| F12 | Garder un historique | Système | La suppression est logique : les statistiques restent lisibles pour l'exploitant | Should |

## 4. Cas d'erreur attendus

Toutes les erreurs utilisent `application/problem+json` (RFC 9457).

| ID | Situation | Réponse attendue |
|---|---|---|
| E1 | Corps JSON absent ou mal formé | `400` + `type`, `title`, `detail` |
| E2 | `url_originale` absente, vide ou trop longue | `400` + extension `errors` avec le champ fautif |
| E3 | Schéma autre que `http` ou `https` (`javascript:`, `data:`, `ftp:`) | `400` |
| E4 | URL contenant des identifiants (`https://user:pass@hote`) | `400` |
| E5 | `code` hors format (moins de 4, plus de 12, majuscules, symbole) | `400` |
| E6 | `code` réservé (`liens`, `sante`, `docs`, `api`) | `400` |
| E7 | `code` déjà utilisé | `409` |
| E8 | `expire_le` dans le passé | `400` |
| E9 | `GET /liens/{id}` avec un UUID inconnu | `404` |
| E10 | `DELETE /liens/{id}` avec un UUID inconnu | `404` |
| E11 | `GET /{code}` avec un code inconnu | `404` |
| E12 | Lien expiré | `410` |
| E13 | Lien désactivé | `410` |
| E14 | Corps supérieur à 8 Ko | `413` |
| E15 | Panne de la base pendant la création | `503` + `Retry-After` |
| E16 | Panne de la base pendant la redirection | `503` + `Retry-After` |
| E17 | Insertion du clic en échec | La redirection reste `302` ; l'échec est loggé et compté en métrique |

## 5. Exigences non fonctionnelles

| ID | Exigence | Cible | Comment on mesure | Priorité |
|---|---|---|---|---|
| N1 | Latence de redirection | `p95 < 100 ms`, `p99 < 200 ms` à 15 req/s | k6, scénario `redirect` | Must |
| N2 | Latence de création | `p95 < 200 ms`, `p99 < 400 ms` à 2 req/s | k6, scénario `create` | Must |
| N3 | Débit au pic | 20 req/s soutenus pendant 5 min | k6, charge mélangée 20:1 | Must |
| N4 | Taux d'erreur | Moins de 1 % de `5xx` au débit cible | k6 + métriques | Must |
| N5 | Disponibilité | 99,5 % par mois, soit environ 3 h 36 min d'indisponibilité | métriques et incidents | Should |
| N6 | Sécurité des redirections | Aucun schéma exécutable, aucune redirection vers un hôte non stocké, pas d'identifiants dans l'URL | tests e2e + revue | Must |
| N7 | Confidentialité des clics | Aucune IP, aucun `en-tête de navigateur`, aucun cookie stocké | revue du schéma | Must |
| N8 | Durabilité | Un lien créé survit à un redémarrage ; sauvegarde quotidienne, RPO 24 h, RTO 4 h | test de restauration | Should |
| N9 | Coût | Moins de 25 USD par mois en hébergement local ou petit cloud | facture | Could |
| N10 | Observabilité | Chaque requête a un `request_id`, une durée, une route et un statut | logs structurés | Must |
| N11 | Maintenabilité | Contrat OpenAPI valide, domaine testable sans base, contrôleur sans règle métier | lint + tests | Must |

## 6. Hypothèses

- Le domaine public est `https://sho.rt` ; il sert d'exemple et n'est pas réservé.
- Les codes sont sensibles à la casse par construction, mais l'API n'accepte que des minuscules pour éviter les ambiguïtés.
- Un lien expiré ou désactivé n'est jamais supprimé physiquement dans la v1.
- Les statistiques sont des compteurs globaux, pas une analyse par pays, appareil ou référent.
- Une perte ponctuelle de clic est acceptable si la base est en difficulté : la redirection passe avant l'analytique.
- Le système reste petit : 5 000 créations et 100 000 redirections par jour (voir `02-estimations.md`).
- La v1 n'est pas exposée publiquement sans authentification ni quota.

## 7. Questions ouvertes

- Faut-il une authentification dès le projet 1 ou attendre B05 ? Décision v1 : attendre, mais ne pas déployer publiquement.
- Combien de temps garder les clics ? Proposition : 24 mois, puis agrégat quotidien dans un projet ultérieur.
- Faut-il normaliser l'URL (minuscule sur l'hôte, suppression du port par défaut) ? Proposition : valider sans réécrire, pour ne pas changer la destination.
- Faut-il rendre la liste `/liens` publique ? En v1 oui, en local uniquement. Une authentification changera cette réponse.
- Quand ajouter un cache ? Après le test de charge de `projet-01`, et seulement si le `p95` dépasse la cible ; le cache est étudié au niveau 1, étape 2.
