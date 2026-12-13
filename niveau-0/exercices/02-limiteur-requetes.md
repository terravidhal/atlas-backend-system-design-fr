# 02 — Limiteur de requêtes

<!-- parcours-nav:start -->
> **Tu es ici : étape 17 sur 47 du parcours.** Bloc : Exercices, exercice 02.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : facile.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une API publique commence à recevoir des pics et des abus. On veut un limiteur
de requêtes qui :

- limite chaque client selon une politique ;
- autorise un petit pic légitime ;
- répond `429` avec un délai d'attente clair quand la limite est atteinte ;
- fonctionne sur plusieurs instances de l'API ;
- reste disponible même si le composant qui compte tombe ;
- permet à un administrateur de changer une politique sans redéployer.

Le limiteur est placé devant les routes de l'API. Il ne remplace pas
l'authentification : il s'appuie sur une identité déjà connue (compte, clé
d'API, adresse IP).

**Hors périmètre** : facturation à l'usage, classement des clients, liste de
blocage de pays, pare-feu réseau.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui est limité : un compte, une clé, une IP, une route ? | La clé choisie change tout le reste |
| Quels abus veut-on arrêter ? | Rafale, force brute, scraping, coût |
| Quels clients légitimes font des pics ? | Il faut autoriser un petit pic |
| Que se passe-t-il si le limiteur tombe ? | Disponibilité contre protection |
| Quelle est la fenêtre utile ? | Seconde, minute, heure, jour |
| Comment prévenir le client ? | En-têtes, `Retry-After`, documentation |
| Qui change les politiques ? | Administrateur, pas développeur |
| Quelles données personnelles sont stockées ? | Une clé d'API ou une IP sont sensibles |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | refuser au-delà du quota, avec `429` |
| Fonction obligatoire | compter de façon atomique sur plusieurs instances |
| Fonction optionnelle | quota différent par route |
| Critère d'acceptation | 101e requête d'une fenêtre de 100 refusée |
| Critère d'acceptation | deux instances voient le même compteur |
| Contrainte | ajout de latence inférieur à 2 ms (hypothèse à mesurer) |
| Contrainte | pas de perte de service si Redis tombe |
| Refus | pas de compteur local seul, sinon la limite est fausse |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à dimensionner et
à poser les calculs, pas à décrire un système réel.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Débit de pointe de l'API | 50 000 requêtes/s | test de charge |
| H-02 | Nombre d'instances devant l'API | 4 | inventaire |
| H-03 | Politique par défaut | 100 requêtes/min | décision produit |
| H-04 | Petit pic autorisé | 20 requêtes | décision produit |
| H-05 | Clés actives | 2 000 000 | mesure |
| H-06 | Taille d'un état de compteur | 100 octets | mesure Redis |
| H-07 | Réplicas par partition Redis | 2 | décision d'exploitation |
| H-08 | Part de requêtes refusées au pic | 5 % | mesure |

### 3.2 Débit par instance

```text
requêtes au pic        = 50 000 /s
instances              = 4
requêtes par instance  = 50 000 / 4
                       = 12 500 requêtes/s
```

Chaque instance doit donc interroger le compteur partagé environ 12 500 fois par
seconde. Ce n'est pas gratuit : chaque appel réseau a un coût.

### 3.3 Rythme du seau à jetons

Politique : 100 requêtes par minute, avec un pic de 20.

```text
débit de remplissage = 100 / 60
                     ≈ 1,67 jeton par seconde
temps pour un jeton  = 1 / 1,67
                     ≈ 0,6 seconde
```

Le seau peut donc être vide puis se remplir d'un jeton toutes les 0,6 seconde.
Quand il est vide, `Retry-After` peut être arrondi à 1 seconde.

### 3.4 Mémoire des compteurs

```text
états = 2 000 000
mémoire = 2 000 000 × 100 octets
        = 200 000 000 octets
        ≈ 200 Mo
avec 2 réplicas = 400 Mo
```

Si le nombre de clés atteint 10 000 000 :

```text
mémoire = 10 000 000 × 100 octets = 1 000 000 000 octets ≈ 1 Go
avec 2 réplicas ≈ 2 Go
```

### 3.5 Charge sur Redis

```text
opérations au pic = 50 000 /s
partitions         = 3
opérations/partition = 50 000 / 3
                     ≈ 16 700 opérations/s
```

Hypothèse de capacité à mesurer : une instance Redis bien dimensionnée peut
servir environ 100 000 opérations simples par seconde. Avec 16 700 opérations/s,
on garde de la marge. Ce chiffre doit être confirmé par un banc d'essai sur le
matériel réel ; il ne se déduit pas d'un article.

### 3.6 Refus au pic

```text
requêtes refusées = 50 000 × 5 %
                  = 2 500 réponses 429/s
```

Ces réponses doivent être produites vite et sans toucher la base de données.
Elles ne doivent pas elles-mêmes provoquer une tempête de nouvelles tentatives.

### 3.7 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence ajoutée par le limiteur (p95, p99) | vérifier le budget |
| opérations Redis par seconde | dimensionner les partitions |
| taux de 429 par route | détecter une politique trop stricte |
| taux d'erreur Redis | déclencher le mode dégradé |
| nombre de clés actives | prévoir la mémoire |
| répartition des clés | détecter une clé chaude |

---

## 4. API

Le limiteur n'a pas nécessairement de route publique. Il s'applique à toutes
les routes. On ajoute seulement une petite API d'administration.

### 4.1 En-têtes de réponse

Sur chaque réponse :

```http
RateLimit-Limit: 100
RateLimit-Remaining: 37
RateLimit-Reset: 60
```

Ces en-têtes sont lisibles par le client, mais ils ne sont pas encore un
standard stable à la date de vérification. Le code `429` et l'en-tête
`Retry-After` sont, eux, définis par les RFC HTTP. On documente donc le
comportement et on ne prétend pas qu'il est universel.

### 4.2 Réponse de refus

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/problem+json
Retry-After: 1

{
  "type": "https://exemple.test/problem/trop-de-requetes",
  "title": "Trop de requêtes",
  "status": 429,
  "detail": "La limite de 100 requêtes par minute est atteinte.",
  "instance": "/v1/articles",
  "retry_after_secondes": 1
}
```

### 4.3 Administration

| Méthode | Route | Rôle | Droits |
|---|---|---|---|
| `GET` | `/v1/limits/{scope}/{subject}` | lire une politique | administrateur |
| `PUT` | `/v1/limits/{scope}/{subject}` | changer une politique | administrateur |
| `DELETE` | `/v1/limits/{scope}/{subject}` | revenir au défaut | administrateur |

```json
{
  "scope": "api_key",
  "subject": "cle_123",
  "limit_count": 100,
  "burst": 20,
  "window_seconds": 60
}
```

L'administration doit être elle-même limitée et journalisée : sinon un
administrateur compromis peut augmenter tous les quotas.

---

## 5. Modèle de données

### 5.1 État chaud dans Redis

Une clé par sujet :

```text
rl:{scope}:{subject}
```

Valeur : un petit hachage avec les jetons restants et l'horodatage du dernier
remplissage.

```text
tokens      = 7.4
last_refill = 1764931200000
```

Le calcul doit être atomique. On utilise un script Lua exécuté par Redis :
lecture de l'heure Redis, calcul des jetons, écriture, puis réponse. Une
opération `GET` suivie d'une opération `SET` côté application crée une course
entre deux instances et laisse passer trop de requêtes.

Pseudo-script :

```text
lire tokens et last_refill
maintenant = heure de Redis
écoulé = maintenant - last_refill
tokens = min(burst, tokens + écoulé × débit)
si tokens >= 1 alors
  tokens = tokens - 1
  autoriser
sinon
  refuser
fin
écrire tokens et maintenant
retourner tokens et délai
```

### 5.2 Configuration dans PostgreSQL

```sql
CREATE TABLE rate_limit_policies (
  id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope           text NOT NULL,
  subject         text NOT NULL,
  limit_count     integer NOT NULL CHECK (limit_count > 0),
  burst           integer NOT NULL CHECK (burst > 0),
  window_seconds  integer NOT NULL CHECK (window_seconds > 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (scope, subject)
);
```

La base garde la vérité des politiques. Les instances gardent une copie locale
avec un TTL court, ou Redis garde une copie, pour éviter une lecture PostgreSQL
à chaque requête.

### 5.3 Ce qu'on ne stocke pas

- Pas de journal de chaque requête refusée : trop cher et trop personnel.
- Pas de mot de passe, de jeton ou d'adresse complète dans une clé Redis.
- Pas d'adresse IP brute si une empreinte suffit ; mais une empreinte d'IP peut
  empêcher de retrouver l'attaquant. Le choix doit être écrit.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Client"] --> LB["Répartiteur de charge"]
    LB --> G1["Passerelle 1<br/>limiteur"]
    LB --> G2["Passerelle 2<br/>limiteur"]
    G1 -->|"script Lua"| R[("Redis<br/>3 partitions<br/>2 réplicas")]
    G2 -->|"script Lua"| R
    G1 --> API1["API"]
    G2 --> API2["API"]
    G1 -.->|"cache local des politiques"| P[("PostgreSQL<br/>politiques")]
    G2 -.-> P
    ADMIN["Administrateur"] -->|"PUT /v1/limits"| API1
    API1 -->|"écrire la politique"| P
```

### 6.1 Chemin d'une requête

1. Le client appelle une route.
2. La passerelle identifie le sujet : compte, clé d'API ou IP.
3. Elle lit la politique dans son cache local.
4. Elle exécute le script Lua sur la partition Redis du sujet.
5. Si la requête est autorisée, elle ajoute les en-têtes et transmet à l'API.
6. Sinon, elle répond `429` avec `Retry-After`.

### 6.2 Panne de Redis

Trois stratégies possibles :

| Stratégie | Effet | Risque |
|---|---|---|
| Ouvrir (fail-open) | on laisse passer | un abus passe pendant la panne |
| Fermer (fail-closed) | on refuse tout | une panne interne devient une panne client |
| Local dégradé | chaque instance limite avec son compteur local | la limite globale devient approximative |

Le choix dépend du service. Pour une API de lecture publique, on peut ouvrir et
alerter. Pour une création de compte ou un paiement, on peut fermer ou passer en
mode très strict. Ce n'est pas une décision technique unique : c'est une
décision produit et sécurité, à écrire.

---

## 7. Choix et compromis

### 7.1 Algorithmes

| Algorithme | Avantage | Défaut | Usage |
|---|---|---|---|
| Fenêtre fixe | simple, peu de mémoire | jusqu'à deux fois la limite à la frontière | premier jet |
| Journal glissant | précis | mémoire proportionnelle aux requêtes | quotas faibles et précis |
| Compteur glissant | bon compromis | approximation | API générale |
| Seau à jetons | autorise un pic, remplit en douceur | deux paramètres à régler | API publique |
| Seau percé | sortie régulière | peut ajouter de l'attente | protection d'un service aval |

Choix proposé : **seau à jetons** avec `limit_count` et `burst`. Il autorise le
pic légitime et garde un débit moyen contrôlé.

### 7.2 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Emplacement de l'état | Redis partagé | mémoire locale seule | la limite doit être globale |
| Atomicité | script Lua | `GET` puis `SET` | éviter la course |
| Identité | clé d'API, sinon compte, sinon IP | IP seule | plusieurs clients derrière une IP |
| Panne Redis | mode dégradé local + alerte | arrêt total | disponibilité |
| Politiques | PostgreSQL + cache | fichier de configuration | changement sans redéploiement |
| En-têtes | `RateLimit-*` + `Retry-After` | rien | aider le client à attendre |
| Multi-région | non au départ | compteur global multi-région | latence et cohérence |

### 7.3 Clé chaude

Une seule clé peut recevoir 50 000 requêtes/s. Une partition Redis peut ne pas
suffire. Mesures :

- découper la clé en sous-compteurs (`rl:key:123:0` à `rl:key:123:9`) et
  autoriser `limite / 10` par sous-compteur ;
- autoriser un petit cache local pour les clients très chauds, avec un budget
  global ;
- protéger d'abord la ressource aval, par exemple avec une file bornée.

Chaque solution rend la limite approximative. Il faut choisir entre exactitude
et débit.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Identité | Usurpation d'une clé | clé longue, rotation, révocation |
| IP | Fausse IP via un en-tête | ne faire confiance qu'au proxy connu |
| Compteur | Contournement par plusieurs clés | quota par compte en plus de la clé |
| Administration | Abus de pouvoir | rôle séparé, journal, MFA |
| Redis | Accès direct | réseau privé, mot de passe, TLS, ACL |
| Service | Déni de service | limite globale, file bornée, arrêt propre |
| Journal | Fuite de données | pas de clé complète, pas d'IP en clair |
| Client | Tempête de nouvelles tentatives | `Retry-After`, pas de relance immédiate |

### 8.2 Points sensibles

- **IP derrière un proxy** : ne lire `X-Forwarded-For` que si le proxy est connu
  et configuré pour l'écraser. Sinon un client choisit son IP.
- **Énumération** : la réponse `429` ne doit pas révéler si un compte existe.
- **Coût** : refuser une requête doit coûter moins cher que la servir.
- **Clé d'API** : ne jamais la journaliser en clair ; stocker une empreinte.
- **Redis** : ne pas l'exposer sur Internet ; désactiver ou renommer les
  commandes dangereuses ; utiliser ACL et TLS si le réseau n'est pas sûr.
- **Données personnelles** : une IP est une donnée personnelle ; limiter la
  durée et la finalité.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| 101 requêtes en une minute | la 101e reçoit `429` |
| Deux instances, même clé | le total ne dépasse pas la limite |
| Redis arrêté | mode dégradé annoncé, pas de boucle infinie |
| `X-Forwarded-For` forgé | ignoré si le proxy ne le garantit pas |
| Politique modifiée | prise en compte sans redéploiement |
| Clé inconnue | limite par IP ou refus, jamais illimitée |
| Requête administrateur sans MFA | refus |
| Script Lua avec un très grand nombre | temps borné |

---

## 9. Lien avec notre code

Le projet B05 contient déjà un limiteur simple, dans
[`../nestjs/B05-authentification/`](../nestjs/B05-authentification) :

- `src/auth/auth.service.ts:36` définit une fenêtre de 15 minutes ;
- `src/auth/auth.service.ts:37` définit un maximum de 5 essais ;
- `src/auth/auth.service.ts:62` calcule le début de la fenêtre ;
- `src/auth/auth.service.ts:67` compte les échecs récents ;
- `src/auth/auth.service.ts:69` refuse au-delà du seuil ;
- `src/auth/auth.service.ts:89` enregistre un échec ;
- `src/auth/auth.service.ts:93` réinitialise après succès ;
- `src/auth/auth.service.ts:180` calcule le délai `Retry-After` ;
- `src/base-de-donnees/entites/tentative-connexion.entity.ts:8` stocke une ligne
  par échec avec une empreinte d'e-mail ;
- `src/auth/infrastructure/depot-tentative-connexion.typeorm.ts:17` contient le
  comptage, l'enregistrement et la réinitialisation.

Ce limiteur est une **fenêtre fixe par e-mail haché, stockée dans PostgreSQL**.
Il est adapté à la connexion : le volume est faible, l'exactitude compte, et on
ne veut pas ajouter Redis pour cette fonction. Ses limites sont écrites dans
`docs/06-authentification.md:218` : pas de limite par IP, et le stockage grossit
avec les échecs.

L'exercice généralise ce limiteur :

| Point | B05 aujourd'hui | Exercice 02 |
|---|---|---|
| Sujet | e-mail haché | clé d'API, compte ou IP |
| Stockage | PostgreSQL | Redis + PostgreSQL pour les politiques |
| Algorithme | fenêtre fixe | seau à jetons |
| Atomicité | requêtes SQL | script Lua |
| Panne | la base est déjà nécessaire | mode dégradé à décider |

Un envoi d'e-mails par lots, décrit à titre d'exemple, fixe une taille de lot
(5) et enregistre le statut de chaque envoi. Ce n'est pas un limiteur de
requêtes : c'est un contrôle de débit pour rester sous une limite de temps. On
ne confond pas les deux.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : protéger l'API des rafales et des abus, avec une limite globale
   sur plusieurs instances.
2. **Échelle** : 50 000 requêtes/s au pic, 4 instances, donc 12 500/s par
   instance. Un seau de 100 requêtes par minute et un pic de 20 se remplit à
   1,67 jeton/s.
3. **État** : 2 000 000 de clés × 100 octets = 200 Mo, 400 Mo avec deux réplicas.
4. **Algorithme** : seau à jetons, car il autorise un pic légitime et garde un
   débit moyen.
5. **Atomicité** : script Lua dans Redis, une seule aller-retour, heure lue côté
   Redis pour éviter les dérives d'horloge.
6. **API** : en-têtes `RateLimit-*`, `Retry-After`, erreur RFC 9457, API
   d'administration protégée.
7. **Données** : Redis pour l'état chaud, PostgreSQL pour les politiques ;
   aucun journal de requête.
8. **Panne** : mode dégradé local avec alerte, ou fail-closed pour les routes
   sensibles. La décision est écrite par route.
9. **Sécurité** : IP de confiance, clé non journalisée, Redis isolé, quota par
   compte en plus de la clé.
10. **Mesure** : latence ajoutée, opérations Redis, taux de 429, clés chaudes.

### 10.2 Ce qui distingue une bonne réponse

- Elle ne compte pas dans la mémoire de chaque instance sans le dire.
- Elle explique la course entre `GET` et `SET`.
- Elle distingue le limiteur de la protection contre la surcharge : un limiteur
  par client ne remplace pas une file bornée.
- Elle choisit un comportement en panne, au lieu de laisser « ça dépend ».
- Elle nomme la clé chaude.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Compteur local seul | la limite globale devient fausse |
| `INCR` puis `EXPIRE` en deux commandes | course et clé sans expiration ; script Lua |
| Fenêtre fixe sans parler du double pic | expliquer la frontière |
| Limiter par IP seulement | plusieurs clients partagent une IP |
| Répondre `429` sans `Retry-After` | le client revient tout de suite |
| Faire confiance à `X-Forwarded-For` | usurpation d'IP |
| Oublier la panne Redis | soit panne totale, soit abus total |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Fenêtre fixe ou seau à jetons ?

**Réponse.** La fenêtre fixe est simple et peu coûteuse, mais elle autorise
jusqu'à deux fois la limite à la frontière entre deux fenêtres : 100 requêtes
juste avant la fin, puis 100 juste après. Le journal glissant est précis mais
coûteux en mémoire. Le compteur glissant est un bon compromis. Le seau à jetons
autorise un pic borné et remplit en douceur ; il demande deux paramètres, la
limite moyenne et le pic. Pour une API publique, je choisis le seau à jetons.
Pour une connexion, une fenêtre fixe simple comme dans B05 suffit.

### Question 2 — Comment rends-tu le comptage atomique sur plusieurs instances ?

**Réponse.** Je ne fais pas `GET` puis `SET` côté application : deux instances
pourraient lire la même valeur et laisser passer deux requêtes. J'exécute un
script Lua dans Redis. Le script lit l'heure de Redis, calcule les jetons,
décide, écrit et renvoie le résultat en une seule opération atomique. Cela évite
aussi de dépendre de l'horloge des machines. Je borne le temps du script et je
surveille son coût.

### Question 3 — Que fais-tu si Redis tombe ?

**Réponse.** Je décide par route. Pour une lecture publique, je peux laisser
passer et alerter, pour ne pas transformer une panne interne en panne totale.
Pour une création de compte ou un paiement, je préfère refuser ou appliquer une
limite locale très stricte. Dans les deux cas, j'évite la boucle de nouvelles
tentatives : le client reçoit un `Retry-After` raisonnable. Je prévois un
disjoncteur pour ne pas interroger Redis en boucle quand il est déjà en panne.
Je teste ce mode dégradé, sinon il n'existe que sur le papier.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| Stripe — Scaling your API with rate limiters | <https://stripe.com/blog/rate-limiters> | cas réel, plusieurs algorithmes |
| Cloudflare — rate limiting à grande échelle | <https://blog.cloudflare.com/counting-things-a-lot-of-different-things/> | comptage distribué |
| Redis — INCR | <https://redis.io/docs/latest/commands/incr/> | compteur simple et limites |
| Redis — Scripting with Lua | <https://redis.io/docs/latest/develop/programmability/eval-intro/> | atomicité |
| RFC 6585 — Additional HTTP Status Codes | <https://www.rfc-editor.org/rfc/rfc6585.html> | code 429 |
| MDN — 429 Too Many Requests | <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429> | usage pratique |
| AWS — Timeouts, retries, and backoff with jitter | <https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter> | éviter la tempête de reprises |
| AWS — Using load shedding to avoid overload | <https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload> | délestage et surcharge |
| OWASP — Denial of Service | <https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html> | menaces de disponibilité |
| OWASP API Security Top 10 2023 | <https://api-security.owasp.org/editions/2023/en/0x11-t10/> | consommation non limitée |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [01 — Raccourcisseur d'URL](01-raccourcisseur-url.md) · **Étape suivante :** [03 — Cache distribué](03-cache-distribue.md)
<!-- parcours-nav-footer:end -->
