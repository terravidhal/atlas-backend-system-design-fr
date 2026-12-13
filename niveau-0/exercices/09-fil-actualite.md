# 09 — Fil d'actualité

<!-- parcours-nav:start -->
> **Tu es ici : étape 24 sur 47 du parcours.** Bloc : Exercices, exercice 09.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : difficile.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une petite communauté veut un fil d'actualité : des personnes publient des
messages, en suivent d'autres, et voient un fil personnalisé. Le service doit :

- afficher les messages des personnes suivies, du plus récent au plus ancien ;
- rester rapide quand une personne suit beaucoup de comptes ;
- gérer les comptes très suivis, qui ont beaucoup plus de lecteurs que la moyenne ;
- permettre de bloquer ou masquer un compte ;
- retirer immédiatement un message supprimé du fil ;
- ne pas recalculer tout le fil à chaque ouverture ;
- encaisser un pic sans perdre de messages ;
- grandir sans être réécrit.

Un compte peut être public ou privé. Un message peut être public, réservé aux
abonnés, ou privé.

**Hors périmètre** : publicité, recommandation par apprentissage automatique,
messagerie privée, diffusion vidéo en direct, monétisation.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui publie, qui lit ? | Le débit d'écriture et de lecture n'est pas symétrique |
| Combien de personnes suivies en moyenne ? | Le coût du pré-calcul en dépend |
| Y a-t-il des comptes très suivis ? | Ils cassent un calcul naïf |
| Le fil est-il chronologique ou classé ? | Le classement ajoute du calcul et du stockage |
| Que voit-on quand un compte est bloqué ? | Il faut filtrer au bon endroit |
| Que devient un message supprimé ? | Le retirer de millions de fils est coûteux |
| Compte-t-on les vues ? | Chaque vue peut devenir une écriture |
| Quelles données personnelles ? | Abonnements, lectures, blocages, contenu |

### 02 — Cahier des charges minimal

| Question | Réponse attendue |
|---|---|
| Fonction obligatoire | publier, suivre, lire un fil paginé |
| Fonction obligatoire | retirer un message supprimé du fil |
| Fonction obligatoire | respecter les blocages et les comptes privés |
| Fonction obligatoire | absorber un pic de publication |
| Fonction optionnelle | classement par affinité |
| Critère d'acceptation | le fil s'ouvre en moins de 300 ms au p95 |
| Critère d'acceptation | un message publié apparaît en moins de 5 s pour un lecteur normal |
| Critère d'acceptation | un message supprimé disparaît du fil |
| Contrainte | un compte très suivi ne bloque pas la publication des autres |
| Refus | recalculer tout le fil à chaque ouverture |

**Règle** : une exigence sans critère observable n'est pas une exigence.

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**, pas une mesure réelle. La
dernière colonne indique comment les remplacer.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Comptes | 20 000 000 | compter la table |
| H-02 | Comptes actifs par jour | 8 000 000 | mesurer les connexions |
| H-03 | Lectures de fil par actif et par jour | 10 | mesurer l'application |
| H-04 | Messages publiés par jour | 2 000 000 | compter la table |
| H-05 | Abonnés moyens par auteur | 150 | mesurer les abonnements |
| H-06 | Facteur de pic | 3 fois la moyenne | mesurer l'heure chargée |
| H-07 | Messages par page de fil | 20 | décision produit |
| H-08 | Utilisateurs très actifs mis en cache | 2 000 000 | mesure |
| H-09 | Entrées de fil en cache par utilisateur | 200 | mesure |
| H-10 | Taille d'une entrée de fil en mémoire | 100 octets | mesure Redis |
| H-11 | Taille moyenne d'un message | 1 000 octets | mesurer la base |
| H-12 | Seuil de « compte très suivi » | 100 000 abonnés | décision produit |
| H-13 | Nombre de comptes très suivis | 500 | mesure |
| H-14 | Messages par jour de ces comptes | 5 000 | mesure |
| H-15 | Débit d'un worker de diffusion | 2 000 entrées/s | banc d'essai |
| H-16 | Durée de conservation du fil pré-calculé | 30 jours | décision produit |

### 3.2 Lectures

```text
lectures de fil par jour = 8 000 000 × 10
                         = 80 000 000
lectures moyennes/s      = 80 000 000 / 86 400
                         ≈ 926/s
pic                      = 926 × 3
                         = 2 778 lectures/s
```

### 3.3 Publications

```text
messages par jour = 2 000 000
messages/s        = 2 000 000 / 86 400
                  ≈ 23,1/s
pic               = 23,1 × 3
                  ≈ 69/s
```

### 3.4 Coût de la diffusion en écriture

Si chaque message est copié dans le fil de chaque abonné :

```text
entrées de fil par jour = 2 000 000 × 150
                        = 300 000 000
entrées/s en moyenne    = 300 000 000 / 86 400
                        ≈ 3 472/s
pic                     = 3 472 × 3
                        ≈ 10 417 entrées/s
```

C'est le cœur du problème : **une publication coûte 150 écritures**, alors
qu'une lecture ne coûte qu'une lecture. Le pré-calcul coûte cher en écriture.

### 3.5 Stockage du fil pré-calculé

```text
entrées par jour = 300 000 000
taille d'une entrée = 100 octets (identifiant + score + surcoût)
volume par jour = 300 000 000 × 100
                = 30 000 000 000 octets
                = 30 Go par jour
30 jours        = 900 Go
```

Ce chiffre montre qu'on ne garde pas tout. On borne le fil de chaque utilisateur
à quelques centaines d'entrées, et on recalcule le reste à la demande.

### 3.6 Cache des fils actifs

```text
utilisateurs en cache = 2 000 000
entrées par utilisateur = 200
entrées totales = 2 000 000 × 200
                = 400 000 000
mémoire = 400 000 000 × 100 octets
        = 40 000 000 000 octets
        = 40 Go
```

Si on mettait les 8 000 000 d'actifs en cache avec 500 entrées, on atteindrait
400 Go. On garde donc un cache borné aux utilisateurs très actifs, et les autres
paient un calcul à la lecture.

### 3.7 Comptes très suivis

Avec 500 comptes à plus de 100 000 abonnés, une seule publication peut viser des
millions de fils.

```text
si un compte a 10 000 000 d'abonnés
une publication = 10 000 000 d'écritures
à 2 000 écritures/s par worker = 5 000 s ≈ 83 minutes
```

Une diffusion en écriture pour ces comptes est donc inadaptée. On les traite
autrement : on ne copie pas leurs messages, on les **lit à la demande** quand un
abonné ouvre son fil.

### 3.8 Nombre de workers de diffusion

Pour les comptes normaux :

```text
entrées au pic = 10 417/s
capacité d'un worker = 2 000/s
workers = 10 417 / 2 000
        ≈ 5,2
donc 6 workers, plus 1 pour la panne = 7
```

### 3.9 Retard et arriéré

Si les workers s'arrêtent une minute au pic :

```text
arriéré = 10 417 × 60
        ≈ 625 000 entrées
temps de reprise avec 1 worker de marge = 625 000 / 2 000
                                        ≈ 313 s ≈ 5 minutes
```

Ce calcul justifie une alerte sur l'âge du message le plus ancien, pas seulement
sur la taille de la file.

### 3.10 Stockage des messages

```text
messages par jour = 2 000 000 × 1 000 octets
                  = 2 000 000 000 octets
                  = 2 Go par jour
30 jours          = 60 Go
avec index et marge × 1,5 ≈ 90 Go
```

### 3.11 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence d'ouverture du fil (p95, p99) | expérience réelle |
| retard de diffusion | fraîcheur du fil |
| âge de l'entrée la plus ancienne | détecter un blocage |
| taille du fil par utilisateur | ajuster la borne |
| taux de cache | savoir qui paie le calcul |
| abonnés par auteur | repérer les comptes très suivis |
| lectures par utilisateur | dimensionner le cache |
| suppressions en attente | vérifier la propagation |

---

## 4. API

### 4.1 Routes

| Méthode | Route | Rôle | Accès |
|---|---|---|---|
| `POST` | `/v1/messages` | publier | compte |
| `DELETE` | `/v1/messages/{id}` | supprimer | auteur |
| `GET` | `/v1/fil` | lire son fil | compte |
| `POST` | `/v1/abonnements/{id}` | suivre un compte | compte |
| `DELETE` | `/v1/abonnements/{id}` | ne plus suivre | compte |
| `GET` | `/v1/comptes/{id}/messages` | messages d'un compte | selon visibilité |
| `POST` | `/v1/blocages/{id}` | bloquer un compte | compte |

### 4.2 Publier

```http
POST /v1/messages
Authorization: Bearer <jeton>
Idempotency-Key: 9f2c-2026-12-05-001
Content-Type: application/json

{
  "corps": "Bonjour, je prête une perceuse ce week-end.",
  "visibilite": "abonnes"
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "m_01J...",
  "auteur_id": "u_123",
  "cree_le": "2026-12-05T10:00:00Z",
  "visibilite": "abonnes"
}
```

La clé d'idempotence évite de créer deux messages si le client réessaie après
une coupure réseau.

### 4.3 Lire le fil

```http
GET /v1/fil?limit=20&cursor=eyJ0IjoiMjAyNi0xMi0wNVQwOTo1OTowMFoifQ
```

```json
{
  "items": [
    {
      "id": "m_01J...",
      "auteur": { "id": "u_456", "nom": "Camille", "verifie": false },
      "corps": "Bonjour, je prête une perceuse ce week-end.",
      "cree_le": "2026-12-05T10:00:00Z"
    }
  ],
  "next_cursor": "eyJ0IjoiMjAyNi0xMi0wNVQwOTo1ODowMFoifQ"
}
```

On utilise un **curseur**, pas un numéro de page. Un fil change sans arrêt : une
pagination par `OFFSET` peut afficher deux fois le même message ou en sauter.

### 4.4 Supprimer

```http
DELETE /v1/messages/m_01J...
Authorization: Bearer <jeton>
```

```http
HTTP/1.1 204 No Content
```

La suppression est logique d'abord : on pose une date `supprime_le`. Le fil
filtre les messages supprimés et une tâche retire les copies en cache.

### 4.5 Codes d'erreur

| Cas | Code | `type` |
|---|---:|---|
| Non authentifié | 401 | `.../authentification-requise` |
| Message d'un autre compte | 404 | `.../message-introuvable` |
| Compte bloqué | 403 | `.../acces-refuse` |
| Message trop long | 422 | `.../message-trop-long` |
| Trop de publications | 429 | `.../trop-de-publications` |

---

## 5. Modèle de données

### 5.1 Comptes, abonnements, messages

```sql
CREATE TABLE comptes (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom         text NOT NULL,
  prive       boolean NOT NULL DEFAULT false,
  cree_le     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE abonnements (
  abonne_id   bigint NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  suivi_id    bigint NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  cree_le     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (abonne_id, suivi_id),
  CHECK (abonne_id <> suivi_id)
);

CREATE INDEX abonnements_suivi_idx ON abonnements (suivi_id);

CREATE TABLE messages (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  auteur_id   bigint NOT NULL REFERENCES comptes(id),
  corps       text NOT NULL,
  visibilite  text NOT NULL CHECK (visibilite IN ('public', 'abonnes', 'prive')),
  cree_le     timestamptz NOT NULL DEFAULT now(),
  supprime_le timestamptz NULL,
  CHECK (length(corps) <= 5000)
);

CREATE INDEX messages_auteur_cree_idx
  ON messages (auteur_id, cree_le DESC)
  WHERE supprime_le IS NULL;
```

### 5.2 Blocages et masquages

```sql
CREATE TABLE blocages (
  bloqueur_id bigint NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  bloque_id   bigint NOT NULL REFERENCES comptes(id) ON DELETE CASCADE,
  cree_le     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (bloqueur_id, bloque_id)
);
```

Un blocage est lu au moment de construire le fil, pas seulement à l'abonnement.
Bloquer doit retirer immédiatement les messages déjà présents.

### 5.3 Boîte de sortie pour la diffusion

```sql
CREATE TABLE outbox_diffusion (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message_id bigint NOT NULL,
  auteur_id  bigint NOT NULL,
  cree_le    timestamptz NOT NULL DEFAULT now(),
  traite_le  timestamptz NULL
);

CREATE INDEX outbox_diffusion_a_traiter_idx
  ON outbox_diffusion (cree_le)
  WHERE traite_le IS NULL;
```

Le message et l'ordre de diffusion sont écrits dans la même transaction. Un
relais lit les lignes non traitées et les envoie aux workers.

### 5.4 Fil pré-calculé

Deux choix :

- **Redis** : un ensemble trié par utilisateur, score = date ou score de
  classement. Très rapide, mais la mémoire coûte cher.
- **PostgreSQL** : une table `fil_entrees (abonne_id, message_id, score)`. Plus
  simple à sauvegarder, plus lent.

Choix proposé : **Redis pour le fil chaud**, avec une table PostgreSQL comme
journal de reconstruction. On garde au plus 200 entrées par utilisateur en
mémoire.

```text
clé    : fil:{abonne_id}
type   : sorted set
score  : date de publication en millisecondes
membre : message_id
borne  : ZREMRANGEBYRANK pour ne garder que les 200 plus récents
```

### 5.5 Lecture des comptes très suivis

On ne copie pas leurs messages. On tient une liste des comptes très suivis que
chaque utilisateur suit, et au moment de lire le fil, on fusionne :

1. les entrées pré-calculées des comptes normaux ;
2. les derniers messages des comptes très suivis, lus directement.

Cette fusion garde le fil frais sans écrire des millions de lignes.

### 5.6 Suppression et tombstones

Une suppression ne doit pas laisser un message visible. On écrit
`supprime_le`, on filtre à la lecture, puis on retire les entrées de cache. Pour
un message très partagé, on peut garder un **tombstone** pendant un temps court :
la lecture renvoie « supprimé » au lieu de laisser un trou inexpliqué.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    A["Auteur"] -->|"POST /v1/messages"| API["API messages"]
    API -->|"transaction"| PG[("PostgreSQL<br/>messages<br/>abonnements<br/>outbox")]
    PG -->|"relais outbox"| Q["File de diffusion"]
    Q --> W1["Worker diffusion"]
    Q --> W2["Worker diffusion"]
    W1 -->|"ZADD borné"| R[("Redis<br/>fils chauds")]
    W2 -->|"ZADD borné"| R
    L["Lecteur"] -->|"GET /v1/fil"| FAPI["API fil"]
    FAPI -->|"lire le fil chaud"| R
    FAPI -->|"fusion"| CELEB["Messages des comptes<br/>très suivis"]
    CELEB --> PG
    FAPI -->|"filtrer blocages<br/>et suppressions"| PG
    FAPI -->|"réponse paginée"| L
    FAPI -.->|"cache miss"| PG
    R -.->|"TTL et borne"| R
```

### 6.1 Chemin de publication

1. L'auteur publie un message.
2. La même transaction écrit le message et une ligne d'outbox.
3. L'API répond `201` sans attendre la diffusion.
4. Le relais pousse l'ordre dans la file.
5. Un worker lit les abonnés de l'auteur.
6. Pour chaque abonné normal, il ajoute l'identifiant du message dans son fil
   Redis et borne la taille.
7. Pour un compte très suivi, il n'écrit rien : la lecture le fera.
8. En cas d'échec, le message reste dans la file et sera repris.

### 6.2 Chemin de lecture

1. Le lecteur demande son fil avec un curseur.
2. L'API lit les entrées du fil chaud dans Redis.
3. Elle ajoute les derniers messages des comptes très suivis.
4. Elle filtre les blocages, les comptes privés non autorisés et les messages
   supprimés.
5. Elle renvoie la page et un curseur.

### 6.3 Suppression

1. L'auteur supprime son message.
2. On pose `supprime_le` et on écrit un ordre de retrait.
3. Les workers retirent l'entrée des fils en cache.
4. La lecture filtre de toute façon les messages supprimés.
5. Une purge supprime les données après le délai légal.

---

## 7. Choix et compromis

### 7.1 Diffusion en écriture ou en lecture

| Sujet | Diffusion en écriture | Diffusion en lecture |
|---|---|---|
| Latence de lecture | très faible | dépend du nombre de suivis |
| Coût d'écriture | élevé (un par abonné) | faible |
| Comptes très suivis | explose | géré naturellement |
| Fraîcheur | avance lente | immédiate |
| Stockage | important | faible |

Choix proposé : **hybride**. Diffusion en écriture pour les comptes normaux,
diffusion en lecture pour les comptes très suivis. C'est le compromis qui tient
les deux extrêmes.

### 7.2 Chronologique ou classé

| Sujet | Chronologique | Classé |
|---|---|---|
| Simplicité | forte | faible |
| Fraîcheur | immédiate | dépend du score |
| Qualité perçue | dépend de l'utilisateur | meilleure si bien réglé |
| Coût | faible | calcul et données de clic |

Choix proposé : **chronologique au départ**, avec un champ de score prêt pour
plus tard. On n'ajoute pas de classement sans données et sans mesure.

### 7.3 Redis ou PostgreSQL pour le fil

| Sujet | Redis | PostgreSQL |
|---|---|---|
| Vitesse | très bonne | bonne |
| Mémoire | chère | disque |
| Sauvegarde | à prévoir | native |
| Reconstruction | possible depuis la base | directe |

Choix proposé : **Redis pour le fil chaud**, PostgreSQL comme source de vérité
et journal de reconstruction.

### 7.4 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Diffusion | hybride | tout en écriture | comptes très suivis |
| Pagination | curseur | `OFFSET` | fil mouvant |
| Source de vérité | PostgreSQL | Redis seul | durabilité |
| File | durable | mémoire du processus | reprise après panne |
| Suppression | logique + purge | suppression immédiate | cohérence et preuve |
| Blocage | filtre à la lecture | retirer à l'abonnement | effet immédiat |
| Cache | borné par utilisateur | illimité | mémoire |
| Classement | chronologique | apprentissage | pas de données |

### 7.5 Quand changer d'avis

- Si le retard de diffusion dépasse le seuil, on ajoute des workers ou on
  regroupe les écritures.
- Si la lecture des comptes très suivis coûte trop, on met en cache leurs
  derniers messages.
- Si le fil chaud coûte trop cher, on réduit sa taille ou on ne garde que les
  utilisateurs actifs.
- Si les blocages ne sont pas immédiats, on invalide le fil à chaque blocage.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Compte | Usurpation d'identité | authentification, session, jeton |
| Message | Publication au nom d'un autre | contrôle de l'auteur |
| Message | Injection HTML ou script | échappement, pas de HTML brut |
| Fil | Fuite d'un compte privé | filtre de visibilité à la lecture |
| Fil | Contournement d'un blocage | filtre des deux côtés |
| Service | Spam et robots | limite de publication, vérification |
| Service | Extraction massive du fil | quotas, pagination bornée |
| Suppression | Message supprimé encore visible | filtre + retrait du cache |
| Web | CSRF sur les actions | jeton anti-CSRF, cookie adapté |
| Journal | Fuite de contenu privé | pas de contenu dans les journaux |

### 8.2 Points sensibles

- **Visibilité** : un message « abonnés » ne doit sortir que pour un abonné
  autorisé. Le filtre doit être dans la requête, pas seulement dans l'interface.
- **Blocage** : si A bloque B, B ne doit pas voir A et A ne doit pas voir B. On
  filtre dans les deux sens.
- **HTML** : le corps du message est du texte. Si on autorise un format enrichi,
  on utilise une liste blanche de balises et on échappe le reste.
- **Suppression** : le cache peut garder une copie. La lecture doit filtrer, et
  un ordre de retrait doit nettoyer le cache. On mesure le délai de disparition.
- **Spam** : une limite par compte et par IP, une vérification du compte, et une
  détection des schémas répétitifs. On ne bloque pas un compte légitime qui
  publie beaucoup une fois.
- **Extraction** : le fil est privé, mais un compte peut suivre beaucoup de
  personnes et copier. On borne la pagination et on détecte les rythmes
  anormaux.
- **Données personnelles** : abonnements, blocages et lectures sont sensibles.
  On limite la conservation et l'accès. On ne met pas le contenu privé dans les
  journaux.
- **CSRF** : les actions comme suivre, bloquer ou supprimer passent par des
  requêtes authentifiées. On protège avec un jeton ou un cookie `SameSite`.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Lire le fil d'un autre | refusé ou filtre |
| Message d'un compte privé non suivi | absent |
| Compte bloqué | absent dans les deux sens |
| Message supprimé | absent après le délai |
| Message avec `<script>` | échappé |
| 1 000 publications en une minute | `429` |
| Curseur forgé | refusé ou ignoré |
| `limit=100000` | borné |
| Abonnement à soi-même | refusé |
| Rejeu de publication avec la même clé | un seul message |
| Worker arrêté | reprise sans perte |

---

## 9. Lien avec notre code

Il n'existe pas encore de fil d'actualité dans nos dépôts. Deux briques déjà
écrites montrent le point de départ et la limite.

**Pagination par décalage dans B04** :

- `../nestjs/B04-reponses-serialisation/src/catalogue/infrastructure/depot-materiel.typeorm.ts:24`
  à `:28` : `findAndCount` avec `skip` et `take`.
- `../nestjs/B02-base-de-donnees-orm/migrations/1764850100000-AjouterContraintesEtIndex.ts`
  crée l'index `materiel_cree_le_idx`, qui sert un tri chronologique.

Un fil d'actualité qui change en permanence ne peut pas utiliser `OFFSET` sans
risque de doublon ou de trou. On garde l'idée de l'index sur la date, mais on
passe à un curseur.

**Liste triée dans Certifstudio** :

- `lib/certs/registry-export.ts:82` à `:84` : `orderBy(issuedAt desc)` avec
  `limit(PAGE_SIZE)` et `offset`. `PAGE_SIZE = 50` (`:15`).

C'est un bon modèle pour un registre stable. Pour un fil, la même requête
coûterait plus cher à chaque page profonde, et le contenu bougerait entre deux
pages.

**Identité et droits** : on réutilise l'authentification et la session de
[`../nestjs/B05-authentification/`](../nestjs/B05-authentification).
Le contrôle du propriétaire d'un message suit le même principe que le contrôle
d'une ressource dans B05.

Ce qui manque et qu'il faudrait écrire : la table d'abonnements, l'outbox de
diffusion, les workers, le fil Redis borné, la fusion des comptes très suivis,
la propagation des suppressions et des blocages.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : publier, suivre, lire un fil personnalisé, retirer un message
   supprimé, respecter blocages et comptes privés.
2. **Échelle** : 80 000 000 de lectures et 2 000 000 de messages par jour, soit
   environ 926 lectures/s et 23 messages/s en moyenne, 2 778 et 69/s au pic.
3. **Diffusion** : 150 abonnés en moyenne donnent 300 000 000 d'entrées par jour,
   soit environ 3 472/s et 10 417/s au pic. C'est le coût dominant.
4. **Hybride** : diffusion en écriture pour les comptes normaux, en lecture pour
   les comptes très suivis. Un compte à 10 000 000 d'abonnés ne peut pas être
   copié.
5. **Cache** : 2 000 000 d'utilisateurs × 200 entrées × 100 octets = 40 Go.
   On ne met pas tout le monde en cache.
6. **API** : publication idempotente, fil paginé par curseur, suppression
   logique, routes d'abonnement et de blocage.
7. **Données** : comptes, abonnements, messages, blocages, outbox. Redis pour le
   fil chaud, PostgreSQL comme source de vérité.
8. **Fiabilité** : file durable, workers idempotents, reprise après panne,
   alerte sur l'âge du message le plus ancien.
9. **Sécurité** : visibilité et blocage filtrés à la lecture, contenu échappé,
   quotas anti-spam, CSRF, minimisation des journaux.
10. **Mesure** : latence du fil, retard de diffusion, taille du cache, abonnés
    par auteur, délai de disparition d'un message supprimé.

### 10.2 Ce qui distingue une bonne réponse

- Elle calcule le coût de la diffusion au lieu de dire « on pré-calcule ».
- Elle nomme le problème des comptes très suivis et propose l'hybride.
- Elle choisit un curseur, pas `OFFSET`.
- Elle traite la suppression et le blocage comme des filtres de lecture.
- Elle borne le cache et explique qui paie le calcul.
- Elle mesure le retard, pas seulement le débit.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Tout pré-calculer pour tout le monde | hybride, borne, cache ciblé |
| Recopier un message à 10 000 000 d'abonnés | diffusion en lecture |
| Pagination par `OFFSET` | curseur |
| Compter sur le cache seul comme source | PostgreSQL source de vérité |
| Oublier de filtrer les comptes privés | filtre dans la requête |
| Supprimer seulement en base | retirer du cache + filtre |
| Une file en mémoire | file durable |
| Aucune alerte sur le retard | âge du plus ancien message |
| Garder tout le contenu dans les journaux | minimiser |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Diffusion en écriture ou en lecture ?

**Réponse.** Les deux, selon le compte. Pour un compte normal, je pré-calcule le
fil de ses abonnés : la lecture devient très rapide. Pour un compte très suivi,
je ne pré-calcule pas, car une publication créerait des millions d'écritures. Je
lis ses derniers messages à la demande et je les fusionne avec le fil
pré-calculé. Je mesure le retard de diffusion et la latence de lecture pour
ajuster le seuil. Ce seuil n'est pas une constante sacrée : il dépend du coût
d'écriture, de la mémoire et du nombre d'abonnés. L'hybride évite les deux
extrêmes.

### Question 2 — Comment classes-tu le fil et comment le gardes-tu frais ?

**Réponse.** Je commence chronologique, parce que c'est simple et prévisible. Je
stocke un score prêt pour un classement futur, mais je n'ajoute pas
d'apprentissage sans données. La fraîcheur vient de la diffusion : un message
normal est copié dans les fils par des workers, avec un petit retard mesuré. Un
message d'un compte très suivi est lu à la demande, donc immédiat. Je surveille
l'âge du message le plus ancien dans la file. Si le retard grandit, j'ajoute des
workers ou je regroupe les écritures. Je ne promets pas un temps réel que la
file ne peut pas tenir.

### Question 3 — Comment fais-tu disparaître un message supprimé de tous les fils ?

**Réponse.** Je pose d'abord une date de suppression dans la source de vérité,
puis j'écris un ordre de retrait. La lecture filtre de toute façon les messages
supprimés : même si une copie reste dans un cache, elle n'est pas affichée. Les
workers retirent ensuite l'entrée des fils en cache. Pour un message très
partagé, je peux écrire un tombstone pour expliquer le retrait. Je mesure le
délai entre la suppression et la disparition effective. La suppression en base
seule ne suffit pas, et le cache seul ne suffit pas non plus : il faut le filtre
et le nettoyage.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| Microsoft — Materialized View Pattern | <https://learn.microsoft.com/en-us/azure/architecture/patterns/materialized-view> | pré-calculer une vue pour lire vite |
| Microsoft — CQRS Pattern | <https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs> | séparer lecture et écriture |
| PostgreSQL — Materialized Views | <https://www.postgresql.org/docs/current/rules-materializedviews.html> | vue matérialisée dans la base |
| Redis — Sorted sets | <https://redis.io/docs/latest/develop/data-types/sorted-sets/> | fil trié et borné en mémoire |
| Apache Kafka — Introduction | <https://kafka.apache.org/intro> | file durable et diffusion |
| RFC 9111 — HTTP Caching | <https://www.rfc-editor.org/rfc/rfc9111.html> | cache HTTP et fraîcheur |
| AWS Builder Center — Caching challenges and strategies | <https://aws.amazon.com/builders-library/caching-challenges-and-strategies/> | stratégies de cache |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |
| System Design Primer | <https://github.com/donnemartin/system-design-primer> | vocabulaire et estimations |
| System Design 101 | <https://github.com/ByteByteGoHq/system-design-101> | schémas mentaux |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [08 — Recherche et autocomplétion](08-recherche-autocompletion.md) · **Étape suivante :** [10 — Réservation et billetterie](10-reservation-billetterie.md)
<!-- parcours-nav-footer:end -->
