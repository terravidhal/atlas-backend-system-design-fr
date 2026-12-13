# 05 — Service de notifications

<!-- parcours-nav:start -->
> **Tu es ici : étape 20 sur 47 du parcours.** Bloc : Exercices, exercice 05.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : moyen.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Plusieurs applications doivent prévenir leurs utilisateurs : un compte créé,
un mot de passe modifié, un certificat prêt, un paiement reçu, une échéance
proche. On veut un **service de notifications** commun qui :

- envoie un message par e-mail, notification push ou SMS ;
- ne double pas un envoi quand le producteur réessaie ;
- réessaie proprement quand un fournisseur tombe ;
- respecte les préférences de l'utilisateur et les heures calmes ;
- garde une trace du statut de chaque envoi ;
- encaisse un pic sans perdre de messages ;
- permet d'ajouter un canal ou un fournisseur sans réécrire les applications ;
- traite les liens de désinscription et les retours des fournisseurs.

**Hors périmètre** : conception des modèles de message, marketing et campagnes,
recommandation du meilleur canal, messagerie interne entre utilisateurs.

Le service reçoit une **intention** (« prévenir cet utilisateur ») et décide
comment la réaliser. Les applications ne parlent pas directement au fournisseur
d'e-mail.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui déclenche une notification ? | Un service, un administrateur, une tâche planifiée |
| Quels canaux sont nécessaires au départ ? | Chaque canal a son coût et ses règles |
| Quelles notifications sont critiques ? | Un code de connexion n'attend pas comme une infolettre |
| Que se passe-t-il si un fournisseur tombe ? | Faut-il un second fournisseur, ou attendre ? |
| Combien de temps garder l'historique ? | Stockage, vie privée, support |
| Quelles préférences l'utilisateur peut-il changer ? | Consentement, heures calmes, canal |
| Comment savoir qu'un message est arrivé ? | Accusé du fournisseur, webhook, code d'erreur |
| Quelles données personnelles circulent ? | Email, numéro, jeton de désinscription |
| Qui peut envoyer à qui ? | Un service compromis ne doit pas envoyer à tous |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | accepter une demande et répondre sans attendre l'envoi |
| Fonction obligatoire | envoyer par e-mail, push ou SMS selon le canal demandé |
| Fonction obligatoire | ne pas doubler un envoi pour une même intention |
| Fonction obligatoire | réessayer avec un délai croissant en cas d'échec temporaire |
| Fonction optionnelle | second fournisseur pour un canal |
| Fonction optionnelle | heures calmes et regroupement des messages |
| Critère d'acceptation | une demande acceptée est envoyée ou échoue de façon visible |
| Critère d'acceptation | un producteur qui rejoue la même demande ne crée pas un second message |
| Contrainte | le pic ne bloque pas l'API du producteur |
| Contrainte | aucune adresse complète ni secret dans les journaux |
| Refus | envoi synchrone dans la requête du producteur |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à dimensionner et
à poser les calculs, pas à décrire un système réel.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Comptes actifs | 5 000 000 | compter la table |
| H-02 | Notifications par utilisateur et par jour | 4 | mesure produit |
| H-03 | Facteur de pic | 5 | mesure des journaux |
| H-04 | Taille moyenne d'une notification | 500 octets | mesurer la base |
| H-05 | Durée de conservation | 30 jours | décision produit et légale |
| H-06 | Part e-mail | 70 % | mesure |
| H-07 | Part push | 25 % | mesure |
| H-08 | Part SMS | 5 % | mesure |
| H-09 | Capacité d'un fournisseur e-mail | 500 /s | contrat et banc d'essai |
| H-10 | Durée d'un envoi e-mail | 200 ms | mesure |
| H-11 | Concurrence par worker e-mail | 20 | réglage mesuré |
| H-12 | Taux d'échec temporaire | 2 % | mesure |
| H-13 | Durée de vie d'une clé de déduplication | 7 jours | décision produit |
| H-14 | Taille d'une clé de déduplication | 100 octets | mesure |

### 3.2 Volume quotidien et débit moyen

```text
notifications par jour = 5 000 000 × 4
                       = 20 000 000
débit moyen = 20 000 000 / 86 400
            ≈ 231,5 notifications/s
```

### 3.3 Débit au pic

```text
débit au pic = 231,5 × 5
             ≈ 1 157 notifications/s
```

### 3.4 Répartition par canal

```text
e-mail = 1 157 × 70 % ≈ 810 /s
push   = 1 157 × 25 % ≈ 289 /s
SMS    = 1 157 × 5 %  ≈ 58 /s
```

### 3.5 Capacité e-mail

Avec un seul fournisseur à 500 envois/s :

```text
besoin = 810 /s
capacité = 500 /s
manque = 810 - 500 = 310 /s
```

En une minute de pic, le manque représente :

```text
310 × 60 = 18 600 messages en attente
```

Deux fournisseurs à 500/s donnent 1 000/s, ce qui couvre le pic avec 190/s de
marge. On peut aussi garder un seul fournisseur et accepter une file qui se
vide après le pic. Les deux choix ont un coût : contrat, latence, complexité.

### 3.6 Nombre de workers e-mail

```text
débit par worker = concurrence / durée d'un envoi
                 = 20 / 0,2 s
                 = 100 envois/s
workers nécessaires = 810 / 100
                    = 8,1
donc 9 workers, plus un pour la panne
```

Ce calcul suppose que le fournisseur répond en 200 ms et que le worker passe
tout son temps à envoyer. Il faut mesurer, car le rendu du modèle et la pièce
jointe prennent aussi du temps.

### 3.7 Stockage de l'historique

```text
par jour = 20 000 000 × 500 octets
         = 10 000 000 000 octets
         ≈ 10 Go
30 jours = 10 Go × 30
         = 300 Go
avec index et marge × 1,5 ≈ 450 Go
```

### 3.8 Clés de déduplication

```text
clés = 20 000 000 × 7 jours
     = 140 000 000
mémoire = 140 000 000 × 100 octets
        = 14 000 000 000 octets
        ≈ 14 Go
```

### 3.9 Réessais

```text
échecs temporaires par jour = 20 000 000 × 2 %
                            = 400 000
débit moyen de réessai ≈ 400 000 / 86 400
                       ≈ 4,6 /s
```

Un taux de 2 % peut sembler petit, mais il représente 400 000 réessais par
jour. Sans limite, une panne de fournisseur transforme ce chiffre en millions
de tentatives.

### 3.10 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| notifications acceptées par seconde | dimensionner l'API |
| profondeur de file par canal | détecter un retard |
| latence entre acceptation et envoi | respecter les priorités |
| taux de succès par fournisseur | choisir et alerter |
| taux de rebond et plainte | protéger la réputation d'envoi |
| coût par canal | éviter une dérive de facture |
| taille des clés de déduplication | prévoir la mémoire |
| âge du message le plus ancien | détecter un blocage |

---

## 4. API

### 4.1 Demander une notification

```http
POST /v1/notifications
Authorization: Bearer <jeton de service>
Idempotency-Key: compte-123-bienvenue-2026-12-05
Content-Type: application/json

{
  "utilisateur_id": "123",
  "type": "compte.bienvenue",
  "canaux": ["email", "push"],
  "modele": "bienvenue",
  "langue": "fr",
  "donnees": {
    "prenom": "Camille"
  },
  "planifie_le": "2026-12-05T09:00:00Z"
}
```

Réponse :

```http
HTTP/1.1 202 Accepted
Content-Type: application/json

{
  "notification_id": "n_01J...",
  "statut": "en_attente",
  "canaux": ["email", "push"]
}
```

`202` signifie « accepté, pas encore envoyé ». La requête ne bloque pas le
producteur. La clé `Idempotency-Key` permet de rejouer la demande sans créer un
second message.

### 4.2 Routes

| Méthode | Route | Rôle | Codes |
|---|---|---|---|
| `POST` | `/v1/notifications` | demander un envoi | `202`, `409`, `422` |
| `GET` | `/v1/notifications/{id}` | lire le statut global | `200`, `404` |
| `GET` | `/v1/notifications/{id}/livraisons` | lire le statut par canal | `200`, `404` |
| `POST` | `/v1/notifications/{id}/annulation` | annuler avant envoi | `202`, `409` |
| `GET` | `/v1/utilisateurs/{id}/preferences` | lire les préférences | `200` |
| `PUT` | `/v1/utilisateurs/{id}/preferences` | changer les préférences | `200`, `422` |
| `POST` | `/v1/webhooks/fournisseurs/{nom}` | recevoir un retour fournisseur | `200`, `401` |
| `POST` | `/v1/desinscriptions` | désinscrire un destinataire | `204` |

### 4.3 Statut d'une notification

```json
{
  "notification_id": "n_01J...",
  "statut": "partiel",
  "cree_le": "2026-12-05T08:59:59Z",
  "livraisons": [
    {
      "canal": "email",
      "statut": "envoye",
      "tentatives": 1,
      "fournisseur": "courriel-a",
      "envoye_le": "2026-12-05T09:00:02Z"
    },
    {
      "canal": "push",
      "statut": "echec_definitif",
      "tentatives": 3,
      "derniere_erreur": "appareil_inconnu"
    }
  ]
}
```

Le statut global est `en_attente`, `envoye`, `partiel`, `echec` ou `annule`.
Un échec sur un canal ne doit pas bloquer les autres canaux.

### 4.4 Webhook fournisseur

Le fournisseur envoie des événements : `delivered`, `bounced`, `complained`,
`opened`, `clicked`, `unsubscribed`.

```http
POST /v1/webhooks/fournisseurs/courriel-a
Content-Type: application/json
X-Signature: t=1764925200,v1=...

{
  "event_id": "evt_123",
  "type": "delivered",
  "message_id": "msg_456",
  "occurred_at": "2026-12-05T09:00:05Z"
}
```

On vérifie la signature, on ignore un `event_id` déjà vu, puis on met à jour la
livraison. Un webhook peut arriver deux fois ou dans le désordre : la mise à
jour doit être idempotente et comparer les horodatages.

---

## 5. Modèle de données

### 5.1 Notifications

```sql
CREATE TABLE notifications (
  id              uuid PRIMARY KEY,
  utilisateur_id  bigint NOT NULL,
  type            text NOT NULL,
  modele          text NOT NULL,
  langue          text NOT NULL,
  donnees         jsonb NOT NULL DEFAULT '{}',
  cle_dedup       text NOT NULL,
  statut          text NOT NULL DEFAULT 'en_attente'
                  CHECK (statut IN ('en_attente', 'envoye', 'partiel',
                                    'echec', 'annule')),
  planifie_le     timestamptz NOT NULL DEFAULT now(),
  cree_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cle_dedup)
);

CREATE INDEX notifications_utilisateur_idx
  ON notifications (utilisateur_id, cree_le DESC);
CREATE INDEX notifications_attente_idx
  ON notifications (statut, planifie_le);
```

La contrainte `UNIQUE (cle_dedup)` est la garantie de non-double. Le producteur
peut renvoyer la même requête autant de fois qu'il veut : une seule ligne est
créée.

### 5.2 Livraisons

```sql
CREATE TABLE livraisons (
  id                 uuid PRIMARY KEY,
  notification_id    uuid NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
  canal              text NOT NULL CHECK (canal IN ('email', 'push', 'sms')),
  destinataire_hash  text NOT NULL,
  fournisseur        text,
  statut             text NOT NULL DEFAULT 'en_attente'
                     CHECK (statut IN ('en_attente', 'en_cours', 'envoye',
                                       'echec_temporaire', 'echec_definitif',
                                       'annule')),
  tentatives         integer NOT NULL DEFAULT 0,
  prochaine_tentative timestamptz,
  message_fournisseur text,
  erreur_code        text,
  envoye_le          timestamptz,
  livre_le           timestamptz,
  UNIQUE (notification_id, canal)
);

CREATE INDEX livraisons_a_tenter_idx
  ON livraisons (statut, prochaine_tentative);
```

Une notification a une ligne par canal. Le destinataire est stocké sous forme
d'empreinte, pas en clair, pour limiter la fuite de données personnelles.

### 5.3 Modèles et préférences

```sql
CREATE TABLE modeles (
  cle          text NOT NULL,
  version      integer NOT NULL,
  langue       text NOT NULL,
  sujet        text,
  corps        text NOT NULL,
  actif        boolean NOT NULL DEFAULT false,
  cree_le      timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (cle, version, langue)
);

CREATE TABLE preferences (
  utilisateur_id bigint NOT NULL,
  type           text NOT NULL,
  canal          text NOT NULL,
  actif          boolean NOT NULL DEFAULT true,
  heure_debut    time,
  heure_fin      time,
  fuseau         text,
  modifie_le     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (utilisateur_id, type, canal)
);
```

Le modèle est versionné : une modification de texte ne change pas l'historique
des messages déjà envoyés. On garde la version utilisée dans la livraison si le
support doit relire le contenu.

### 5.4 Liste de suppression

```sql
CREATE TABLE suppressions (
  destinataire_hash text NOT NULL,
  canal             text NOT NULL,
  raison            text NOT NULL CHECK (raison IN ('desinscription',
                                                    'rebond',
                                                    'plainte',
                                                    'administratif')),
  cree_le           timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (destinataire_hash, canal)
);
```

Une suppression est prioritaire sur toute préférence. Si l'utilisateur s'est
désinscrit d'un canal, on ne lui écrit plus sur ce canal, sauf obligation
légale ou transactionnelle clairement définie.

### 5.5 Boîte de sortie (outbox)

```sql
CREATE TABLE outbox_notifications (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  notification_id uuid NOT NULL,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  traite_le      timestamptz
);
```

La notification et l'ordre d'envoi sont écrits dans la même transaction. Un
relais lit les lignes non traitées et les pousse vers la file. Sans cette
boîte, une panne entre l'écriture en base et l'envoi dans la file perd le
message.

### 5.6 Événements fournisseur

```sql
CREATE TABLE evenements_fournisseur (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fournisseur    text NOT NULL,
  event_id       text NOT NULL,
  type           text NOT NULL,
  recu_le        timestamptz NOT NULL DEFAULT now(),
  traite_le      timestamptz,
  charge         jsonb NOT NULL,
  UNIQUE (fournisseur, event_id)
);
```

La contrainte d'unicité rend le webhook idempotent : le même événement reçu
deux fois n'est traité qu'une fois.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    P1["Service compte"] -->|"POST /v1/notifications"| API["API notifications"]
    P2["Service paiement"] -->|"POST /v1/notifications"| API
    API -->|"transaction"| PG[("PostgreSQL<br/>notifications<br/>livraisons<br/>outbox")]
    PG -->|"relais outbox"| QE["File e-mail"]
    PG -->|"relais outbox"| QP["File push"]
    PG -->|"relais outbox"| QS["File SMS"]
    QE --> WE["Workers e-mail"]
    QP --> WP["Workers push"]
    QS --> WS["Workers SMS"]
    WE --> FE["Fournisseur e-mail A"]
    WE -.->|"secours"| FE2["Fournisseur e-mail B"]
    WP --> FP["Service push"]
    WS --> FS["Fournisseur SMS"]
    FE -->|"webhooks"| WH["API webhooks"]
    FE2 -->|"webhooks"| WH
    FS -->|"webhooks"| WH
    WH -->|"événement idempotent"| PG
    PREF[("Préférences<br/>et suppressions")] --> API
    QE -->|"échec définitif"| DLQ["File des messages morts"]
```

### 6.1 Chemin d'une demande

1. Un service appelle `POST /v1/notifications` avec une clé d'idempotence.
2. L'API vérifie l'authentification du service et les droits sur l'utilisateur.
3. Elle lit les préférences, les suppressions et les heures calmes.
4. Elle écrit la notification, une livraison par canal et une ligne d'outbox
   dans la même transaction.
5. Elle répond `202` sans attendre l'envoi.
6. Le relais pousse chaque livraison dans la file de son canal.
7. Un worker prend un message, rend le modèle, appelle le fournisseur, puis
   met à jour le statut.
8. Le webhook du fournisseur confirme la livraison ou signale un échec.

### 6.2 Panne d'un fournisseur

| Situation | Réponse |
|---|---|
| Erreur temporaire (timeout, `5xx`) | réessai avec délai croissant et jitter |
| Erreur définitive (adresse invalide) | statut `echec_definitif`, pas de réessai infini |
| Rebond dur | ajout à la liste de suppression |
| Plainte | ajout à la liste de suppression, alerte |
| Fournisseur indisponible longtemps | basculer vers le second, ou mettre en attente |
| File saturée | ralentir l'acceptation, alerter, ne pas perdre |

### 6.3 Ordre des messages

Deux notifications pour le même utilisateur peuvent arriver dans le désordre.
Si l'ordre compte (« mot de passe modifié » avant « connexion depuis un nouvel
appareil »), on ajoute une clé d'ordre par utilisateur et on traite une
partition à la fois. Sinon, on accepte le désordre et on l'écrit.

---

## 7. Choix et compromis

### 7.1 Envoi synchrone ou file

| Sujet | Envoi synchrone | File |
|---|---|---|
| Latence pour le producteur | attend le fournisseur | immédiate |
| Perte si le fournisseur tombe | la requête échoue | le message attend |
| Complexité | faible | file, workers, statut |
| Pic | bloque le producteur | absorbe |
| Réessai | difficile | naturel |

Choix proposé : **file**, car un pic de notifications ne doit pas ralentir la
création de compte ou le paiement.

### 7.2 Une file par canal ou une file unique

| Sujet | Une file par canal | Une file unique |
|---|---|---|
| Isolation des pannes | bonne | un canal lent bloque les autres |
| Débit | réglé par canal | un seul réglage |
| Exploitation | plus de files | plus simple |
| Priorité | facile | mélange |

Choix proposé : **une file par canal**, avec des workers dédiés. Un pic de SMS
ne doit pas retarder les e-mails transactionnels.

### 7.3 Au moins une fois ou exactement une fois

Un système distribué ne garantit pas facilement « exactement une fois ». On
choisit **au moins une fois** et on rend chaque traitement idempotent :

- clé d'idempotence unique par intention ;
- `event_id` unique pour les webhooks ;
- vérification de l'état avant d'envoyer ;
- clé d'idempotence fournisseur quand il la propose.

Le destinataire peut recevoir deux fois le même message si la panne arrive
après l'envoi et avant l'enregistrement du statut. On réduit ce risque, on ne
le supprime pas toujours.

### 7.4 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Déclenchement | API + file | envoi direct | pic et reprise |
| Garantie | au moins une fois + idempotence | exactement une fois annoncée | honnêteté technique |
| Déduplication | clé unique en base | mémoire du worker | survit au redémarrage |
| Réessai | délai croissant + jitter | boucle immédiate | éviter la tempête |
| Échec définitif | file des messages morts | réessai infini | ne pas bloquer la file |
| Fournisseur | un principal, un secours | un seul sans plan | continuité |
| Modèles | versionnés | texte modifié sur place | historique et audit |
| Préférences | base + cache | fichier de configuration | changement immédiat |
| Webhooks | signature + idempotence | confiance à l'IP | usurpation possible |
| Destinataire | empreinte en base | adresse en clair partout | vie privée |

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Expéditeur | Usurpation d'un domaine | SPF, DKIM, DMARC, domaine dédié |
| Producteur | Faux service qui envoie | authentification de service, droits par type |
| Webhook | Faux retour fournisseur | signature, horodatage, liste d'IP |
| Message | Contenu de phishing | modèles contrôlés, pas de HTML utilisateur |
| Lien | Redirection ouverte | domaine de suivi contrôlé, liste blanche |
| SMS | Envoi massif coûteux | limite par origine et par type, alerte de coût |
| Base | Fuite d'adresses | empreintes, chiffrement, accès restreint |
| File | Rejeu de message | clé d'idempotence, `event_id` unique |
| Journal | Fuite de données | pas d'adresse complète, pas de contenu |
| Préférences | Désinscription forgée | lien signé, jeton non devinable |

### 8.2 Points sensibles

- **Usurpation d'expéditeur** : un domaine sans SPF, DKIM et DMARC peut être
  imité. On configure les trois, on surveille les rapports, et on sépare les
  domaines transactionnels et marketing.
- **Contenu** : on ne laisse pas un utilisateur écrire du HTML brut dans un
  modèle. On échappe les variables et on utilise une liste blanche de balises.
- **Liens** : un lien de suivi ne doit pas accepter une URL arbitraire. Sinon,
  le service devient une redirection ouverte utilisée pour du hameçonnage.
- **Désinscription** : le lien contient un jeton signé, pas seulement l'email.
  Sinon, n'importe qui peut désinscrire n'importe qui. On propose aussi un
  en-tête de désinscription en un clic pour les messages concernés.
- **Webhooks** : on vérifie la signature avec le secret du fournisseur, on
  borne l'âge de l'horodatage et on ignore un événement déjà traité.
- **SMS** : le coût par message est réel. Une boucle ou un formulaire abusé
  peut coûter cher. On limite par origine, par numéro et par type, et on alerte
  sur une hausse anormale.
- **Pièces jointes** : on borne la taille, on contrôle le type et on ne fait
  pas confiance au nom du fichier. Un lien signé à durée courte vaut mieux
  qu'une pièce jointe quand c'est possible.
- **Secrets** : les clés des fournisseurs sont dans un coffre, avec rotation et
  accès minimal. Un secret dans une variable d'environnement visible par tous
  les workers est déjà une fuite.
- **Vie privée** : on stocke une empreinte du destinataire pour le statut, et
  l'adresse réelle seulement le temps nécessaire dans un espace chiffré. On
  écrit la durée de conservation.
- **Consentement** : on distingue les messages transactionnels nécessaires des
  messages marketing. Les préférences et les suppressions sont lues avant
  chaque envoi, pas seulement à la création du compte.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Deux requêtes avec la même clé | une seule notification |
| Webhook sans signature | `401` |
| Webhook rejoué | aucune double mise à jour |
| Webhook avec un horodatage ancien | refusé |
| Fournisseur en timeout | réessai avec délai |
| Fournisseur en erreur définitive | `echec_definitif`, pas de boucle |
| Adresse en suppression | aucun envoi |
| Préférence email désactivée | aucun envoi email |
| Lien de désinscription modifié | refusé |
| Contenu utilisateur avec `<script>` | échappé |
| Pic de 10 000 demandes | file absorbe, API répond |
| Worker tué pendant l'envoi | message repris, pas perdu |

---

## 9. Lien avec notre code

Aucun code public d'Atlas n'implémente encore une file de notifications. On
décrit donc un service d'envoi d'e-mails par lots, à titre d'exemple, pour
comparer ce qui existe et ce qui manque.

| Sujet | Ce qu'on observe |
|---|---|
| Taille du lot | un lot de 5 messages |
| Envoi d'un lot | une fonction d'envoi dédiée |
| Statut d'échec | l'erreur est enregistrée |
| Statut de succès | la date d'envoi est enregistrée |
| Table des messages | les messages à envoyer sont persistés |
| Colonne d'envoi | `emailedAt` |
| Colonne d'erreur | `emailError` |
| Action d'envoi | un déclenchement manuel |
| Bouton « Renvoyer » | un renvoi manuel |
| Envoi réel | un adaptateur d'e-mail |
| Tâche quotidienne | un `GET` protégé par un secret |
| Planification | `vercel.json:3` | cron quotidien à 6 h |

Ce que ce code fait bien :

- il borne chaque lot pour rester sous la limite de temps d'une fonction ;
- il enregistre un statut visible par l'utilisateur ;
- il permet un renvoi manuel ;
- il protège la tâche planifiée par un secret.

Ce qui manque pour un vrai service de notifications :

- une file durable : aujourd'hui, la requête attend l'envoi du lot ;
- un réessai automatique avec délai croissant ;
- une file des messages morts ;
- une déduplication par clé d'idempotence ;
- des webhooks fournisseur pour connaître la livraison ;
- des préférences et une liste de suppression ;
- une limite de débit par fournisseur ;
- une séparation des canaux.

L'exercice ne dit pas que le code existant est mauvais. Il montre le chemin
entre un envoi par lots déclenché par l'utilisateur et un service partagé qui
absorbe un pic.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : recevoir une intention, l'envoyer par un ou plusieurs canaux,
   sans doubler, avec reprise et statut.
2. **Échelle** : 20 000 000 de notifications par jour, 231,5/s en moyenne,
   1 157/s au pic ; 810 e-mails/s, 289 push/s, 58 SMS/s.
3. **Capacité** : un fournisseur à 500 e-mails/s ne couvre pas 810/s. Il faut
   un second fournisseur, une file d'attente, ou les deux.
4. **Workers** : 200 ms par e-mail et 20 envois simultanés donnent 100/s par
   worker, donc 9 workers pour 810/s, plus un pour la panne.
5. **Stockage** : 10 Go de notifications par jour, 300 Go sur 30 jours,
   environ 450 Go avec les index.
6. **File** : une file par canal, absorbant le pic, avec une file des messages
   morts pour les échecs définitifs.
7. **Idempotence** : clé unique par intention, `event_id` unique pour les
   webhooks, état vérifié avant l'envoi.
8. **Données** : notifications, livraisons, modèles versionnés, préférences,
   suppressions, événements fournisseur, outbox.
9. **Sécurité** : SPF, DKIM, DMARC, signature des webhooks, échappement du
   contenu, liens contrôlés, désinscription signée, secrets dans un coffre.
10. **Mesure** : profondeur de file, latence, taux de succès, rebonds, plaintes,
    coût par canal, âge du plus vieux message.

### 10.2 Ce qui distingue une bonne réponse

- Elle sépare l'**acceptation** de l'**envoi**.
- Elle nomme la différence entre échec temporaire et échec définitif.
- Elle explique l'idempotence côté producteur et côté fournisseur.
- Elle traite les webhooks comme des entrées non fiables.
- Elle calcule la capacité d'un fournisseur au lieu de supposer qu'elle suffit.
- Elle relie le sujet au code existant sans prétendre qu'il fait déjà tout.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Envoyer dans la requête du producteur | accepter, mettre en file, répondre `202` |
| Réessai infini sans délai | délai croissant, jitter, limite d'essais |
| Une seule file pour tous les canaux | isoler les canaux lents |
| Déduplication en mémoire | clé unique en base |
| Croire au « exactement une fois » | au moins une fois + idempotence |
| Faire confiance au webhook sans signature | vérifier la signature |
| Stocker les adresses en clair partout | empreinte pour le statut, espace chiffré pour l'envoi |
| Oublier la liste de suppression | la lire avant chaque envoi |
| Mélanger marketing et transactionnel | types séparés, préférences distinctes |
| Ne pas mesurer la profondeur de file | alerter sur l'âge du plus vieux message |
| Mettre le secret fournisseur dans le code | coffre de secrets et rotation |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Comment évites-tu d'envoyer deux fois la même notification ?

**Réponse.** Le producteur envoie une clé d'idempotence qui décrit l'intention,
par exemple « bienvenue au compte 123 ». Le service a une contrainte d'unicité
sur cette clé : la deuxième requête retrouve la première notification et
renvoie le même identifiant. Côté worker, je vérifie l'état de la livraison
avant d'appeler le fournisseur, et j'utilise la clé d'idempotence du
fournisseur quand il en propose une. Je ne peux pas garantir zéro doublon dans
tous les cas de panne, mais je réduis fortement le risque. Si un doublon
arrive, le message doit rester compréhensible et le lien de désinscription
doit fonctionner.

### Question 2 — Que fais-tu quand le fournisseur d'e-mail tombe ?

**Réponse.** Je distingue les erreurs temporaires des erreurs définitives. Pour
un timeout ou un `5xx`, je réessaie avec un délai qui augmente et un peu
d'aléatoire, jusqu'à une limite. Pour une adresse invalide ou un rebond dur, je
marque l'échec définitif et j'ajoute le destinataire à la liste de suppression.
Si la panne dure, je bascule vers un second fournisseur si le contrat et la
réputation d'envoi le permettent. Je surveille la profondeur de file et l'âge
du message le plus ancien. Enfin, je ne laisse pas un échec définitif bloquer
la file : il part vers une file des messages morts avec une alerte.

### Question 3 — Pourquoi une file par canal plutôt qu'une seule file ?

**Réponse.** Parce qu'un canal lent ne doit pas retarder les autres. Un pic de
SMS ou une panne du fournisseur push ne doit pas empêcher l'envoi d'un code de
connexion par e-mail. Une file par canal permet de régler séparément le nombre
de workers, la limite de débit et les réessais. Le coût est une exploitation
un peu plus lourde : plus de files, plus de tableaux de bord. Je choisis ce
coût parce que les conséquences d'un retard sur un message critique sont plus
graves. Si le volume est petit et les canaux peu nombreux, une file unique avec
des priorités peut suffire ; je le réévalue avec les mesures.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| Amazon SES — présentation | <https://docs.aws.amazon.com/ses/latest/dg/Welcome.html> | envoi d'e-mails et limites |
| Amazon SES — quotas | <https://docs.aws.amazon.com/ses/latest/dg/quotas.html> | capacité et débit |
| Twilio — Programmable Messaging | <https://www.twilio.com/docs/messaging> | SMS et statuts |
| Twilio — sécurité | <https://www.twilio.com/docs/usage/security> | signature et bonnes pratiques |
| Firebase Cloud Messaging | <https://firebase.google.com/docs/cloud-messaging> | notifications push |
| SendGrid — documentation | <https://docs.sendgrid.com/> | e-mail transactionnel et webhooks |
| Google — règles pour les expéditeurs | <https://support.google.com/mail/answer/81126> | réputation et bonnes pratiques |
| RFC 5321 — SMTP | <https://www.rfc-editor.org/rfc/rfc5321.html> | protocole d'envoi |
| RFC 5322 — format des messages | <https://www.rfc-editor.org/rfc/rfc5322.html> | en-têtes et corps |
| RFC 7208 — SPF | <https://www.rfc-editor.org/rfc/rfc7208.html> | authentifier le domaine |
| RFC 6376 — DKIM | <https://www.rfc-editor.org/rfc/rfc6376.html> | signature du message |
| RFC 7489 — DMARC | <https://www.rfc-editor.org/rfc/rfc7489.html> | politique d'authentification |
| RFC 8058 — désinscription en un clic | <https://www.rfc-editor.org/rfc/rfc8058.html> | désinscription |
| Microservices.io — Transactional outbox | <https://microservices.io/patterns/data/transactional-outbox.html> | écrire et publier sans perdre |
| Amazon SQS — présentation | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html> | file durable |
| Amazon SNS — présentation | <https://docs.aws.amazon.com/sns/latest/dg/welcome.html> | diffusion multi-canal |
| BullMQ | <https://docs.bullmq.io/> | file et workers |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [04 — Système de connexion](04-systeme-connexion.md) · **Étape suivante :** [06 — File de tâches planifiées](06-file-taches-planifiees.md)
<!-- parcours-nav-footer:end -->
