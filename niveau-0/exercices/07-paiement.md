# 07 — Paiement

<!-- parcours-nav:start -->
> **Tu es ici : étape 22 sur 47 du parcours.** Bloc : Exercices, exercice 07.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : moyen.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une place de marché permet à des vendeurs de recevoir des paiements. On veut un
service de paiement qui :

- crée une intention de paiement pour une commande ;
- encaisse une carte, un moyen de paiement local ou un portefeuille ;
- ne débite jamais deux fois quand le client ou le réseau réessaie ;
- gère l'authentification forte demandée par la banque du client ;
- reçoit les événements du prestataire et met à jour l'état ;
- rembourse en totalité ou en partie ;
- tient un grand livre équilibré, auditable, sans solde recalculé au hasard ;
- rapproche chaque jour les paiements, les frais et les remboursements ;
- reste correct même si le prestataire, la base ou un worker tombe.

**Hors périmètre** : ouverture de comptes bancaires, conversion de devises,
crédit, portefeuille interne complexe, détection de fraude avancée par
apprentissage automatique.

Le service ne stocke pas de numéro de carte. Il délègue la saisie au
prestataire ou à un composant dédié, et ne garde qu'un jeton et une référence.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui paie qui, et pour quoi ? | Le flux d'argent et les responsabilités |
| Quels moyens de paiement au départ ? | Chaque moyen a ses règles et ses délais |
| Le prestataire est-il unique ? | Dépendance, bascule, contrats |
| Qui porte le risque de fraude ? | La place de marché ou le vendeur |
| Quand l'argent est-il considéré comme reçu ? | Autorisation, capture, règlement |
| Combien de temps garder les traces ? | Obligations comptables et litiges |
| Comment rembourse-t-on ? | Total, partiel, frais, délais |
| Que se passe-t-il en cas de litige ? | Gel, preuve, délai de réponse |
| Quelles données de carte touche-t-on ? | Périmètre PCI et choix d'architecture |
| Quelle devise et quelle précision ? | Les centimes ne sont pas des nombres flottants |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | créer une intention avec un montant et une devise |
| Fonction obligatoire | empêcher le double débit sur une même clé |
| Fonction obligatoire | enregistrer chaque changement d'état avec la source |
| Fonction obligatoire | recevoir et vérifier les webhooks du prestataire |
| Fonction optionnelle | remboursement partiel |
| Fonction optionnelle | plusieurs prestataires |
| Critère d'acceptation | une même clé d'idempotence produit un seul paiement |
| Critère d'acceptation | le grand livre est équilibré après chaque opération |
| Critère d'acceptation | un webhook rejoué ne change pas l'état deux fois |
| Contrainte | aucun numéro de carte complet ne touche notre base |
| Contrainte | les montants sont en entiers, dans l'unité minimale |
| Refus | un solde modifié par un `UPDATE` sans écriture au grand livre |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à poser les
calculs, pas à décrire un système réel.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Paiements par jour | 5 000 000 | compter les transactions |
| H-02 | Facteur de pic | 5 | mesure des journaux |
| H-03 | Montant moyen | 2 500 unités minimales | mesure comptable |
| H-04 | Événements webhook par paiement | 3 | mesure du prestataire |
| H-05 | Écritures comptables par paiement | 4 | règle comptable |
| H-06 | Taille d'une écriture | 200 octets | mesurer la base |
| H-07 | Conservation comptable | 7 ans | obligation à valider |
| H-08 | Conservation des clés d'idempotence | 7 jours | décision produit |
| H-09 | Taux de remboursement | 1 % | mesure |
| H-10 | Taux de litige | 0,1 % | mesure |
| H-11 | Taille d'un événement webhook | 2 Ko | mesure |
| H-12 | Conservation des webhooks | 7 jours | décision d'exploitation |
| H-13 | Débit de rapprochement | 10 000 paiements/s | banc d'essai |
| H-14 | Taux de frais | 1,5 % | hypothèse de contrat, à remplacer par le vrai tarif |

### 3.2 Débit moyen et pic

```text
débit moyen = 5 000 000 / 86 400
            ≈ 57,9 paiements/s
débit au pic = 57,9 × 5
             ≈ 289 paiements/s
```

### 3.3 Webhooks

```text
événements par jour = 5 000 000 × 3
                    = 15 000 000
débit moyen = 15 000 000 / 86 400
            ≈ 173,6 /s
débit au pic = 173,6 × 5
             ≈ 868 /s
```

Un pic de webhooks peut arriver après une panne du prestataire, quand il
renvoie les événements en retard. Il faut prévoir une file qui absorbe ce
rattrapage.

### 3.4 Écritures comptables

```text
écritures par jour = 5 000 000 × 4
                   = 20 000 000
taille par jour = 20 000 000 × 200 octets
                = 4 000 000 000 octets
                ≈ 4 Go
sur 7 ans = 4 Go × 365 × 7
          = 10 220 Go
          ≈ 10 To
```

Dix téraoctets bruts ne tiennent pas confortablement dans une seule base sans
réflexion. On archive les années anciennes, on compresse, et on sépare le grand
livre chaud du grand livre historique. Ce chiffre est une hypothèse de
dimensionnement, pas une prévision.

### 3.5 Clés d'idempotence

```text
clés = 5 000 000 × 7 jours
     = 35 000 000
mémoire = 35 000 000 × 200 octets
        = 7 000 000 000 octets
        ≈ 7 Go
```

### 3.6 Remboursements et litiges

```text
remboursements par jour = 5 000 000 × 1 %
                        = 50 000
litiges par jour = 5 000 000 × 0,1 %
                 = 5 000
```

Ces volumes sont plus faibles, mais chaque litige demande une preuve et un
délai de réponse. Le système doit garder l'état, les événements et les
justificatifs.

### 3.7 Rapprochement quotidien

```text
paiements à rapprocher = 5 000 000
débit de lecture = 10 000 /s
durée = 5 000 000 / 10 000
      = 500 s
      ≈ 8 min 20 s
```

Le rapprochement doit être idempotent : le relancer ne doit pas corriger deux
fois le même écart.

### 3.8 Exemple de grand livre

Paiement de 2 500 unités, frais hypothétiques de 1,5 % :

```text
frais = 2 500 × 1,5 %
      = 37,5
arrondi = 38 unités
part du vendeur = 2 500 - 38
                = 2 462 unités
```

Écritures :

| Compte | Sens | Montant |
|---|---|---:|
| Encaissement | débit | 2 500 |
| Dette envers le vendeur | crédit | 2 462 |
| Revenu de frais | crédit | 38 |

```text
total débits  = 2 500
total crédits = 2 462 + 38
              = 2 500
```

Le grand livre est équilibré. L'arrondi est une décision écrite, pas un effet
de bord d'un nombre flottant.

### 3.9 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| taux de succès par moyen de paiement | qualité du parcours |
| latence de création et de confirmation | expérience client |
| taux de webhooks en retard | santé du prestataire |
| nombre de rejeux de webhook | idempotence |
| écart de rapprochement | erreur ou fraude |
| âge du plus vieil événement non traité | alerte |
| nombre de litiges par vendeur | risque |
| taille du grand livre | archivage |
| taux d'échec d'authentification forte | parcours et conformité |

---

## 4. API

### 4.1 Créer une intention de paiement

```http
POST /v1/paiements
Authorization: Bearer <jeton de service>
Idempotency-Key: commande-98765-paiement-1
Content-Type: application/json

{
  "commande_id": "98765",
  "montant_min": 2500,
  "devise": "EUR",
  "moyen": "carte",
  "retour_url": "https://exemple.test/commande/98765/retour"
}
```

Réponse :

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "paiement_id": "p_01J...",
  "statut": "cree",
  "montant_min": 2500,
  "devise": "EUR",
  "client_secret": "cs_..."
}
```

Le `client_secret` sert au composant de saisie du prestataire. Il ne contient
aucune donnée de carte et expire vite.

### 4.2 Routes

| Méthode | Route | Rôle | Codes |
|---|---|---|---|
| `POST` | `/v1/paiements` | créer une intention | `201`, `409`, `422` |
| `GET` | `/v1/paiements/{id}` | lire l'état | `200`, `404` |
| `POST` | `/v1/paiements/{id}/confirmer` | demander la confirmation | `200`, `202`, `402` |
| `POST` | `/v1/paiements/{id}/annuler` | annuler avant capture | `200`, `409` |
| `POST` | `/v1/remboursements` | rembourser | `201`, `409`, `422` |
| `GET` | `/v1/remboursements/{id}` | lire un remboursement | `200`, `404` |
| `POST` | `/v1/webhooks/prestataire/{nom}` | recevoir un événement | `200`, `401` |
| `GET` | `/v1/grand-livre/comptes/{id}/ecritures` | lire les écritures | `200`, `403` |

Les routes de lecture du grand livre sont réservées aux rôles comptables et
d'audit. Un vendeur ne voit que ses propres mouvements.

### 4.3 Cycle de vie

```mermaid
stateDiagram-v2
    [*] --> cree
    cree --> en_attente_authentification
    cree --> en_traitement
    en_attente_authentification --> en_traitement
    en_attente_authentification --> echoue
    en_traitement --> reussi
    en_traitement --> echoue
    cree --> annule
    en_attente_authentification --> annule
    reussi --> rembourse_partiel
    reussi --> rembourse_total
    rembourse_partiel --> rembourse_total
    reussi --> litige
```

Le litige lui-même a ses propres états (`ouvert`, `gagne`, `perdu`, `annule`)
dans la table `litiges`. Le paiement, lui, reste dans l'état `litige` tant que
le dossier n'est pas clos.

Chaque transition a une source : API, webhook, tâche de rapprochement ou
action d'administration. On ne passe jamais d'un état à un autre sans écrire
l'événement qui l'a provoqué.

### 4.4 Remboursement

```http
POST /v1/remboursements
Idempotency-Key: remboursement-98765-1
Content-Type: application/json

{
  "paiement_id": "p_01J...",
  "montant_min": 1000,
  "raison": "retour_partiel"
}
```

Un remboursement partiel ne peut pas dépasser le montant restant. La contrainte
est vérifiée côté serveur, avec un verrou sur le paiement, pas seulement dans
l'interface.

### 4.5 Webhook

```http
POST /v1/webhooks/prestataire/prestataire-a
Content-Type: application/json
X-Signature: t=1764925200,v1=...

{
  "event_id": "evt_123",
  "type": "paiement.reussi",
  "paiement_id": "p_01J...",
  "montant_min": 2500,
  "devise": "EUR",
  "occurred_at": "2026-12-05T10:00:00Z"
}
```

On vérifie la signature, on borne l'âge de l'horodatage, on ignore un
`event_id` déjà vu, puis on traite l'événement de façon idempotente. Un webhook
peut arriver avant la réponse de l'API, deux fois, ou dans le désordre.

---

## 5. Modèle de données

### 5.1 Intentions de paiement

```sql
CREATE TABLE paiements (
  id              uuid PRIMARY KEY,
  commande_id     text NOT NULL,
  vendeur_id      bigint NOT NULL,
  montant_min     bigint NOT NULL CHECK (montant_min > 0),
  devise          char(3) NOT NULL,
  statut          text NOT NULL DEFAULT 'cree'
                  CHECK (statut IN ('cree', 'en_attente_authentification',
                                    'en_traitement', 'reussi', 'echoue',
                                    'annule', 'rembourse_partiel',
                                    'rembourse_total', 'litige')),
  prestataire     text,
  reference_prestataire text,
  cle_idempotence text NOT NULL,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  modifie_le      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cle_idempotence)
);

CREATE UNIQUE INDEX paiements_reference_idx
  ON paiements (prestataire, reference_prestataire)
  WHERE reference_prestataire IS NOT NULL;
```

Le montant est un entier dans l'unité minimale de la devise. On n'utilise pas
un nombre flottant pour de l'argent.

### 5.2 Tentatives

```sql
CREATE TABLE tentatives_paiement (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  paiement_id    uuid NOT NULL REFERENCES paiements(id) ON DELETE CASCADE,
  prestataire    text NOT NULL,
  statut         text NOT NULL,
  code_erreur    text,
  reference      text,
  cree_le        timestamptz NOT NULL DEFAULT now()
);
```

Une intention peut avoir plusieurs tentatives : la première est refusée, le
client essaie une autre carte. L'intention garde l'identité de la commande, les
tentatives gardent l'historique.

### 5.3 Remboursements

```sql
CREATE TABLE remboursements (
  id              uuid PRIMARY KEY,
  paiement_id     uuid NOT NULL REFERENCES paiements(id),
  montant_min     bigint NOT NULL CHECK (montant_min > 0),
  statut          text NOT NULL DEFAULT 'en_attente'
                  CHECK (statut IN ('en_attente', 'reussi', 'echoue')),
  reference_prestataire text,
  cle_idempotence text NOT NULL,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cle_idempotence)
);
```

### 5.4 Grand livre en partie double

```sql
CREATE TABLE ecritures (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  transaction_id uuid NOT NULL,
  compte_id      bigint NOT NULL,
  sens           text NOT NULL CHECK (sens IN ('debit', 'credit')),
  montant_min    bigint NOT NULL CHECK (montant_min > 0),
  devise         char(3) NOT NULL,
  reference      text NOT NULL,
  cree_le        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ecritures_transaction_idx ON ecritures (transaction_id);
CREATE INDEX ecritures_compte_idx ON ecritures (compte_id, cree_le);
```

Pour chaque `transaction_id`, la somme des débits doit égaler la somme des
crédits, dans la même devise. Une contrainte `CHECK` ne suffit pas à exprimer
cette règle sur plusieurs lignes : on l'écrit dans le code, on la vérifie par
un test et par le rapprochement.

### 5.5 Comptes du grand livre

```sql
CREATE TABLE comptes_grand_livre (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type        text NOT NULL CHECK (type IN ('actif', 'passif',
                                            'revenu', 'charge')),
  proprietaire_type text NOT NULL,
  proprietaire_id   bigint,
  devise      char(3) NOT NULL,
  cree_le     timestamptz NOT NULL DEFAULT now()
);
```

On ne stocke pas un « solde » modifiable comme source de vérité. Le solde est
la somme des écritures, ou une vue matérialisée recalculée et vérifiée. Une
colonne de solde peut exister pour la vitesse, mais elle doit être dérivée et
réconciliée.

### 5.6 Événements du prestataire

```sql
CREATE TABLE evenements_paiement (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  prestataire text NOT NULL,
  event_id    text NOT NULL,
  type        text NOT NULL,
  paiement_id uuid,
  recu_le     timestamptz NOT NULL DEFAULT now(),
  traite_le   timestamptz,
  charge      jsonb NOT NULL,
  UNIQUE (prestataire, event_id)
);
```

L'unicité `(prestataire, event_id)` est la première protection contre le rejeu.
La seconde est la machine à états : un événement qui ferait revenir un paiement
de `reussi` à `en_traitement` est ignoré ou journalisé comme anomalie.

### 5.7 Boîte de sortie (outbox)

```sql
CREATE TABLE outbox_paiement (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  paiement_id    uuid NOT NULL,
  type_evenement text NOT NULL,
  cree_le        timestamptz NOT NULL DEFAULT now(),
  traite_le      timestamptz
);
```

L'écriture métier et l'événement à publier sont dans la même transaction. Un
relais pousse l'événement vers la file. Sans cette boîte, un paiement peut être
enregistré sans que le reste du système soit prévenu.

### 5.8 Litiges

```sql
CREATE TABLE litiges (
  id             uuid PRIMARY KEY,
  paiement_id    uuid NOT NULL REFERENCES paiements(id),
  montant_min    bigint NOT NULL CHECK (montant_min > 0),
  statut         text NOT NULL
                 CHECK (statut IN ('ouvert', 'gagne', 'perdu', 'annule')),
  echeance_reponse timestamptz,
  cree_le        timestamptz NOT NULL DEFAULT now()
);
```

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Client"] -->|"créer / confirmer"| API["API paiement"]
    API -->|"transaction"| PG[("PostgreSQL<br/>paiements<br/>grand livre<br/>outbox")]
    API -->|"créer une intention"| P["Prestataire de paiement"]
    P -->|"page de saisie"| C
    P -->|"webhooks signés"| WH["API webhooks"]
    WH -->|"event_id unique"| PG
    PG -->|"relais outbox"| Q["File d'événements"]
    Q --> W1["Worker comptable"]
    Q --> W2["Worker notifications"]
    W1 -->|"écritures"| PG
    W2 -->|"e-mail / push"| N["Service de notifications"]
    R["Tâche de rapprochement"] -->|"lit le relevé"| P
    R -->|"corrige les écarts"| PG
    ADM["Équipe comptable"] -->|"lecture"| PG
```

### 6.1 Chemin d'un paiement

1. Le client demande une intention avec une clé d'idempotence.
2. L'API vérifie la commande, le montant et le vendeur côté serveur.
3. Elle crée la ligne `paiements` et une ligne d'outbox.
4. Elle appelle le prestataire et renvoie le `client_secret`.
5. Le client saisit la carte chez le prestataire, pas chez nous.
6. Le prestataire envoie un webhook de succès ou d'échec.
7. L'API vérifie la signature et l'unicité de l'événement.
8. Un worker écrit les lignes du grand livre dans une transaction.
9. Un autre worker prévient le vendeur et le client.
10. Le rapprochement quotidien compare notre grand livre au relevé.

### 6.2 Panne entre l'appel et le webhook

Le client peut ne pas recevoir la réponse, ou le webhook peut arriver avant
elle. L'état est relu chez le prestataire, puis appliqué avec la même clé. Un
paiement n'est jamais considéré comme réussi uniquement parce que le
navigateur l'a dit.

### 6.3 Panne entre le webhook et le grand livre

L'événement est d'abord enregistré, puis traité. Si le worker tombe après
l'enregistrement mais avant l'écriture comptable, l'événement reste à traiter.
Le traitement est idempotent : une écriture déjà présente n'est pas rejouée.

### 6.4 Rapprochement

Chaque jour, une tâche lit le relevé du prestataire et le compare à nos
paiements. Trois cas :

- tout correspond : rien à faire ;
- un paiement manque de notre côté : on le crée depuis le relevé ;
- un écart de montant ou de statut : on alerte, on ne corrige pas à l'aveugle.

Le rapprochement est une sécurité, pas un remplacement de la transaction.

---

## 7. Choix et compromis

### 7.1 Formulaire de carte chez nous ou chez le prestataire

| Sujet | Formulaire hébergé par le prestataire | Formulaire de carte chez nous |
|---|---|---|
| Périmètre PCI | réduit | beaucoup plus large |
| Contrôle visuel | limité | total |
| Données de carte | ne touchent pas notre serveur | traversent notre serveur |
| Complexité | faible | élevée |
| Risque | faible | fuite et non-conformité |

Choix proposé : **saisie hébergée ou champs tokenisés par le prestataire**. On
ne stocke jamais le numéro complet, le cryptogramme ni la piste de la carte.

### 7.2 Idempotence

Chaque création et chaque remboursement porte une clé d'idempotence. La clé est
unique en base. Deux requêtes identiques renvoient le même objet. Côté
prestataire, on transmet aussi une clé quand il la propose.

### 7.3 Machine à états

Une machine à états explicite évite les transitions impossibles : un paiement
`reussi` ne redevient pas `en_traitement` parce qu'un vieux webhook arrive en
retard. On compare l'horodatage et la version de l'événement, et on journalise
les anomalies.

### 7.4 Grand livre en partie double

| Sujet | Colonne de solde | Grand livre |
|---|---|---|
| Audit | faible | complet |
| Correction | difficile | écriture de correction |
| Performance | rapide | somme ou vue matérialisée |
| Erreur | silencieuse | détectable par l'équilibre |
| Histoire | perdue | conservée |

Choix proposé : **grand livre en partie double**. Une colonne de solde peut
être ajoutée comme cache, mais elle n'est pas la source de vérité.

### 7.5 Cohérence forte ou eventual

Le débit et les écritures comptables doivent être fortement cohérents dans la
même transaction. Les notifications, les tableaux de bord et les e-mails
peuvent être éventuellement cohérents. On ne mélange pas les deux.

### 7.6 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Données de carte | jamais stockées | base avec numéro | PCI et risque |
| Montant | entiers en unité minimale | nombre flottant | arrondi faux |
| Idempotence | clé unique en base | mémoire du serveur | survit au redémarrage |
| État | machine à états | `UPDATE` libre | transitions invalides |
| Comptabilité | partie double | solde modifié | audit et correction |
| Publication | outbox | double écriture | perte d'événement |
| Webhooks | signature + event_id | confiance au corps | usurpation et rejeu |
| Rapprochement | quotidien + alerte | correction automatique | ne pas masquer un écart |
| Prestataire | un principal, un secours | un seul sans plan | continuité |
| Remboursement | verrou sur le paiement | vérification dans l'interface | course entre deux remboursements |

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Client | Usurpation d'un compte | authentification forte, session courte |
| Commande | Montant modifié par le client | montant calculé côté serveur |
| Paiement | Double débit | clé d'idempotence, contrainte unique |
| Webhook | Faux événement | signature, horodatage, event_id |
| Grand livre | Écriture non autorisée | rôle comptable, audit, transaction |
| Vendeur | Accès aux paiements d'un autre | contrôle d'accès par propriétaire |
| Données | Fuite de carte | tokenisation, jamais de PAN |
| Service | Déni de service | limite, file bornée, priorité |
| Litige | Répudiation | preuves, journaux, horodatage |
| Prestataire | Compromission d'une clé | coffre, rotation, alerte |

### 8.2 Points sensibles

- **Périmètre PCI** : on ne stocke ni numéro complet, ni cryptogramme, ni piste.
  La saisie se fait chez le prestataire. Le périmètre le plus petit est le plus
  sûr et le moins cher à auditer.
- **Montant** : le client ne choisit pas le prix. Le serveur relit la commande,
  vérifie la devise et calcule les frais. Un montant envoyé par le client est
  une intention, pas une vérité.
- **Idempotence** : une clé réutilisée avec un corps différent est un conflit,
  pas un nouveau paiement. On répond `409` et on alerte.
- **Webhooks** : signature avec le secret du prestataire, tolérance d'horloge
  courte, `event_id` unique, mise à jour conditionnelle par état.
- **Rejeu** : un événement ancien ne doit pas annuler un remboursement récent.
  On compare la version et l'horodatage.
- **Autorisation** : un vendeur ne lit que ses paiements. On vérifie
  l'appartenance à chaque requête, pas seulement l'identifiant.
- **Course** : deux remboursements simultanés peuvent dépasser le montant. On
  verrouille la ligne du paiement ou on utilise une contrainte de somme.
- **Secrets** : clés du prestataire, secret de webhook et clés de chiffrement
  dans un coffre, avec rotation et accès minimal.
- **Journal** : jamais de numéro de carte, de cryptogramme, de jeton de session
  ou de secret. On journalise des identifiants et des codes.
- **Fraude** : on ajoute des limites par compte, par carte tokenisée et par
  vendeur, et on surveille les schémas anormaux. La fraude n'est pas qu'un
  problème de modèle : c'est aussi un problème de règles et d'exploitation.
- **Litiges** : on garde les preuves pendant la durée nécessaire, avec accès
  restreint et journalisé.
- **Vie privée** : les données de paiement et les données personnelles sont
  conservées selon des durées distinctes, écrites et appliquées.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Deux créations avec la même clé | un seul paiement |
| Même clé, corps différent | `409` |
| Webhook sans signature | `401` |
| Webhook rejoué | aucun double effet |
| Webhook ancien après un remboursement | ignoré ou journalisé |
| Montant négatif | `422` |
| Devise inconnue | `422` |
| Remboursement supérieur au montant | `422` |
| Deux remboursements simultanés | le total ne dépasse pas |
| Vendeur lit un paiement d'un autre | `403` |
| Client modifie le montant | le serveur garde le prix de la commande |
| Worker tué après le débit | paiement repris, pas de double écriture |
| Relevé avec un écart | alerte, pas de correction aveugle |

---

## 9. Lien avec notre code

Il n'existe pas encore de code de paiement dans nos dépôts. On ne prétend donc
pas relier cet exercice à un composant qui n'existe pas.

Deux briques existantes sont utiles à connaître :

- l'authentification de B05, pour protéger les routes d'administration et
  identifier l'opérateur qui rembourse :
  [`../nestjs/B05-authentification/src/auth/auth.service.ts:117`](../nestjs/B05-authentification/src/auth/auth.service.ts) ;
- la tâche planifiée décrite dans l'[exercice 06](06-file-taches-planifiees.md),
  qui montre un rappel quotidien protégé par un secret.

Ces briques ne remplacent pas un système de paiement. Un webhook de ventes
n'est pas un webhook de carte bancaire, et une tâche de rappel n'est pas un
rapprochement comptable. L'exercice reste une conception à valider avant tout
code.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : encaisser, tracer, rembourser et rapprocher, sans double débit
   ni stockage de carte.
2. **Échelle** : 5 000 000 de paiements par jour, 57,9/s en moyenne, 289/s au
   pic ; 15 000 000 de webhooks par jour, 868/s au pic.
3. **Grand livre** : 20 000 000 d'écritures par jour, 4 Go par jour, environ
   10 To sur 7 ans ; archivage et compression nécessaires.
4. **API** : intention, confirmation, annulation, remboursement, webhook,
   lecture du grand livre. Clé d'idempotence sur les écritures.
5. **Données** : paiements, tentatives, remboursements, comptes, écritures,
   événements, litiges, outbox.
6. **État** : machine à états explicite, source de chaque transition, rejeu
   ignoré.
7. **Comptabilité** : partie double, montants entiers, équilibre vérifié,
   solde dérivé.
8. **Prestataire** : saisie hébergée, tokenisation, webhooks signés, clé
   d'idempotence transmise.
9. **Sécurité** : pas de PAN, autorisation par propriétaire, montant serveur,
   coffre de secrets, audit.
10. **Exploitation** : rapprochement quotidien, alerte sur écart, métriques de
    succès, latence, litiges.

### 10.2 Ce qui distingue une bonne réponse

- Elle ne stocke pas la carte et explique pourquoi.
- Elle sépare autorisation, capture et règlement.
- Elle nomme la clé d'idempotence et la contrainte unique.
- Elle écrit le grand livre en partie double, pas un solde modifié.
- Elle traite le webhook comme une entrée non fiable.
- Elle décrit le rapprochement, pas seulement le paiement heureux.
- Elle distingue cohérence forte de la comptabilité et cohérence éventuelle des
  notifications.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Stocker le numéro de carte | tokenisation chez le prestataire |
| Montant en nombre flottant | entier en unité minimale |
| Faire confiance au montant du client | recalcul serveur |
| Pas de clé d'idempotence | contrainte unique et réponse stable |
| Webhook sans signature | vérifier la signature |
| `event_id` ignoré | contrainte unique |
| Mettre à jour l'état sans machine à états | transitions explicites |
| Solde modifié directement | écriture au grand livre |
| Corriger un écart sans trace | alerte et écriture de correction |
| Remboursement sans verrou | course entre deux remboursements |
| Journaliser la carte ou le jeton | masquer les données sensibles |
| Croire qu'un paiement réussi est réglé | distinguer succès, capture et règlement |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Comment empêches-tu un double débit ?

**Réponse.** Je mets une clé d'idempotence sur la création du paiement, avec
une contrainte d'unicité en base. Si le client ou le réseau réessaie, la
deuxième requête retrouve la même intention et renvoie le même résultat. Je
transmets aussi une clé au prestataire quand il la propose. Côté remboursement,
je verrouille la ligne du paiement et je vérifie le montant restant avant
d'écrire. Enfin, je rends le traitement des webhooks idempotent avec un
`event_id` unique et une machine à états. Je pars du principe qu'un rejeu peut
arriver : le système doit le supporter, pas seulement l'espérer.

### Question 2 — Pourquoi un grand livre en partie double plutôt qu'une colonne de solde ?

**Réponse.** Une colonne de solde est rapide mais elle ne dit pas pourquoi le
solde a changé. En partie double, chaque opération écrit au moins deux lignes,
et la somme des débits égale la somme des crédits. Une erreur se voit, une
correction laisse une trace, et un audit peut reconstruire l'histoire. Je peux
garder une colonne de solde comme cache ou vue matérialisée, mais la source de
vérité reste les écritures. Pour de l'argent, la capacité à expliquer et à
corriger vaut plus que la petite économie de lecture.

### Question 3 — Que fais-tu si le webhook du prestataire arrive en retard ou deux fois ?

**Réponse.** J'enregistre d'abord l'événement avec son `event_id` unique. Si je
l'ai déjà vu, je ne le traite pas une seconde fois. Ensuite, je compare
l'horodatage et l'état actuel : un événement ancien ne doit pas faire reculer
un paiement déjà réussi ou remboursé. Je journalise l'anomalie au lieu de
l'appliquer. Si le webhook manque, le rapprochement quotidien relit le relevé du
prestataire et crée l'événement manquant. Le webhook accélère la mise à jour,
mais il n'est pas la seule source de vérité.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| Stripe — Idempotent requests | <https://docs.stripe.com/api/idempotent_requests> | clé d'idempotence |
| Stripe — Webhooks | <https://docs.stripe.com/webhooks> | réception et signature |
| Stripe — Payment Intents | <https://docs.stripe.com/payments/payment-intents> | cycle d'une intention |
| Stripe — Cycle de vie | <https://docs.stripe.com/payments/paymentintents/lifecycle> | états et transitions |
| Stripe — 3D Secure | <https://docs.stripe.com/payments/3d-secure> | authentification forte |
| Stripe — Remboursements | <https://docs.stripe.com/refunds> | remboursement total et partiel |
| Stripe — Litiges | <https://docs.stripe.com/disputes> | contestation et preuves |
| Stripe — Devises | <https://docs.stripe.com/currencies> | unités minimales |
| Stripe — Cartes de test | <https://docs.stripe.com/testing> | scénarios de test |
| Stripe — Designing with idempotency | <https://stripe.com/blog/idempotency> | conception d'API idempotente |
| PCI Security Standards Council — PCI DSS | <https://www.pcisecuritystandards.org/standards/pci-dss/> | périmètre et exigences |
| EMVCo — 3-D Secure | <https://www.emvco.com/emv-technologies/3-d-secure/> | authentification du porteur |
| Microservices.io — Transactional outbox | <https://microservices.io/patterns/data/transactional-outbox.html> | publier sans perdre |
| Microservices.io — Saga | <https://microservices.io/patterns/data/saga.html> | transactions réparties |
| PostgreSQL — Transaction Isolation | <https://www.postgresql.org/docs/current/transaction-iso.html> | concurrence et verrous |
| OWASP ASVS | <https://asvs.owasp.org/> | vérification de sécurité |
| RFC 9457 — Problem Details | <https://www.rfc-editor.org/rfc/rfc9457.html> | format d'erreur |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [06 — File de tâches planifiées](06-file-taches-planifiees.md) · **Étape suivante :** [08 — Recherche et autocomplétion](08-recherche-autocompletion.md)
<!-- parcours-nav-footer:end -->
