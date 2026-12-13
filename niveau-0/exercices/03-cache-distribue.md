# 03 — Cache distribué

<!-- parcours-nav:start -->
> **Tu es ici : étape 18 sur 47 du parcours.** Bloc : Exercices, exercice 03.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : moyen.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Un catalogue en ligne contient des fiches produits. La lecture est beaucoup plus
fréquente que l'écriture. La base de données commence à souffrir aux heures de
pointe. On veut un cache distribué qui :

- sert les fiches les plus demandées sans toucher la base ;
- donne la même réponse sur toutes les instances de l'API ;
- reste correct quand une fiche est modifiée ou supprimée ;
- résiste à l'expiration simultanée d'une fiche très demandée ;
- ne s'effondre pas si une machine du cache tombe ;
- permet de mesurer le taux de succès et la latence.

**Hors périmètre** : recherche plein texte, recommandation, cache du navigateur,
CDN d'images.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Quelles données sont lues ? | Tout ne mérite pas un cache |
| Quelle est la fraîcheur acceptable ? | Une fiche peut-elle avoir 60 secondes de retard ? |
| Que se passe-t-il si le cache est faux ? | Prix erroné, stock faux, décision mauvaise |
| Qui écrit ? | Un administrateur, un import, un autre service ? |
| Quelle est la taille du jeu chaud ? | Dimensionne la mémoire |
| Quelles données sont personnelles ? | Ne pas mélanger les clients |
| Que devient une donnée supprimée ? | Le cache doit l'oublier |
| Quel est le coût d'un cache manqué ? | Mesure l'intérêt du cache |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | lire une fiche par identifiant |
| Fonction obligatoire | invalider après une écriture |
| Fonction optionnelle | cache local de quelques secondes |
| Critère d'acceptation | 95 % des lectures ne touchent pas la base |
| Critère d'acceptation | une fiche supprimée n'est plus servie |
| Contrainte | latence de cache inférieure à 5 ms (hypothèse à mesurer) |
| Contrainte | une panne de cache ne doit pas perdre de données |
| Refus | le cache n'est pas la source de vérité |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**, pas des mesures réelles.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Nombre de fiches | 10 000 000 | compter la table |
| H-02 | Taille moyenne d'une fiche | 2 Ko | mesurer les valeurs |
| H-03 | Lectures au pic | 100 000 /s | test de charge |
| H-04 | Écritures au pic | 5 000 /s | mesure |
| H-05 | Taux de succès visé | 95 % | mesure |
| H-06 | Part du jeu chaud | 10 % | mesure des accès |
| H-07 | Durée de vie (TTL) | 60 s | décision produit |
| H-08 | Partitions Redis | 3 | dimensionnement |
| H-09 | Réplicas par partition | 1 | décision d'exploitation |
| H-10 | Mémoire par nœud | 16 Go | matériel |

### 3.2 Taille du jeu de données

```text
taille = 10 000 000 fiches × 2 000 octets
       = 20 000 000 000 octets
       = 20 Go
```

Avec deux copies par fiche (maître et réplica) :

```text
mémoire brute = 20 Go × 2
              = 40 Go
```

Avec 3 partitions, chacune a un maître et un réplica :

```text
nœuds = 3 partitions × 2
      = 6 nœuds
mémoire totale = 6 × 16 Go
               = 96 Go
capacité des maîtres = 3 × 16 Go
                     = 48 Go
```

Le jeu de 20 Go tient sur les maîtres avec environ 2,4 fois la taille nécessaire.
C'est une marge pour les clés auxiliaires, les verrous et la fragmentation.

### 3.3 Jeu chaud

```text
fiches chaudes = 10 000 000 × 10 %
               = 1 000 000 fiches
taille chaude  = 1 000 000 × 2 000 octets
               = 2 000 000 000 octets
               ≈ 2 Go
avec réplicas  = 4 Go
```

Un cache qui ne garde que le jeu chaud coûte beaucoup moins cher. Mais il faut
d'abord mesurer quelles fiches sont chaudes, sinon on devine.

### 3.4 Taux de succès et charge de la base

```text
lectures au pic = 100 000 /s

si succès = 90 % : base = 100 000 × 10 % = 10 000 lectures/s
si succès = 95 % : base = 100 000 × 5 %  =  5 000 lectures/s
si succès = 99 % : base = 100 000 × 1 %  =  1 000 lectures/s
```

Chaque point de taux de succès divise la charge restante. C'est pour cela qu'on
mesure le taux de succès, pas seulement la latence du cache.

### 3.5 Débit réseau

```text
octets par seconde = 100 000 lectures/s × 2 000 octets
                   = 200 000 000 octets/s
                   ≈ 200 Mo/s
en bits            = 200 Mo/s × 8
                   ≈ 1 600 Mbit/s
                   ≈ 1,6 Gbit/s
```

Par partition, avec 3 partitions :

```text
100 000 / 3 ≈ 33 333 opérations/s
200 Mo/s / 3 ≈ 67 Mo/s ≈ 0,53 Gbit/s
```

Une carte réseau à 10 Gbit/s par nœud laisse de la marge, mais le réseau interne
et les réplicas doivent être comptés. Ce sont des hypothèses à vérifier.

### 3.6 Expirations et invalidations

Si toutes les fiches avaient le même TTL de 60 secondes :

```text
expirations par seconde = 10 000 000 / 60
                        ≈ 166 667 /s
```

C'est un débit élevé et surtout un risque d'avalanche : toutes les clés expirent
en même temps. On ajoute une variation aléatoire de ±10 % :

```text
TTL entre 54 s et 66 s
```

Les écritures produisent aussi des invalidations :

```text
invalidations au pic = 5 000 /s
```

### 3.7 Protection contre l'avalanche de requêtes

Une fiche chaude peut recevoir 10 000 lectures/s. Si sa clé expire, sans
protection :

```text
requêtes vers la base au moment de l'expiration ≈ 10 000
```

Avec un verrou « un seul calcul » (single-flight) :

```text
requêtes qui calculent = 1
autres requêtes = attente courte ou ancienne valeur
```

On passe donc de 10 000 lectures base à 1. C'est la protection la plus utile
pour les clés chaudes.

### 3.8 Filtre de Bloom optionnel

Pour éviter de chercher en base une fiche qui n'existe pas, on peut utiliser un
filtre de Bloom. Taille approximative pour 10 000 000 d'éléments et 1 % de faux
positifs :

```text
m = -n × ln(p) / (ln 2)^2
  = -10 000 000 × ln(0,01) / 0,4805
  ≈ 10 000 000 × 4,605 / 0,4805
  ≈ 95 800 000 bits
  ≈ 12 Mo
```

Ce n'est pas obligatoire au départ. C'est une optimisation à mesurer.

### 3.9 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| taux de succès du cache | vérifier l'intérêt réel |
| latence cache p95 et p99 | comparer à la base |
| lectures base par seconde | vérifier le dimensionnement |
| expirations par seconde | détecter une avalanche |
| clés chaudes | décider d'un cache local |
| mémoire utilisée et évictions | éviter la perte de données utiles |
| âge des données servies | vérifier la fraîcheur |
| taux d'erreur Redis | déclencher le mode dégradé |

---

## 4. API

Le cache est interne. Il n'ajoute pas de route publique. On garde les routes du
catalogue :

| Méthode | Route | Rôle |
|---|---|---|
| `GET` | `/v1/items/{id}` | lire une fiche |
| `PUT` | `/v1/items/{id}` | modifier une fiche |
| `DELETE` | `/v1/items/{id}` | supprimer une fiche |
| `GET` | `/v1/cache/stats` | voir le taux de succès (administration) |

### 4.1 Lecture

```http
GET /v1/items/42
```

```json
{
  "id": 42,
  "name": "Perceuse sans fil",
  "price_cents": 4990,
  "stock": 12,
  "updated_at": "2026-12-05T10:00:00Z"
}
```

En-tête utile pour le diagnostic :

```http
X-Cache: HIT
```

En production, on évite d'exposer un en-tête qui aide un attaquant. On peut le
réserver à un réseau interne ou le supprimer. C'est un compromis.

### 4.2 Écriture

```http
PUT /v1/items/42
Content-Type: application/json

{
  "name": "Perceuse sans fil",
  "price_cents": 5290,
  "stock": 10
}
```

```http
HTTP/1.1 200 OK
```

Après l'écriture, la fiche en cache est supprimée. La prochaine lecture la
recharge depuis la base.

### 4.3 Statistiques

```json
{
  "hits": 9500000,
  "misses": 500000,
  "hit_ratio": 0.95,
  "keys": 12000000,
  "memory_used_bytes": 18000000000
}
```

Le cache ne doit jamais être une API publique de données personnelles.

---

## 5. Modèle de données

### 5.1 Source de vérité

```sql
CREATE TABLE items (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name        text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  stock       integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  version     integer NOT NULL DEFAULT 1,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  deleted_at  timestamptz NULL
);

CREATE INDEX items_updated_at_idx ON items (updated_at);
```

`version` augmente à chaque écriture. Il sert à distinguer une ancienne valeur
d'une nouvelle et à éviter qu'une lecture lente réécrive une valeur périmée.

### 5.2 Clés dans Redis

```text
catalog:item:{id}
```

Valeur : une chaîne sérialisée (JSON ou format binaire) avec un en-tête.

```json
{
  "schema": 3,
  "version": 7,
  "updated_at": "2026-12-05T10:00:00Z",
  "data": {
    "id": 42,
    "name": "Perceuse sans fil",
    "price_cents": 5290,
    "stock": 10
  }
}
```

Règles :

- TTL de 60 secondes, avec une variation de ±10 % ;
- taille maximale d'une valeur, par exemple 100 Ko ;
- préfixe de version de schéma pour pouvoir changer le format ;
- aucune donnée d'un autre client dans la même clé.

### 5.3 Verrou de calcul

```text
lock:catalog:item:{id}
```

On pose le verrou avec `SET NX PX 5000` et un jeton aléatoire. On le libère avec
un script Lua qui vérifie le jeton, pour ne pas supprimer le verrou d'un autre.
Le verrou est une optimisation : s'il échoue, on attend un peu ou on sert
l'ancienne valeur.

### 5.4 Cache négatif

```text
catalog:item:{id}:missing
```

Quand une fiche n'existe pas, on garde une valeur vide pendant 30 secondes. Cela
évite qu'un identifiant inexistant frappe la base en boucle. Il faut invalider
cette clé si la fiche est créée.

### 5.5 Table d'événements pour l'invalidation

```sql
CREATE TABLE cache_outbox (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id      bigint NOT NULL,
  event_type   text NOT NULL,
  payload      jsonb NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz NULL
);

CREATE INDEX cache_outbox_pending_idx
  ON cache_outbox (id)
  WHERE published_at IS NULL;
```

L'écriture de la fiche et l'événement d'invalidation se font dans la même
transaction. Un relais lit les événements non publiés et les envoie. C'est le
principe de l'outbox, déjà présent dans la documentation NestJS.

### 5.6 Cache local

Chaque instance peut garder un petit cache en mémoire :

- taille maximale : 10 000 entrées ;
- TTL : 2 secondes ;
- invalidation par un canal de publication ;
- jamais pour les données très sensibles.

Le cache local réduit les appels Redis pour les clés très chaudes, mais il
ajoute une incohérence de quelques secondes entre instances. Ce compromis doit
être écrit et testé.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Client"] --> API["API"]
    API --> L1["Cache local<br/>TTL 2 s"]
    L1 -->|"miss"| R[("Redis<br/>3 partitions<br/>maître + réplica")]
    R -->|"miss"| DB[("PostgreSQL<br/>source de vérité")]

    API -->|"écriture"| DB
    DB -->|"même transaction"| O[("cache_outbox")]
    RELAY["Relais d'outbox"] -->|"lire les événements"| O
    RELAY -->|"supprimer la clé"| R
    RELAY -->|"publier"| PUB["Canal de publication"]
    PUB --> L1
```

### 6.1 Chemin de lecture

1. L'API regarde le cache local.
2. En cas de manque, elle interroge Redis.
3. En cas de manque, elle interroge PostgreSQL.
4. Elle écrit la valeur dans Redis avec un TTL.
5. Elle remplit éventuellement le cache local.
6. Elle répond.

### 6.2 Chemin d'écriture

1. L'API écrit dans PostgreSQL et ajoute un événement dans `cache_outbox`,
   dans la même transaction.
2. La transaction réussit : la base est la vérité.
3. Un relais lit l'événement.
4. Il supprime la clé Redis et publie un message pour les caches locaux.
5. Il marque l'événement comme publié.
6. Si le relais tombe, il reprend au redémarrage ; l'événement reste en base.

### 6.3 Pourquoi ne pas écrire le cache dans la transaction ?

Parce qu'une transaction PostgreSQL et une écriture Redis ne sont pas atomiques
ensemble. Si la transaction échoue après l'écriture Redis, le cache contient une
valeur qui n'existe pas. On préfère donc écrire la base, puis invalider le cache
après le commit. Une petite fenêtre d'incohérence reste possible ; le TTL la
borne.

---

## 7. Choix et compromis

### 7.1 Stratégies de cache

| Stratégie | Fonctionnement | Avantage | Défaut |
|---|---|---|---|
| Cache-aside | l'application lit le cache, sinon la base | simple, contrôle total | deux appels, risque de course |
| Read-through | le cache lit la base lui-même | application plus simple | cache plus complexe |
| Write-through | on écrit cache et base ensemble | cache frais | écriture plus lente, deux systèmes |
| Write-behind | on écrit le cache puis la base plus tard | écriture rapide | perte possible, complexité |

Choix proposé : **cache-aside** avec invalidation après commit. Il est simple,
compatible avec PostgreSQL comme source de vérité, et suffisant pour un
catalogue.

### 7.2 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Produit | Redis | Memcached | structures, Lua, publication, verrous |
| Stratégie | cache-aside | write-behind | ne pas risquer une perte d'écriture |
| Invalidation | supprimer la clé | mettre à jour la valeur | éviter les courses entre écrivains |
| Fraîcheur | TTL 60 s + invalidation | TTL seul | borner le retard sans attendre |
| Avalanche | jitter sur le TTL | TTL fixe | éviter les expirations simultanées |
| Pénétration | cache négatif | rien | protéger la base des identifiants absents |
| Rafale | verrou single-flight | rien | éviter 10 000 lectures base |
| Cache local | L1 de 2 s | L1 longue | limiter l'incohérence |
| Panne | servir depuis la base | arrêt | la base reste la vérité |

### 7.3 Cohérence et lecture après écriture

Un utilisateur qui modifie une fiche puis la relit peut passer par une instance
qui a encore l'ancienne valeur. Mesures :

- invalider avant de répondre à l'écriture, puis attendre la confirmation ;
- utiliser un jeton de version et refuser une valeur plus ancienne ;
- pour les écritures de l'utilisateur, lire directement la base pendant
  quelques secondes ;
- accepter un retard borné et le documenter.

Il n'y a pas de réponse unique : cela dépend de ce que l'utilisateur doit voir
immédiatement.

### 7.4 Placement et montée en charge

- Les clés sont réparties par hachage cohérent ou par une fonction de hachage
  stable.
- Quand on ajoute une partition, une partie des clés change de place : on prévoit
  un réchauffement et une surveillance des manques.
- Les réplicas servent la lecture seulement si l'application accepte un léger
  retard de réplication.
- Une clé chaude peut dépasser une partition : on ajoute un cache local ou on
  découpe la clé en sous-clés.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Clé | Injection de clé par une entrée utilisateur | préfixe fixe, validation, pas de concaténation brute |
| Valeur | Empoisonnement du cache | écrire seulement depuis la base, pas depuis le client |
| Autorisation | Décision d'accès mise en cache trop longtemps | TTL court, invalidation à la révocation |
| Données privées | Mélange entre clients | clé par client, isolation, contrôle d'accès |
| Redis | Accès direct | réseau privé, TLS, ACL, mot de passe |
| Mémoire | Épuisement par grandes valeurs | taille maximale, `maxmemory`, éviction |
| Service | Tempête de cache manqué | verrou, cache négatif, limite de débit |
| Suppression | Donnée supprimée encore servie | invalidation à la suppression, TTL |

### 8.2 Empoisonnement du cache

Le cache ne doit jamais accepter une valeur envoyée directement par le client.
Il ne se remplit que depuis la base ou depuis un service de confiance. Les clés
sont construites avec des identifiants validés, jamais avec du texte libre. La
désérialisation doit être sûre : pas de format qui exécute du code.

Voir la fiche OWASP sur l'empoisonnement de cache.

### 8.3 Données personnelles et autorisation

- Ne pas mettre une réponse personnalisée dans une clé partagée.
- Ne pas mettre en cache une décision d'autorisation pour longtemps.
- Invalider quand un droit est retiré, un compte est fermé ou une donnée est
  supprimée.
- Fixer une durée de conservation dans le cache et dans les sauvegardes.
- Ne pas journaliser la valeur complète.

### 8.4 Redis

- réseau privé uniquement ;
- TLS si le réseau n'est pas sûr ;
- ACL avec un utilisateur applicatif limité ;
- commandes dangereuses désactivées ou renommées ;
- `maxmemory` et politique d'éviction explicites ;
- surveillance de la mémoire et des évictions ;
- sauvegarde seulement si le cache contient des données qu'on accepte de
  restaurer. Un cache pur peut souvent être reconstruit.

### 8.5 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Fiche supprimée puis relue | 404, pas l'ancienne valeur |
| Prix modifié puis relu | nouvelle valeur après invalidation |
| Utilisateur A lit la clé de B | refus |
| Clé avec caractères spéciaux | validée ou refusée |
| Valeur de 10 Mo | refusée |
| Redis arrêté | la base répond, avec latence |
| Clé chaude expirée | une seule lecture base |
| Révocation de droit | effet immédiat, pas de cache |

---

## 9. Lien avec notre code

Il n'y a pas de cache distribué dans nos dépôts. Le lien le plus direct est la
validation de session de B05 :

- `../nestjs/B05-authentification/src/auth/auth.service.ts:117` —
  `validerSession` lit la base à chaque requête ;
- `../nestjs/B05-authentification/src/auth/infrastructure/depot-session.typeorm.ts:30`
  — la lecture se fait par empreinte de jeton.

On pourrait mettre la session en cache pour éviter cette lecture. Mais il
faudrait alors invalider à la déconnexion et à l'expiration, et ne jamais servir
une session révoquée. Le code actuel supprime la session en base à la
déconnexion ; un cache mal invalidé prolongerait une session fermée. C'est
exactement le compromis de sécurité de cet exercice.

Aujourd'hui, on ne l'ajoute pas : le volume est faible et la base suffit. Un
cache se justifie par une mesure, pas par une envie.

Un service d'envoi d'e-mails par lots, décrit à titre d'exemple, n'utilise pas
de cache distribué non plus : il enregistre le statut dans la base. C'est un
autre sujet : une file de travail, pas un cache.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : réduire les lectures de la base sans perdre la vérité.
2. **Échelle** : 10 000 000 de fiches × 2 Ko = 20 Go ; 100 000 lectures/s au
   pic ; 5 000 écritures/s.
3. **Taux de succès** : 95 % laisse 5 000 lectures/s à la base ; 90 % en laisse
   10 000. Le taux de succès est la mesure centrale.
4. **Mémoire** : 20 Go de données, 40 Go avec deux copies ; 3 partitions × 2
   nœuds × 16 Go = 96 Go bruts, 48 Go utiles sur les maîtres.
5. **Stratégie** : cache-aside, Redis, TTL 60 s avec variation, invalidation
   après commit.
6. **Cohérence** : outbox pour l'invalidation, version de fiche, cache négatif,
   verrou single-flight.
7. **Réseau** : 200 Mo/s au pic, soit 1,6 Gbit/s, réparti sur 3 partitions.
8. **Pannes** : réplicas, reconstruction du cache, service depuis la base si
   Redis tombe.
9. **Sécurité** : clés validées, cache non alimenté par le client, données
   privées isolées, Redis fermé, révocation invalidée.
10. **Mesure** : taux de succès, latence p95, lectures base, évictions, clés
    chaudes, âge des données.

### 10.2 Ce qui distingue une bonne réponse

- Elle dit que le cache n'est pas la source de vérité.
- Elle calcule la mémoire et le réseau, pas seulement le nombre de lectures.
- Elle traite l'invalidation et la course entre lecture et écriture.
- Elle protège les clés chaudes et les identifiants absents.
- Elle explique pourquoi elle ne met pas de cache local partout.
- Elle relie la révocation d'un droit à l'invalidation.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Mettre à jour le cache dans la transaction base | deux systèmes non atomiques ; invalider après commit |
| TTL identique partout | ajouter une variation aléatoire |
| Cache négatif sans expiration | les fiches créées restent invisibles |
| Cache local sans invalidation | incohérence longue entre instances |
| Compter sur Redis comme stockage durable | la base reste la vérité |
| Ignorer les clés chaudes | une partition sature |
| Mettre en cache une autorisation trop longtemps | révocation inefficace |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Cache-aside ou write-through ?

**Réponse.** Pour un catalogue, je choisis cache-aside : l'application lit le
cache, et en cas de manque lit la base puis remplit le cache. L'écriture va
d'abord dans la base, puis le cache est invalidé après le commit. Write-through
rend le cache plus frais mais ralentit chaque écriture et ne résout pas
l'atomicité entre les deux systèmes. Write-behind est plus rapide mais peut
perdre une écriture. Je choisis la simplicité et la sûreté, puis je mesure.

### Question 2 — Comment évites-tu de servir une donnée périmée après une écriture ?

**Réponse.** J'écris d'abord dans PostgreSQL, avec un numéro de version, puis
j'ajoute un événement d'invalidation dans une table outbox dans la même
transaction. Un relais supprime la clé Redis après le commit et publie un
message pour les caches locaux. Je garde un TTL court comme filet de sécurité.
Une lecture lente qui a commencé avant l'écriture pourrait réécrire une ancienne
valeur : la version et la suppression après commit réduisent cette fenêtre.
Pour un utilisateur qui vient d'écrire, je peux lire directement la base pendant
quelques secondes.

### Question 3 — Que fais-tu quand une clé très chaude expire ?

**Réponse.** Sans protection, toutes les instances vont interroger la base en
même temps. J'utilise un verrou single-flight : une seule requête recalcule la
valeur, les autres attendent brièvement ou reçoivent l'ancienne valeur. J'ajoute
aussi une variation sur le TTL pour éviter les expirations simultanées, et un
petit cache local pour les clés les plus chaudes. Pour un identifiant absent, un
cache négatif court évite la boucle sur la base. Je mesure le nombre de lectures
base par clé pour vérifier que la protection fonctionne.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| RFC 9111 — HTTP Caching | <https://www.rfc-editor.org/rfc/rfc9111.html> | principes de cache et fraîcheur |
| RFC 5861 — stale-while-revalidate | <https://www.rfc-editor.org/rfc/rfc5861.html> | servir une valeur ancienne pendant le rafraîchissement |
| Microsoft — Cache-Aside Pattern | <https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside> | stratégie et pièges |
| AWS — Caching Best Practices | <https://aws.amazon.com/caching/best-practices/> | bonnes pratiques générales |
| Redis — Client-side caching | <https://redis.io/docs/latest/develop/clients/client-side-caching/> | cache local et invalidation |
| Redis — Replication | <https://redis.io/docs/latest/operate/oss_and_stack/management/replication/> | réplicas |
| Redis — High availability with Sentinel | <https://redis.io/docs/latest/operate/oss_and_stack/management/sentinel/> | bascule |
| Redis — Key eviction | <https://redis.io/docs/latest/develop/reference/eviction/> | mémoire et éviction |
| Redis — Persistence | <https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/> | ce qu'on peut restaurer |
| Redis — Distributed Locks | <https://redis.io/docs/latest/develop/clients/patterns/distributed-locks/> | verrou single-flight |
| USENIX — Scaling Memcache at Facebook | <https://www.usenix.org/conference/nsdi13/technical-sessions/presentation/nishtala> | grand cache réel |
| NestJS — Caching | <https://docs.nestjs.com/techniques/caching> | mise en œuvre côté NestJS |
| OWASP — Cache Poisoning | <https://community.owasp.org/attacks/Cache_Poisoning> | empoisonnement |
| Redis — Security | <https://redis.io/docs/latest/operate/oss_and_stack/management/security/> | protection du cache |
| Redis — ACL | <https://redis.io/docs/latest/operate/oss_and_stack/management/security/acl/> | comptes et droits |
| OWASP ASVS | <https://asvs.owasp.org/> | vérification de sécurité |
| OWASP API Security Top 10 2023 | <https://api-security.owasp.org/editions/2023/en/0x11-t10/> | risques d'API |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [02 — Limiteur de requêtes](02-limiteur-requetes.md) · **Étape suivante :** [04 — Système de connexion](04-systeme-connexion.md)
<!-- parcours-nav-footer:end -->
