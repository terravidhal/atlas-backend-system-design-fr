# 10 — Réservation et billetterie

<!-- parcours-nav:start -->
> **Tu es ici : étape 25 sur 47 du parcours.** Bloc : Exercices, exercice 10.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : difficile.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Un lieu organise des ateliers et des spectacles. Il veut vendre des places en
ligne. Le service doit :

- afficher un événement et le nombre de places restantes ;
- réserver une ou plusieurs places pendant un temps limité ;
- transformer une réservation en commande payée ;
- ne jamais vendre plus de places que la capacité ;
- libérer les places d'une réservation abandonnée ;
- encaisser un paiement sans double débit ;
- gérer une annulation et un remboursement ;
- absorber l'ouverture des ventes, où tout le monde arrive en même temps ;
- rester équitable entre les acheteurs ;
- limiter les robots et la revente abusive.

Deux modèles de places existent : **placement libre** (une catégorie avec un
nombre de places) et **placement numéroté** (un siège précis).

**Hors périmètre** : recommandation d'événements, programme de fidélité,
marketplace de revente entre particuliers, billet physique.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui achète, qui organise ? | Droits et débit différents |
| Places libres ou sièges numérotés ? | Le modèle de données change |
| Combien de temps garder une place ? | Trop court : abandon ; trop long : blocage |
| Que se passe-t-il si le paiement échoue ? | Il faut libérer la place |
| Comment prouver qu'un billet est valable ? | Code unique, vérification à l'entrée |
| Quelles données personnelles ? | Nom, e-mail, moyen de paiement |
| Quelles obligations de remboursement ? | Délais, frais, preuve |
| Quel est le risque de revente ? | Bots, files d'attente, prix |
| Comment définir l'équité ? | Premier arrivé, loterie, file d'attente |

### 02 — Cahier des charges minimal

| Question | Réponse attendue |
|---|---|
| Fonction obligatoire | réserver, payer, annuler, rembourser |
| Fonction obligatoire | ne jamais dépasser la capacité |
| Fonction obligatoire | libérer les places après expiration |
| Fonction obligatoire | empêcher le double débit |
| Fonction optionnelle | file d'attente équitable |
| Critère d'acceptation | 0 place vendue au-delà de la capacité |
| Critère d'acceptation | une place réservée non payée est libérée après 10 min |
| Critère d'acceptation | un rejeu de paiement ne débite qu'une fois |
| Contrainte | l'ouverture des ventes ne fait pas tomber le service |
| Refus | faire confiance au prix envoyé par le client |

**Règle** : une exigence sans critère observable n'est pas une exigence.

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**, pas une mesure réelle. La
dernière colonne dit comment les remplacer.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Billets vendus par jour | 500 000 | compter les commandes |
| H-02 | Capacité d'un événement populaire | 100 000 | décision de l'organisateur |
| H-03 | Acheteurs à l'ouverture | 1 000 000 | mesure de la campagne |
| H-04 | Durée de l'arrivée à l'ouverture | 2 minutes | mesure |
| H-05 | Débit admis par la salle d'attente | 500 achats/s | réglage mesuré |
| H-06 | Durée d'une réservation | 10 minutes | décision produit |
| H-07 | Part des réservations qui deviennent des commandes | 20 % | mesure |
| H-08 | Lectures de disponibilité par achat | 20 | mesure |
| H-09 | Taille d'une ligne de réservation | 300 octets | mesurer la table |
| H-10 | Latence du fournisseur de paiement | 400 ms | mesure |
| H-11 | Part de webhooks rejoués | 5 % | mesure |
| H-12 | Événements en vente simultanée | 100 | mesure |
| H-13 | Taille d'une place dans l'inventaire | 100 octets | mesure |

### 3.2 Débit moyen

```text
billets par jour = 500 000
secondes par jour = 86 400
billets/s en moyenne = 500 000 / 86 400
                     ≈ 5,8 billets/s
```

### 3.3 Ouverture des ventes

```text
acheteurs à l'ouverture = 1 000 000
durée = 2 minutes = 120 secondes
requêtes d'arrivée = 1 000 000 / 120
                   ≈ 8 333 requêtes/s
```

Ce n'est pas le débit de vente : c'est le débit de **connexion**. La salle
d'attente le réduit avant d'atteindre la billetterie.

### 3.4 Salle d'attente

Avec un débit admis de 500 achats/s :

```text
temps pour admettre 1 000 000 de personnes = 1 000 000 / 500
                                           = 2 000 s
                                           ≈ 33 minutes
```

Tout le monde n'achète pas : beaucoup partent avant. Mais ce calcul montre
qu'une file d'attente doit être dimensionnée et annoncée, pas cachée.

### 3.5 Réservations actives

```text
réservations créées/s = 500
durée de vie = 10 min = 600 s
réservations actives ≈ 500 × 600
                     = 300 000
mémoire ≈ 300 000 × 300 octets
        = 90 000 000 octets
        ≈ 90 Mo
```

### 3.6 Commandes et expirations

```text
commandes/s = 500 × 20 %
            = 100 commandes/s
réservations abandonnées/s = 500 - 100
                           = 400 libérations/s
```

Ces 400 libérations par seconde doivent être fiables : une place oubliée est une
place perdue.

### 3.7 Paiements en cours

```text
paiements simultanés = commandes/s × latence
                     = 100 × 0,4 s
                     = 40 paiements en cours
```

Le nombre de connexions au fournisseur reste faible. Le point dur n'est pas le
paiement, c'est la **mise à jour du stock**.

### 3.8 Contention sur une catégorie

Si chaque transaction verrouille la ligne de la catégorie pendant 2 ms :

```text
débit maximal d'une ligne = 1 / 0,002 s
                          = 500 transactions/s
```

À 500 achats/s, on est exactement à la limite. Ce calcul est une **hypothèse de
latence** : il faut mesurer. S'il est juste, il faut découper le stock ou passer
par une file.

### 3.9 Stockage

```text
par jour = 500 000 × 300 octets
         = 150 000 000 octets
         = 150 Mo
365 jours = 150 Mo × 365
          = 54 750 Mo
          ≈ 54,75 Go
avec index et marge × 2 ≈ 110 Go par an
```

### 3.10 Inventaire d'un événement

```text
places = 100 000 × 100 octets
       = 10 000 000 octets
       = 10 Mo par événement
100 événements = 1 000 Mo = 1 Go
```

### 3.11 Webhooks rejoués

```text
webhooks/s = 100
doublons = 100 × 5 %
         = 5/s
```

Cinq doublons par seconde suffisent à débiter deux fois un client si le
traitement n'est pas idempotent. On ne l'ignore pas.

### 3.12 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| places vendues vs capacité | détecter une survente |
| taux d'expiration des réservations | ajuster la durée |
| latence de la mise à jour du stock | trouver le goulot |
| temps d'attente dans la file | équité et expérience |
| taux d'échec de paiement | support et remboursement |
| doublons de webhook | vérifier l'idempotence |
| écart de rapprochement | argent manquant ou en trop |
| tentatives par acheteur | détecter les bots |

---

## 4. API

### 4.1 Routes

| Méthode | Route | Rôle | Accès |
|---|---|---|---|
| `GET` | `/v1/evenements/{id}` | détails | publique |
| `GET` | `/v1/evenements/{id}/disponibilite` | places restantes | publique |
| `POST` | `/v1/evenements/{id}/file` | entrer dans la salle d'attente | publique |
| `GET` | `/v1/file/{jeton}` | position et admission | publique |
| `POST` | `/v1/reservations` | bloquer des places | compte |
| `DELETE` | `/v1/reservations/{id}` | libérer | propriétaire |
| `POST` | `/v1/commandes` | payer une réservation | compte |
| `GET` | `/v1/commandes/{id}` | lire une commande | propriétaire |
| `POST` | `/v1/commandes/{id}/annulation` | annuler | propriétaire |
| `POST` | `/v1/webhooks/paiements/{fournisseur}` | retour du paiement | signé |

### 4.2 Réserver

```http
POST /v1/reservations
Authorization: Bearer <jeton>
Idempotency-Key: res-u123-ev456-2026-12-05-01
Content-Type: application/json

{
  "billet_id": "b_789",
  "quantite": 2
}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "id": "r_01J...",
  "billet_id": "b_789",
  "quantite": 2,
  "statut": "en_attente",
  "expire_le": "2026-12-05T10:10:00Z",
  "prix_unitaire_cents": 2500,
  "total_cents": 5000
}
```

Le prix vient du serveur, jamais du client. La clé d'idempotence renvoie la même
réservation si la requête est rejouée.

### 4.3 Payer

```http
POST /v1/commandes
Authorization: Bearer <jeton>
Idempotency-Key: cmd-r_01J-2026-12-05-01
Content-Type: application/json

{
  "reservation_id": "r_01J...",
  "moyen_paiement": "jeton_fournisseur"
}
```

```http
HTTP/1.1 202 Accepted
Content-Type: application/json

{
  "id": "c_01J...",
  "statut": "en_attente_paiement",
  "montant_cents": 5000
}
```

Le paiement peut être asynchrone. La commande n'est confirmée qu'après le
webhook signé du fournisseur.

### 4.4 Disponibilité

```http
GET /v1/evenements/ev456/disponibilite
```

```json
{
  "billets": [
    { "id": "b_789", "nom": "Plein tarif", "restantes": 42 },
    { "id": "b_790", "nom": "Tarif réduit", "restantes": 7 }
  ],
  "mis_a_jour_a": "2026-12-05T10:00:00Z",
  "conseil": "valeur indicative, confirmée à la réservation"
}
```

La disponibilité affichée est **indicative**. Elle peut être légèrement fausse
à cause du cache. Seule la réservation confirme une place.

### 4.5 Webhook de paiement

```http
POST /v1/webhooks/paiements/prestataire-a
Content-Type: application/json
X-Signature: t=1764931200,v1=...

{
  "event_id": "evt_123",
  "type": "paiement.reussi",
  "commande_id": "c_01J...",
  "montant_cents": 5000,
  "occurred_at": "2026-12-05T10:00:05Z"
}
```

On vérifie la signature, on ignore un `event_id` déjà vu, puis on confirme la
commande. Un webhook peut arriver deux fois ou dans le désordre.

### 4.6 Erreurs

| Cas | Code | `type` |
|---|---:|---|
| Places insuffisantes | 409 | `.../places-insuffisantes` |
| Réservation expirée | 409 | `.../reservation-expiree` |
| Réservation d'un autre compte | 404 | `.../reservation-introuvable` |
| Prix ou quantité invalide | 422 | `.../demande-invalide` |
| Trop de tentatives | 429 | `.../trop-de-tentatives` |
| Paiement refusé | 402 | `.../paiement-refuse` |
| Webhook non signé | 401 | `.../signature-invalide` |

---

## 5. Modèle de données

### 5.1 Événements et catégories

```sql
CREATE TABLE evenements (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nom       text NOT NULL,
  debut_le  timestamptz NOT NULL,
  statut    text NOT NULL DEFAULT 'brouillon'
            CHECK (statut IN ('brouillon', 'en_vente', 'termine', 'annule'))
);

CREATE TABLE categories_billet (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  evenement_id bigint NOT NULL REFERENCES evenements(id) ON DELETE CASCADE,
  nom          text NOT NULL,
  capacite     integer NOT NULL CHECK (capacite >= 0),
  vendus       integer NOT NULL DEFAULT 0 CHECK (vendus >= 0),
  reserves     integer NOT NULL DEFAULT 0 CHECK (reserves >= 0),
  prix_cents   integer NOT NULL CHECK (prix_cents >= 0),
  CHECK (vendus + reserves <= capacite)
);
```

La dernière contrainte est la garantie ultime : même si le code se trompe, la
base refuse de dépasser la capacité.

### 5.2 Réservations

```sql
CREATE TABLE reservations (
  id              uuid PRIMARY KEY,
  billet_id       bigint NOT NULL REFERENCES categories_billet(id),
  utilisateur_id  bigint NOT NULL REFERENCES utilisateurs(id),
  quantite        integer NOT NULL CHECK (quantite BETWEEN 1 AND 10),
  statut          text NOT NULL DEFAULT 'en_attente'
                  CHECK (statut IN ('en_attente', 'confirmee', 'expiree',
                                    'annulee', 'remboursee')),
  cle_idempotence text NOT NULL,
  expire_le       timestamptz NOT NULL,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (utilisateur_id, cle_idempotence)
);

CREATE INDEX reservations_a_expirer_idx
  ON reservations (expire_le)
  WHERE statut = 'en_attente';
```

### 5.3 Commandes et paiements

```sql
CREATE TABLE commandes (
  id              uuid PRIMARY KEY,
  reservation_id  uuid NOT NULL REFERENCES reservations(id),
  utilisateur_id  bigint NOT NULL REFERENCES utilisateurs(id),
  montant_cents   integer NOT NULL CHECK (montant_cents >= 0),
  statut          text NOT NULL DEFAULT 'en_attente_paiement'
                  CHECK (statut IN ('en_attente_paiement', 'payee', 'annulee',
                                    'remboursee', 'echouee')),
  cle_idempotence text NOT NULL,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (utilisateur_id, cle_idempotence)
);

CREATE TABLE paiements (
  id               uuid PRIMARY KEY,
  commande_id      uuid NOT NULL REFERENCES commandes(id),
  fournisseur      text NOT NULL,
  reference_externe text NOT NULL,
  montant_cents    integer NOT NULL,
  statut           text NOT NULL,
  cree_le          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (fournisseur, reference_externe)
);

CREATE TABLE webhooks_paiement (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fournisseur text NOT NULL,
  event_id    text NOT NULL,
  type        text NOT NULL,
  charge      jsonb NOT NULL,
  recu_le     timestamptz NOT NULL DEFAULT now(),
  traite_le   timestamptz NULL,
  UNIQUE (fournisseur, event_id)
);
```

La contrainte `UNIQUE (fournisseur, event_id)` rend le webhook idempotent : le
même événement reçu deux fois n'est traité qu'une fois.

### 5.4 Réservation atomique

Pour une catégorie à placement libre, on ne lit pas puis n'écrit pas en deux
temps. On fait une seule mise à jour conditionnelle :

```sql
UPDATE categories_billet
SET reserves = reserves + $1
WHERE id = $2
  AND capacite - vendus - reserves >= $1
RETURNING id;
```

Si la requête ne renvoie aucune ligne, il n'y a pas assez de places. Deux
acheteurs ne peuvent pas réserver la même dernière place, car la base sérialise
la mise à jour de la ligne.

Quand la commande est payée :

```sql
UPDATE categories_billet
SET reserves = reserves - $1,
    vendus = vendus + $1
WHERE id = $2;
```

Quand la réservation expire ou est annulée :

```sql
UPDATE categories_billet
SET reserves = reserves - $1
WHERE id = $2;
```

Les deux mises à jour doivent être dans la même transaction que le changement
de statut de la réservation.

### 5.5 Sièges numérotés

Pour un siège précis, une place ne peut pas être réservée deux fois.

```sql
CREATE TABLE sieges (
  id        bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  salle_id  bigint NOT NULL,
  rangee    text NOT NULL,
  numero    integer NOT NULL,
  UNIQUE (salle_id, rangee, numero)
);

CREATE TABLE places_reservees (
  siege_id        bigint NOT NULL REFERENCES sieges(id),
  reservation_id  uuid NOT NULL REFERENCES reservations(id),
  statut          text NOT NULL
                  CHECK (statut IN ('reserve', 'vendu', 'libere')),
  PRIMARY KEY (siege_id, reservation_id)
);

CREATE UNIQUE INDEX un_siege_une_place_active
  ON places_reservees (siege_id)
  WHERE statut IN ('reserve', 'vendu');
```

Cet index partiel est la version « billetterie » de la règle de non-chevauchement
du projet B, mais sur une place et non sur une période.

### 5.6 Expiration fiable

Une tâche lit un petit lot de réservations expirées et les traite dans une
transaction :

```sql
SELECT id
FROM reservations
WHERE statut = 'en_attente' AND expire_le < now()
ORDER BY expire_le
LIMIT 100
FOR UPDATE SKIP LOCKED;
```

`FOR UPDATE SKIP LOCKED` permet à plusieurs workers de traiter des lots
différents sans se bloquer. Chaque ligne traitée libère ses places et change de
statut dans la même transaction.

### 5.7 Boîte de sortie

```sql
CREATE TABLE outbox_billetterie (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type       text NOT NULL,
  charge     jsonb NOT NULL,
  cree_le    timestamptz NOT NULL DEFAULT now(),
  traite_le  timestamptz NULL
);
```

On y écrit les événements métier : réservation créée, commande payée, billet
émis, remboursement. Un relais les envoie aux notifications et à l'audit.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Acheteur"] -->|"1. entrer"| WR["Salle d'attente"]
    WR -->|"jeton admis"| API["API billetterie"]
    C -->|"2. réserver"| API
    API -->|"UPDATE conditionnel"| PG[("PostgreSQL<br/>stock<br/>réservations<br/>commandes")]
    C -->|"3. payer"| API
    API -->|"créer paiement"| PAY["Fournisseur de paiement"]
    PAY -->|"webhook signé"| WH["API webhooks"]
    WH -->|"idempotent"| PG
    EXP["Workers d'expiration"] -->|"SKIP LOCKED"| PG
    PG -->|"relais outbox"| Q["File d'événements"]
    Q --> NOTIF["Notifications"]
    Q --> AUDIT["Audit"]
    API -->|"disponibilité indicative"| CACHE[("Cache court")]
    CACHE -.->|"lecture"| PG
```

### 6.1 Chemin d'achat

1. L'acheteur entre dans la salle d'attente et reçoit un jeton.
2. Quand il est admis, il peut réserver.
3. La réservation fait une mise à jour conditionnelle du stock.
4. La réservation a une date d'expiration, par exemple 10 minutes.
5. L'acheteur paie. La commande passe en attente de paiement.
6. Le fournisseur envoie un webhook signé.
7. Le webhook, traité une seule fois, confirme la commande et transforme les
   places réservées en places vendues.
8. Un événement sort par l'outbox pour envoyer le billet.

### 6.2 Chemin d'abandon

1. La réservation n'est pas payée avant `expire_le`.
2. Un worker la sélectionne avec `FOR UPDATE SKIP LOCKED`.
3. Il libère les places et passe la réservation à `expiree`.
4. Une alerte surveille le nombre de réservations expirées non traitées.

### 6.3 Ouverture des ventes

1. Tout le monde arrive en même temps.
2. La salle d'attente limite le débit admis.
3. Les acheteurs admis reçoivent un jeton signé, valable peu de temps.
4. La billetterie ne voit qu'un débit qu'elle peut tenir.
5. Sans file, la base et le fournisseur de paiement seraient submergés.

---

## 7. Choix et compromis

### 7.1 Empêcher la survente

| Méthode | Avantage | Défaut |
|---|---|---|
| Lire puis écrire | simple | course entre deux acheteurs |
| Mise à jour conditionnelle | atomique, exacte | contention sur une ligne chaude |
| Verrou explicite | contrôle fin | attentes et risques de blocage |
| Décrément dans Redis | très rapide | à réconcilier avec la base |
| File d'achat | lisse le débit | attente et complexité |

Choix proposé : **mise à jour conditionnelle PostgreSQL** au départ, parce
qu'elle est exacte et simple. On ajoute une file ou un découpage du stock quand
la mesure montre que la ligne chaude sature.

### 7.2 Réservation ou achat direct

| Sujet | Réservation temporaire | Achat direct |
|---|---|---|
| Expérience | rassurante | stressante |
| Places bloquées | oui, si abandon | non |
| Complexité | expiration à gérer | plus simple |
| Survente | évitée | à éviter autrement |

Choix proposé : **réservation temporaire**, car le paiement prend du temps et
l'acheteur doit être rassuré. La durée doit être courte et surveillée.

### 7.3 Placement libre ou numéroté

Le placement libre est plus simple : une ligne de stock par catégorie. Le
placement numéroté demande une ligne par siège et un index unique partiel. On
commence par le placement libre, et on ajoute le numéroté quand le besoin est
réel.

### 7.4 Salle d'attente

| Sujet | Sans file | Avec file |
|---|---|---|
| Simplicité | forte | moyenne |
| Équité | dépend du hasard réseau | réglable |
| Protection | faible | forte |
| Attente | brutale | annoncée |

Choix proposé : **salle d'attente** pour les événements populaires, pas pour
tous. On l'active quand la mesure montre que l'ouverture dépasse la capacité.

### 7.5 Paiement

| Sujet | Synchrone | Asynchrone avec webhook |
|---|---|---|
| Simplicité | forte | moyenne |
| Résilience | dépend de la requête | reprise possible |
| Confirmation | immédiate | après webhook |
| Idempotence | à gérer | à gérer aussi |

Choix proposé : **asynchrone avec webhook signé**, car un paiement peut prendre
du temps et un webhook peut être rejoué. On ne confirme jamais sur la seule
réponse du navigateur.

### 7.6 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Stock | `UPDATE` conditionnel | lire puis écrire | éviter la course |
| Prix | calculé serveur | prix du client | fraude |
| Réservation | 10 minutes | 30 minutes | libérer les places |
| Expiration | workers + `SKIP LOCKED` | un seul balayage | montée en charge |
| Paiement | webhook idempotent | confiance au retour navigateur | fiabilité |
| File | salle d'attente conditionnelle | file pour tous | coût et complexité |
| Cache dispo | indicatif, court | source de vérité | éviter la survente |
| Sièges | index unique partiel | vérification applicative | garantie base |

### 7.7 Quand changer d'avis

- Si la ligne de stock sature, on découpe par catégorie ou on met une file.
- Si les réservations expirent trop souvent, on allonge un peu la durée ou on
  améliore le paiement.
- Si les bots dominent, on renforce la file, la vérification et les quotas.
- Si les remboursements sont trop lents, on automatise le rapprochement.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| File | Jeton d'admission forgé | jeton signé, courte durée |
| Achat | Robot qui vide le stock | quotas, vérification, file |
| Prix | Prix modifié par le client | prix recalculé serveur |
| Commande | Accès à la commande d'un autre | contrôle du propriétaire |
| Paiement | Double débit | clé d'idempotence, webhook unique |
| Webhook | Faux paiement réussi | signature, horodatage, rejeu borné |
| Stock | Survente par course | mise à jour conditionnelle |
| Remboursement | Demande répétée | idempotence, statut vérifié |
| Réservation | Blocage abusif de places | quota par compte, expiration courte |
| Service | Déni de service à l'ouverture | salle d'attente, limite de débit |
| Données | Fuite de données personnelles | minimisation, accès restreint |
| Paiement | Stockage de carte interdit | jamais de numéro de carte chez nous |

### 8.2 Points sensibles

- **Prix** : le client envoie un identifiant de billet, pas un prix. Le serveur
  lit le prix en base. Sinon, un client paie un centime.
- **Survente** : la garantie est dans la base, pas dans l'interface. La
  contrainte `vendus + reserves <= capacite` et la mise à jour conditionnelle
  protègent même en cas de bug applicatif.
- **Double débit** : la clé d'idempotence est unique par utilisateur et par
  intention. Le webhook a un `event_id` unique. On vérifie l'état avant de
  changer.
- **Webhook** : on vérifie la signature avec le secret du fournisseur, on borne
  l'âge de l'horodatage et on ignore un événement déjà traité.
- **Bots** : une salle d'attente, une limite par compte et par adresse, une
  vérification du compte, et une détection des achats massifs. On ne bloque pas
  une famille qui achète quatre places.
- **Cartes** : on ne stocke jamais le numéro de carte. On utilise la
  tokenisation du fournisseur et on respecte son périmètre de conformité.
- **Remboursement** : une demande de remboursement est idempotente. On vérifie
  le statut de la commande avant d'appeler le fournisseur.
- **Données personnelles** : nom, e-mail et historique d'achat sont sensibles.
  On limite la conservation et l'accès. On ne met pas ces données dans les
  journaux.
- **CSRF** : les actions qui modifient une commande sont authentifiées et
  protégées par un jeton ou un cookie `SameSite`.
- **Audit** : chaque changement de statut d'une commande laisse une trace, sans
  donnée de paiement sensible.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| 101 réservations pour 100 places | la 101e reçoit `409` |
| Deux achats simultanés sur la dernière place | un seul réussit |
| Prix modifié côté client | ignoré, prix serveur |
| Commande d'un autre compte | `404` |
| Webhook rejoué | aucun double débit |
| Webhook sans signature | `401` |
| Webhook avec montant différent | refusé et alerté |
| Réservation non payée après 10 min | places libérées |
| Deux workers d'expiration | aucun double traitement |
| 1 000 réservations par minute | `429` |
| Jeton de file forgé | refusé |
| Remboursement demandé deux fois | un seul remboursement |

---

## 9. Lien avec notre code

La règle la plus proche existe déjà dans le projet B « Prêt de matériel ». Elle
empêche deux emprunts actifs de se chevaucher sur le même matériel.

- `../nestjs/B02-base-de-donnees-orm/migrations/1764850100000-AjouterContraintesEtIndex.ts:17`
  à `:22` : contrainte `pas_de_chevauchement`, `EXCLUDE USING gist` sur
  `daterange(debut_le, retour_prevu_le, '[]') WITH &&`, limitée aux statuts
  actifs.
- `../nestjs/B02-base-de-donnees-orm/docs/00-modele-de-donnees.md:109`
  à `:114` : la même règle expliquée.

Cette contrainte répond à la même question que la billetterie : **deux
réservations actives ne peuvent pas occuper la même ressource**. Ici, la
ressource est un matériel sur une période. En billetterie, la ressource est une
place, sans période, ou un siège précis.

| Sujet | Projet B (emprunt) | Exercice 10 (billetterie) |
|---|---|---|
| Ressource | un matériel | une catégorie de places ou un siège |
| Conflit | deux périodes qui se chevauchent | deux réservations actives |
| Garantie | `EXCLUDE USING gist` | `CHECK` + `UPDATE` conditionnel, index unique partiel |
| Expiration | date de retour prévue | `expire_le` + workers |
| Paiement | aucun | commande, webhook, remboursement |

Autres briques réutilisables :

- l'expiration des réservations reprend l'idée de la file de tâches datées de
  l'[exercice 06](06-file-taches-planifiees.md) ;
- l'idempotence du paiement et des webhooks reprend l'[exercice 07](07-paiement.md) ;
- la pagination et les erreurs RFC 9457 viennent de
  [`../nestjs/B04-reponses-serialisation/`](../nestjs/B04-reponses-serialisation) ;
- l'identité et le contrôle du propriétaire viennent de
  [`../nestjs/B05-authentification/`](../nestjs/B05-authentification).

Ce qui manque et qu'il faudrait écrire : le stock atomique, la salle d'attente,
les réservations expirantes, les commandes, les webhooks de paiement, le
rapprochement et les remboursements.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : réserver, payer, annuler, rembourser, sans jamais dépasser la
   capacité et sans double débit.
2. **Échelle** : 500 000 billets par jour en moyenne, 1 000 000 d'acheteurs à
   l'ouverture en 2 minutes, soit 8 333 requêtes d'arrivée/s, réduites par une
   file à 500 achats/s.
3. **Réservations** : 500 par seconde pendant 10 minutes donnent environ 300 000
   réservations actives, soit 90 Mo.
4. **Conversion** : 20 % donnent 100 commandes/s et 400 libérations/s. Les
   libérations doivent être fiables.
5. **Stock** : mise à jour conditionnelle atomique, contrainte
   `vendus + reserves <= capacite`, index unique partiel pour les sièges.
6. **Expiration** : workers avec `FOR UPDATE SKIP LOCKED`, lots bornés,
   transaction unique par lot.
7. **Paiement** : asynchrone, webhook signé, `event_id` unique, clé
   d'idempotence côté commande.
8. **Équité** : salle d'attente pour les événements populaires, jeton signé et
   courte durée, débit admis mesuré.
9. **Sécurité** : prix serveur, contrôle du propriétaire, signature des
   webhooks, quotas anti-bots, aucune carte stockée, audit des statuts.
10. **Mesure** : survente, expirations, contention, temps d'attente, échecs de
    paiement, doublons, rapprochement.

### 10.2 Ce qui distingue une bonne réponse

- Elle empêche la survente **dans la base**, pas seulement dans le code.
- Elle distingue réservation, commande et paiement.
- Elle explique l'expiration avec `SKIP LOCKED`.
- Elle rend le paiement idempotent des deux côtés : commande et webhook.
- Elle traite la salle d'attente comme une protection mesurée.
- Elle ne stocke jamais de numéro de carte.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Lire le stock puis écrire | `UPDATE` conditionnel |
| Faire confiance au prix du client | prix serveur |
| Confirmer sur le retour du navigateur | webhook signé |
| Oublier de libérer les places expirées | workers + alerte |
| Webhook sans contrainte d'unicité | `event_id` unique |
| Un seul worker d'expiration | `SKIP LOCKED` et plusieurs workers |
| Mettre la dispo en cache comme vérité | cache indicatif, réservation tranche |
| Autoriser 50 places par compte | quota et expiration courte |
| Stocker le numéro de carte | tokenisation du fournisseur |
| Rembourser sans vérifier le statut | idempotence et état |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Comment empêches-tu la survente quand 1 000 personnes visent la dernière place ?

**Réponse.** Je ne lis pas le stock puis je n'écris pas : deux transactions
pourraient lire la même valeur. Je fais une mise à jour conditionnelle en une
seule instruction : j'ajoute la quantité réservée seulement si la capacité moins
les ventes et les réserves le permet. La base sérialise la mise à jour de la
ligne, donc une seule transaction réussit. J'ajoute aussi une contrainte
`vendus + reserves <= capacite`, qui protège même en cas de bug. Si la ligne
devient un goulot, je découpe le stock par catégorie ou j'ajoute une file. La
garantie reste dans la base, pas dans l'interface.

### Question 2 — Comment gères-tu les réservations abandonnées sans perdre de places ?

**Réponse.** Chaque réservation a une date d'expiration courte, par exemple 10
minutes. Des workers lisent un petit lot de réservations expirées avec
`FOR UPDATE SKIP LOCKED`, ce qui permet à plusieurs workers de traiter des lots
différents sans se bloquer. Dans une même transaction, ils rendent les places et
changent le statut. Je surveille le nombre de réservations expirées non traitées
et l'âge de la plus ancienne. Je rends l'opération idempotente : si un worker
meurt après avoir libéré les places mais avant de valider, la transaction est
annulée, donc rien n'est perdu. Si elle est validée, le statut empêche un second
traitement.

### Question 3 — Comment rends-tu le paiement idempotent et comment le rapproches-tu ?

**Réponse.** Côté client, la création de commande porte une clé d'idempotence
unique : un rejeu renvoie la même commande. Côté fournisseur, le webhook porte un
`event_id` unique : un rejeu est ignoré. Je vérifie la signature et l'âge de
l'horodatage, puis je compare le montant attendu au montant reçu. La commande
n'est confirmée qu'après ce contrôle. Pour le rapprochement, je compare
régulièrement les paiements de notre base avec le relevé du fournisseur, et
j'alerte sur tout écart. Un paiement réussi sans commande confirmée est un
incident, pas un détail. Je ne me fie jamais au seul retour du navigateur.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| PostgreSQL — Transaction Isolation | <https://www.postgresql.org/docs/current/transaction-iso.html> | niveaux d'isolation et anomalies |
| PostgreSQL — Explicit Locking | <https://www.postgresql.org/docs/current/explicit-locking.html> | verrous, `FOR UPDATE`, `SKIP LOCKED` |
| PostgreSQL — Constraints | <https://www.postgresql.org/docs/current/ddl-constraints.html> | `CHECK`, unicité, exclusion |
| Stripe — Idempotent requests | <https://stripe.com/docs/api/idempotent_requests> | clé d'idempotence côté paiement |
| Microservices.io — Transactional outbox | <https://microservices.io/patterns/data/transactional-outbox.html> | écrire et publier sans perdre |
| Queue-it — Blog | <https://queue-it.com/blog/> | salle d'attente et pics de vente |
| OWASP API Security Top 10 2023 | <https://api-security.owasp.org/editions/2023/en/0x11-t10/> | flux métier et ressources |
| RFC 9110 — HTTP Semantics | <https://www.rfc-editor.org/rfc/rfc9110.html> | méthodes, codes, idempotence |
| SeatGeek — ChairNerd | <https://chairnerd.seatgeek.com/> | billetterie et inventaire |
| Booking.com Tech Blog | <https://blog.booking.com/> | réservation et concurrence |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |
| System Design Primer | <https://github.com/donnemartin/system-design-primer> | vocabulaire et estimations |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [09 — Fil d'actualité](09-fil-actualite.md) · **Étape suivante :** [B01 — Concevoir le projet « Prêt de matériel entre voisins »](../nestjs/B01-conception/GUIDE.md)
<!-- parcours-nav-footer:end -->
