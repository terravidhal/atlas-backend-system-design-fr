# 01 — Raccourcisseur d'URL

<!-- parcours-nav:start -->
> **Tu es ici : étape 16 sur 47 du parcours.** Bloc : Exercices, exercice 01.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : facile.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une association veut partager des liens courts dans ses courriels, ses affiches
et ses messages. Elle veut :

- transformer une longue adresse web en une adresse courte ;
- obtenir une redirection immédiate quand quelqu'un ouvre le lien court ;
- choisir parfois un mot personnalisé, par exemple `don-2026` ;
- fixer une date d'expiration ;
- voir un compteur de clics par lien ;
- supprimer un lien qu'elle a créé.

Le service est public pour la redirection, mais la création demande un compte.
Le premier client est une petite association. Le service doit pouvoir grandir
sans être réécrit.

**Hors périmètre** : page publique de statistiques détaillées, QR codes,
facturation, applications mobiles, liens chiffrés.

---

## 2. Questions à se poser (01 et 02)

Avant de dessiner, réponds à ces questions. Ne saute pas celles qui te semblent
évidentes : ce sont souvent celles qui changent l'architecture.

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui crée les liens, qui les ouvre ? | Les droits et le débit ne sont pas les mêmes |
| Quel problème exact remplace-t-on ? | Un tableur, un autre service, rien ? |
| Quelles alternatives existent ? | Ne rien faire, service existant, outil interne |
| Que se passe-t-il si un lien court ne marche plus ? | Perte de confiance, image, support |
| Quelles données personnelles sont touchées ? | Adresse IP, en-tête de navigateur, compte |
| Quel est le risque d'abus ? | Hameçonnage, spam, contournement d'un blocage |
| Quelle est la contrainte de budget ? | Hébergement, stockage, bande passante |
| Quelle est la contrainte légale ? | Conservation des données, suppression |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Quelles fonctions sont obligatoires ? | Créer, rediriger, expirer, supprimer, compter |
| Quelles fonctions sont optionnelles ? | Alias personnalisé, statistiques par jour |
| Quels sont les critères d'acceptation ? | Un lien valide redirige en moins d'une seconde |
| Quel est le débit attendu ? | Voir les hypothèses de la section 3 |
| Quelle disponibilité ? | La redirection est plus critique que la création |
| Quelles erreurs sont visibles ? | Lien inconnu, lien expiré, quota dépassé |
| Que refuse-t-on de faire ? | Ouvrir `javascript:` ou un fichier local |

**Règle** : une exigence sans critère observable n'est pas une exigence, c'est
un souhait.

---

## 3. Estimation d'échelle

Tous les chiffres ci-dessous sont des **hypothèses de travail**, choisies pour
poser un calcul. Ils ne sont pas une mesure réelle. La dernière colonne indique
comment les remplacer par une vraie mesure.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Nouveaux liens par jour | 1 000 000 | compter les créations |
| H-02 | Rapport lecture / écriture | 100 pour 1 | compter les redirections |
| H-03 | Facteur de pic | 3 fois la moyenne | mesurer l'heure la plus chargée |
| H-04 | Taille moyenne d'un enregistrement | 500 octets | mesurer la table |
| H-05 | Part du catalogue à garder en cache | 10 % | mesurer les accès |
| H-06 | Taille d'une entrée en cache | 300 octets | mesurer Redis |

### 3.2 Écritures

```text
écritures par jour      = 1 000 000
secondes dans une journée = 24 × 60 × 60 = 86 400
écritures moyennes/s    = 1 000 000 / 86 400
                        ≈ 11,6
arrondi                 ≈ 12 écritures/s
pic                     = 12 × 3 = 36 écritures/s
```

### 3.3 Lectures

```text
redirections par jour   = 1 000 000 × 100 = 100 000 000
lectures moyennes/s     = 100 000 000 / 86 400
                        ≈ 1 157 lectures/s
pic                     = 1 157 × 3 ≈ 3 472 lectures/s
```

Ordre de grandeur à retenir : **environ 1 200 lectures/s en moyenne, 3 500/s au
pic**. C'est peu pour PostgreSQL avec un bon index et un cache, mais c'est déjà
trop pour une seule machine non préparée.

### 3.4 Taille des codes

Un code en base 62 utilise les chiffres, les minuscules et les majuscules :
`62` symboles possibles par caractère.

```text
code de 7 caractères : 62^7 = 3 521 614 606 208 ≈ 3,5 × 10^12 codes
```

Avec 1 000 000 de nouveaux codes par jour :

```text
durée théorique = 3,5 × 10^12 / (1 000 000 × 365)
                ≈ 9 648 ans
```

Mais les codes sont tirés au hasard : deux créations peuvent tomber sur le même
code. Le nombre attendu de collisions pour `N` créations dans `M` cases vaut
environ `N² / (2M)` :

```text
N = 1 000 000 par jour
M = 3,5 × 10^12
collisions attendues ≈ (1 000 000)² / (2 × 3,5 × 10^12)
                     = 10^12 / (7,0 × 10^12)
                     ≈ 0,14 par jour
```

Soit environ **une collision tous les sept jours**. Ce n'est pas un problème si
la base a une contrainte d'unicité et si le code réessaie. Un code de 8 caractères
diviserait ce nombre par 62, mais 7 suffit pour ce volume.

### 3.5 Stockage

```text
taille par jour = 1 000 000 × 500 octets
                = 500 000 000 octets
                = 500 Mo par jour
30 jours        = 15 000 Mo = 15 Go
365 jours       = 182 500 Mo ≈ 182 Go
```

Les clics bruts coûtent plus cher que les liens :

```text
clics par jour = 100 000 000
taille d'un événement brut = 100 octets
volume brut = 100 000 000 × 100 = 10 000 000 000 octets = 10 Go par jour
```

Conclusion : on n'écrit pas un événement par clic par défaut. On agrège par lien
et par jour :

```text
lignes agrégées par jour = 1 000 000 au maximum
volume agrégé = 1 000 000 × 100 octets = 100 Mo par jour
```

### 3.6 Cache

```text
codes gardés = 10 % de 30 jours × 1 000 000
             = 3 000 000 codes
mémoire      = 3 000 000 × 300 octets
             = 900 000 000 octets
             ≈ 900 Mo, soit environ 1 Go
```

Une machine avec 4 Go de mémoire peut garder ce cache avec de la marge. Ce sont
des hypothèses : la vraie taille dépend de la longueur moyenne des adresses et
du taux de réutilisation.

### 3.7 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence de redirection au pic (p95, p99) | vérifier l'expérience réelle |
| taux de succès du cache | savoir si le cache sert |
| requêtes PostgreSQL par seconde | dimensionner la base |
| taux de collisions de codes | savoir si 7 caractères suffisent |
| taux de 429 | vérifier que la limite ne bloque pas les honnêtes |
| volume des clics | décider si l'agrégation suffit |

---

## 4. API

### 4.1 Routes

| Méthode | Route | Rôle | Authentification |
|---|---|---|---|
| `POST` | `/v1/urls` | créer un lien | compte ou clé d'API |
| `GET` | `/{code}` | rediriger | publique |
| `GET` | `/v1/urls/{code}` | lire les informations | propriétaire |
| `DELETE` | `/v1/urls/{code}` | supprimer | propriétaire |
| `GET` | `/v1/urls` | lister ses liens | propriétaire |

### 4.2 Création

```http
POST /v1/urls
Content-Type: application/json
Authorization: Bearer <jeton>

{
  "long_url": "https://exemple.test/une/adresse/assez/longue",
  "custom_alias": null,
  "expires_at": null
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "code": "aB3xK9q",
  "short_url": "https://court.test/aB3xK9q",
  "long_url": "https://exemple.test/une/adresse/assez/longue",
  "created_at": "2026-12-05T10:00:00Z",
  "expires_at": null
}
```

Réponses d'erreur, au format RFC 9457 :

| Cas | Code | `type` |
|---|---:|---|
| Adresse invalide ou schéma interdit | 400 | `.../adresse-invalide` |
| Alias déjà pris | 409 | `.../alias-deja-pris` |
| Quota de création dépassé | 429 | `.../trop-de-creations` |
| Non authentifié | 401 | `.../authentification-requise` |
| Lien d'un autre compte | 404 | `.../lien-introuvable` |

### 4.3 Redirection

```http
GET /aB3xK9q
```

```http
HTTP/1.1 302 Found
Location: https://exemple.test/une/adresse/assez/longue
Cache-Control: no-store
```

Pourquoi `302` et non `301` ? Parce qu'un `301` est mis en cache par le
navigateur et peut rester longtemps. Si le lien doit être modifié, expiré ou
supprimé, un `301` rend le changement difficile. Le `302` coûte un peu plus de
trafic, mais il garde le contrôle. Voir RFC 9110 sur les redirections.

Le `Cache-Control: no-store` est un choix prudent pour les liens privés. Si le
service décide que la redirection est publique et immuable, un cache court peut
être autorisé. Ce choix doit être écrit et testé.

### 4.4 Lister et supprimer

```http
GET /v1/urls?limit=20&cursor=eyJpZCI6MTIzfQ
```

```json
{
  "items": [
    {
      "code": "aB3xK9q",
      "short_url": "https://court.test/aB3xK9q",
      "clicks_30j": 42,
      "created_at": "2026-12-05T10:00:00Z",
      "expires_at": null
    }
  ],
  "next_cursor": null
}
```

```http
DELETE /v1/urls/aB3xK9q
```

```http
HTTP/1.1 204 No Content
```

La suppression est logique d'abord : on marque le lien inactif, puis une tâche
efface les données après un délai. Cela évite de casser un lien pendant une
procédure de sauvegarde ou une réplication.

---

## 5. Modèle de données

### 5.1 Table principale

```sql
CREATE TABLE urls (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code        text NOT NULL UNIQUE,
  long_url    text NOT NULL,
  owner_id    bigint NULL REFERENCES utilisateurs(id),
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NULL,
  is_active   boolean NOT NULL DEFAULT true,
  CHECK (code ~ '^[0-9A-Za-z]{4,12}$'),
  CHECK (long_url ~ '^https?://')
);

CREATE INDEX urls_expires_at_idx
  ON urls (expires_at)
  WHERE expires_at IS NOT NULL;

CREATE INDEX urls_owner_created_idx
  ON urls (owner_id, created_at DESC);
```

Pourquoi ces choix :

- `code` est `UNIQUE` : la base est la dernière protection contre une collision.
- `long_url` a une contrainte de schéma : on refuse `javascript:`, `data:` et
  les fichiers locaux dès l'écriture.
- L'index partiel sur `expires_at` ne contient que les liens qui expirent. Il
  reste petit et accélère la tâche de purge.
- L'index `(owner_id, created_at DESC)` sert la liste des liens d'un compte.

### 5.2 Compteur de clics

```sql
CREATE TABLE url_clicks_daily (
  url_id  bigint NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
  day     date NOT NULL,
  clicks  bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (url_id, day)
);
```

On peut ajouter une table `url_events` seulement si un besoin réel de détail
apparaît. Tant que le besoin est « combien de clics », l'agrégat suffit.

### 5.3 Code et alias

- Un code généré fait 7 caractères en base 62.
- Un alias personnalisé est vérifié avec une liste de mots réservés
  (`api`, `admin`, `v1`, `health`, etc.).
- La création utilise `INSERT ... ON CONFLICT (code) DO NOTHING` ou une
  contrainte d'unicité et une nouvelle tentative. Il faut un nombre maximal
  d'essais, par exemple 5, puis une erreur 503.
- On ne réutilise jamais un code supprimé avant longtemps : un ancien lien
  partagé pourrait sinon pointer vers un nouveau contenu.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    U["Navigateur"] -->|"GET /{code}"| EDGE["Cache HTTP ou CDN"]
    EDGE -->|"miss"| API["API NestJS"]
    API -->|"lire le code"| CACHE[("Redis")]
    CACHE -->|"miss"| DB[("PostgreSQL")]
    API -->|"302 Location"| U

    C["Compte"] -->|"POST /v1/urls"| API
    API -->|"INSERT + contrainte unique"| DB
    API -.->|"supprimer du cache"| CACHE

    API -.->|"événement de clic"| Q["File de messages"]
    Q --> AGG["Agrégateur"]
    AGG -->|"UPSERT du compteur"| DB
```

### 6.1 Chemin de lecture

1. Le navigateur demande `/{code}`.
2. Le cache HTTP ou la CDN peut répondre si la politique l'autorise.
3. Sinon l'API lit Redis.
4. Si Redis n'a pas la valeur, l'API lit PostgreSQL.
5. L'API remplit Redis avec un TTL court.
6. L'API répond `302` avec l'adresse longue.

### 6.2 Chemin d'écriture

1. Le compte envoie `POST /v1/urls`.
2. L'API valide l'adresse, le schéma et l'alias.
3. L'API génère un code et tente l'insertion.
4. En cas de collision, elle réessaie avec un autre code.
5. Elle renvoie `201` avec l'adresse courte.

### 6.3 Chemin des statistiques

1. La redirection émet un événement léger, sans bloquer la réponse.
2. Une file absorbe les pics.
3. Un agrégateur fait un `UPSERT` du compteur du jour.
4. Si la file est pleine, on perd un événement plutôt que de ralentir la
   redirection. Ce compromis doit être écrit.

---

## 7. Choix et compromis

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Code HTTP | `302` | `301` | garder le contrôle sur expiration et suppression |
| Génération | aléatoire base 62, 7 caractères | compteur séquentiel | ne pas révéler le volume et l'ordre des créations |
| Base principale | PostgreSQL | clé-valeur dès le départ | transactions, unicité, requêtes simples |
| Cache | Redis en lecture | pas de cache | absorber les lectures répétées |
| Statistiques | agrégat asynchrone | écriture synchrone par clic | ne pas doubler le coût d'une redirection |
| Suppression | logique puis purge | suppression immédiate | éviter les liens cassés pendant les sauvegardes |
| Multi-région | non au départ | plusieurs régions | complexité sans besoin mesuré |

### 7.1 Quand changer d'avis

- Si les redirections dépassent la capacité mesurée de PostgreSQL malgré le
  cache, on déplace la table des codes vers un magasin clé-valeur.
- Si la latence vient de la distance réseau, on ajoute un cache en périphérie.
- Si les statistiques coûtent trop cher, on échantillonne ou on agrège plus.
- Si les abus augmentent, on ajoute une vérification de domaine et une liste
  de blocage avant la création.

Chaque changement doit être déclenché par une mesure, pas par la peur.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Création | Usurpation d'un compte | authentification, clé d'API, quota par compte |
| Création | Injection d'une adresse malveillante | schéma `http`/`https` uniquement, liste de blocage |
| Redirection | Redirection ouverte vers un site de hameçonnage | analyse de domaine, signalement, expiration |
| Redirection | Énumération des codes | codes aléatoires, pas de séquence |
| Statistiques | Fuite d'information | compteur agrégé, pas d'adresse IP publique |
| Service | Déni de service par créations massives | quota, CAPTCHA, limitation de débit |
| Suppression | Suppression du lien d'un autre | contrôle du propriétaire, réponse 404 |
| Journal | Fuite de secret ou de donnée personnelle | pas d'adresse complète dans les logs |

### 8.2 Redirection ouverte

Une redirection ouverte permet à un attaquant d'utiliser le domaine de
confiance du service pour envoyer vers un site malveillant. Mesures :

- n'accepter que `http` et `https` ;
- refuser les identifiants dans l'adresse (`https://user:pass@...`) ;
- refuser les adresses locales ou privées si un analyseur les ouvre ;
- vérifier le domaine avec une liste de réputation ;
- proposer un bouton de signalement ;
- expirer les liens inactifs.

Voir la fiche OWASP sur les redirections non validées.

### 8.3 SSRF et analyse des liens

Si le service visite l'adresse pour vérifier qu'elle répond, il peut être amené
à joindre un service interne. Mesures :

- analyse dans un environnement isolé ;
- refus des adresses privées, de la boucle locale et des métadonnées cloud ;
- délai maximal et taille de réponse maximale ;
- suivi des redirections limité et contrôlé.

Voir la fiche OWASP sur la prévention de la SSRF.

### 8.4 Abus et hameçonnage

- quota de création par compte et par adresse IP ;
- vérification d'e-mail avant la création publique ;
- liste de blocage de domaines ;
- conservation d'une trace de création pour répondre aux signalements ;
- procédure de suppression d'urgence ;
- page de contact visible.

### 8.5 Données personnelles

- L'adresse IP et l'en-tête de navigateur peuvent être des données personnelles.
- On agrège par jour et par lien ; on ne garde pas l'adresse IP complète.
- On fixe une durée de conservation et une purge.
- On documente la finalité et la base légale.

### 8.6 Tests négatifs

| Test | Résultat attendu |
|---|---|
| `long_url` = `javascript:alert(1)` | 400 |
| `long_url` = `file:///etc/passwd` | 400 |
| alias `admin` | 409 ou 400 selon la liste |
| code inconnu | 404 |
| code expiré | 410 ou 404 selon la politique |
| suppression par un autre compte | 404 |
| 1 000 créations en une minute | 429 |
| code avec `../` | 400 ou 404 |

---

## 9. Lien avec notre code

Il n'existe pas de raccourcisseur dans nos dépôts. On réutilise donc les
conventions déjà écrites :

- les erreurs au format RFC 9457 viennent de
  [`../nestjs/B04-reponses-serialisation/`](../nestjs/B04-reponses-serialisation) ;
- l'authentification et le propriétaire viennent de
  [`../nestjs/B05-authentification/`](../nestjs/B05-authentification) ;
- la limitation de création peut réutiliser l'idée du limiteur de B05, mais pas
  son stockage : B05 compte dans PostgreSQL, alors qu'un quota par compte à fort
  débit demande un compteur atomique dans Redis (voir exercice 02).

Ce qui manque et qu'il faudrait écrire : validation d'URL, liste de blocage,
génération de code, cache de redirection, agrégation des clics.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : créer, rediriger, expirer, supprimer, compter. La redirection
   est le chemin critique ; la création peut être plus lente.
2. **Échelle** : 1 000 000 de créations par jour et 100 000 000 de redirections
   par jour, soit environ 12 écritures/s et 1 200 lectures/s en moyenne, 36 et
   3 500/s au pic avec un facteur 3.
3. **Code** : 7 caractères en base 62 donnent 3,5 × 10^12 combinaisons. Le nombre
   attendu de collisions est d'environ 0,14 par jour ; une contrainte unique et
   cinq essais suffisent.
4. **API** : `POST /v1/urls`, `GET /{code}`, `DELETE /v1/urls/{code}`. Erreurs
   RFC 9457. `302` pour garder le contrôle.
5. **Données** : une table `urls` avec `code UNIQUE`, une table agrégée
   `url_clicks_daily`. Pas d'événement brut par défaut.
6. **Architecture** : API, Redis pour les lectures, PostgreSQL comme source de
   vérité, file pour les statistiques. Le cache est optionnel au début, mais il
   devient nécessaire si la mesure montre que PostgreSQL souffre.
7. **Compromis** : `301` est plus rapide mais moins contrôlable ; un compteur
   séquentiel est simple mais révèle le volume ; un magasin clé-valeur est plus
   rapide mais ajoute une base à exploiter.
8. **Sécurité** : refus des schémas dangereux, contrôle du propriétaire, quota,
   liste de blocage, minimisation des données personnelles.
9. **Exploitation** : mesurer p95 et p99, le taux de cache, les requêtes par
   seconde et les collisions. Purger les liens expirés.
10. **Ce qui ferait changer le design** : une mesure de latence, une hausse des
    abus, ou un volume de clics qui rend l'agrégation insuffisante.

### 10.2 Ce qui distingue une bonne réponse

- Elle écrit ses hypothèses avant ses calculs.
- Elle ne met pas Redis partout : elle explique quand il devient utile.
- Elle traite la redirection ouverte et la SSRF, pas seulement le mot de passe.
- Elle choisit `302` et justifie, au lieu de recopier un choix.
- Elle dit ce qu'elle ne fait pas : multi-région, statistiques temps réel,
  QR codes.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Utiliser un compteur séquentiel sans réfléchir | il révèle le volume et permet l'énumération |
| Choisir `301` pour « faire rapide » | on perd le contrôle sur l'expiration |
| Écrire un événement par clic | le stockage explose ; agréger |
| Mettre un cache sans politique d'invalidation | les liens supprimés restent actifs |
| Oublier la contrainte d'unicité | les collisions deviennent des bugs |
| Accepter n'importe quelle URL | redirection ouverte et hameçonnage |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Comment génères-tu un code unique sans collision ?

**Réponse.** Je génère un code aléatoire de 7 caractères en base 62. La base a
une contrainte `UNIQUE` sur `code`. J'essaie l'insertion ; si elle échoue pour
cause de doublon, je génère un nouveau code, avec un maximum de cinq essais.
Avec 3,5 × 10^12 combinaisons et 10^6 créations par jour, le nombre attendu de
collisions est d'environ 0,14 par jour : les essais suffisent. J'évite un
compteur séquentiel parce qu'il révèle le volume et permet d'énumérer les liens.
Je peux aussi utiliser un identifiant distribué encodé en base 62, mais cela
ajoute une dépendance et un préfixe temporel visible.

### Question 2 — Pourquoi 302 plutôt que 301 ?

**Réponse.** Un `301` est une redirection permanente : le navigateur et les
caches peuvent la garder longtemps. Un `302` est temporaire : le client revient
au service à chaque fois. Comme je veux pouvoir expirer, modifier ou supprimer
un lien, et compter les clics, je choisis `302`. Le coût est un peu plus de
trafic. Si un lien est vraiment immuable et public, je peux autoriser un cache
court avec `Cache-Control`, mais c'est une décision explicite.

### Question 3 — Comment tiens-tu 3 500 redirections par seconde au pic ?

**Réponse.** D'abord avec un index unique sur `code` et une requête simple.
Ensuite avec Redis en cache-aside : la plupart des redirections ne touchent pas
PostgreSQL. Si la charge augmente encore, j'ajoute un cache en périphérie pour
les liens publics, puis je peux déplacer le catalogue de codes vers un magasin
clé-valeur. Je mesure la latence p95, le taux de succès du cache et les requêtes
par seconde avant chaque ajout. Je ne passe pas en multi-région sans mesure :
cela ajoute de la cohérence à gérer et des coûts.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| RFC 9110 — HTTP Semantics | <https://www.rfc-editor.org/rfc/rfc9110.html> | méthodes, codes, redirections |
| RFC 3986 — URI | <https://www.rfc-editor.org/rfc/rfc3986.html> | structure d'une adresse |
| MDN — Redirections HTTP | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Redirections> | différence entre les codes 3xx |
| OWASP — Unvalidated Redirects and Forwards | <https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html> | redirection ouverte |
| OWASP — SSRF Prevention | <https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html> | analyse d'adresse dangereuse |
| PostgreSQL — Constraints | <https://www.postgresql.org/docs/current/ddl-constraints.html> | unicité, clés étrangères, `CHECK` |
| PostgreSQL — CREATE INDEX | <https://www.postgresql.org/docs/current/sql-createindex.html> | index partiel et coût |
| Redis — Strings | <https://redis.io/docs/latest/develop/data-types/strings/> | cache de valeurs simples |
| RFC 9457 — Problem Details | <https://www.rfc-editor.org/rfc/rfc9457.html> | format d'erreur |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [Guide du bloc Exercices](GUIDE.md) · **Étape suivante :** [02 — Limiteur de requêtes](02-limiteur-requetes.md)
<!-- parcours-nav-footer:end -->
