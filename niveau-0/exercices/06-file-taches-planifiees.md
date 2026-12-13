# 06 — File de tâches planifiées

<!-- parcours-nav:start -->
> **Tu es ici : étape 21 sur 47 du parcours.** Bloc : Exercices, exercice 06.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : moyen.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Une application doit exécuter des tâches plus tard, sans bloquer la requête de
l'utilisateur :

- envoyer un rappel 24 heures avant une échéance ;
- régénérer un rapport chaque matin ;
- réessayer un appel à un service externe après une panne ;
- supprimer des données arrivées à échéance ;
- recalculer un classement toutes les cinq minutes ;
- rattraper les tâches manquées après un arrêt.

On veut une **file de tâches planifiées** qui :

- accepte une tâche avec une date d'exécution ;
- exécute chaque tâche au moins une fois ;
- reprend une tâche si un worker meurt ;
- réessaie les échecs temporaires avec un délai croissant ;
- place les échecs définitifs dans une file séparée ;
- gère des tâches récurrentes (chaque heure, chaque jour) ;
- ne double pas une tâche quand le producteur réessaie ;
- reste compréhensible et observable par l'équipe.

**Hors périmètre** : orchestrateur de workflows complexes, exécution de code
arbitraire fourni par l'utilisateur, traitement de flux d'événements en
continu.

Une tâche est une **unité de travail nommée** avec des données bornées, pas un
programme complet envoyé par un client.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Quelles tâches sont ponctuelles, lesquelles sont récurrentes ? | Le modèle et le scheduler diffèrent |
| Quelle précision de temps est attendue ? | À la seconde, à la minute, dans l'heure ? |
| Que se passe-t-il si une tâche tourne deux fois ? | Le traitement doit-il être idempotent ? |
| Combien de temps une tâche peut-elle durer ? | Fixe le bail et le découpage |
| Que faire après un arrêt de plusieurs heures ? | Rattraper, ignorer, ou exécuter une fois |
| Qui peut créer une tâche ? | Un service, un administrateur, l'utilisateur ? |
| Quelles tâches sont urgentes ? | Priorité, files séparées |
| Combien de temps garder l'historique ? | Stockage et audit |
| Que faire d'une tâche qui échoue toujours ? | File des messages morts et alerte |

### 02 — Cahier des charges minimal

| Question | Exemple de réponse attendue |
|---|---|
| Fonction obligatoire | créer une tâche avec une date d'exécution |
| Fonction obligatoire | exécuter au moins une fois, même après un redémarrage |
| Fonction obligatoire | réessayer un échec temporaire avec un délai croissant |
| Fonction obligatoire | ne pas exécuter une tâche annulée |
| Fonction optionnelle | tâches récurrentes avec fuseau horaire |
| Fonction optionnelle | priorité et limite par client |
| Critère d'acceptation | une tâche créée avec `run_at` passé s'exécute rapidement |
| Critère d'acceptation | un worker tué pendant l'exécution ne perd pas la tâche |
| Critère d'acceptation | la même clé d'idempotence ne crée qu'une tâche |
| Contrainte | aucune tâche ne bloque la file indéfiniment |
| Contrainte | l'heure de référence est celle de la base, pas celle du worker |
| Refus | un `sleep` dans le processus de l'API pour attendre l'heure |

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à poser les
calculs, pas à décrire un système réel.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Tâches créées par jour | 20 000 000 | compter la table |
| H-02 | Facteur de pic | 10 | mesure des journaux |
| H-03 | Durée moyenne d'une tâche | 500 ms | mesure des exécutions |
| H-04 | Concurrence par worker | 50 | réglage mesuré |
| H-05 | Taille d'une ligne de tâche | 1 Ko | mesurer la base |
| H-06 | Conservation des tâches terminées | 30 jours | décision produit |
| H-07 | Tâches récurrentes actives | 100 000 | inventaire |
| H-08 | Taux d'échec temporaire | 1 % | mesure |
| H-09 | Essais maximum | 3 | décision produit |
| H-10 | Bail d'exécution (lease) | 30 s | mesure du p99 |
| H-11 | Lot de réservation par cycle | 500 | réglage mesuré |
| H-12 | Intervalle de scrutation | 100 ms | réglage mesuré |
| H-13 | Taille d'une ligne d'exécution | 300 octets | mesure |
| H-14 | Conservation des exécutions | 90 jours | décision d'audit |

### 3.2 Débit moyen et pic

```text
débit moyen = 20 000 000 / 86 400
            ≈ 231,5 tâches/s
débit au pic = 231,5 × 10
             ≈ 2 315 tâches/s
```

On arrondit à **2 500 tâches/s** pour dimensionner avec une petite marge.

### 3.3 Capacité d'un worker

```text
débit par worker = concurrence / durée moyenne
                 = 50 / 0,5 s
                 = 100 tâches/s
workers nécessaires = 2 500 / 100
                    = 25
avec marge de panne = 30 workers
```

Ce calcul suppose que la tâche passe tout son temps à travailler. Si elle
attend un service externe, la concurrence doit être plus élevée ou la durée
doit être découpée.

### 3.4 Capacité de réservation en base

Avec un cycle toutes les 100 ms et un lot de 500 :

```text
réservations par seconde = 500 / 0,1 s
                         = 5 000 tâches/s
```

Le besoin au pic est de 2 500/s. La capacité théorique est donc le double.
Mais chaque réservation est une transaction avec verrou : il faut mesurer, car
un `SELECT ... FOR UPDATE SKIP LOCKED` sur une grande table peut coûter plus
cher qu'une simple lecture.

### 3.5 Stockage des tâches

```text
par jour = 20 000 000 × 1 Ko
         = 20 000 000 Ko
         = 20 Go
30 jours = 20 Go × 30
         = 600 Go
avec index × 1,3 ≈ 780 Go
```

### 3.6 Stockage des exécutions

```text
par jour = 20 000 000 × 300 octets
         = 6 000 000 000 octets
         ≈ 6 Go
90 jours = 6 Go × 90
         = 540 Go
```

On peut archiver les exécutions anciennes et ne garder que les échecs. C'est
une décision de conservation à écrire.

### 3.7 Tâches récurrentes

Pour 100 000 planifications actives :

```text
une fois par heure  = 100 000 / 3 600
                    ≈ 27,8 déclenchements/s
une fois par minute = 100 000 / 60
                    ≈ 1 667 déclenchements/s
```

Le débit des tâches récurrentes dépend donc entièrement de la fréquence. Il
faut mesurer la distribution réelle, pas seulement le nombre de planifications.

### 3.8 Réessais

```text
échecs temporaires par jour = 20 000 000 × 1 %
                            = 200 000
débit moyen de réessai ≈ 200 000 / 86 400
                       ≈ 2,3 /s
```

Avec 3 essais au maximum, le pire cas est borné. Sans limite, une tâche qui
échoue toujours peut tourner en boucle et saturer la file.

### 3.9 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence entre `run_at` et début | respect de la planification |
| profondeur de file | détecter un retard |
| âge de la tâche la plus ancienne | alerter avant la panne |
| durée p50, p95, p99 par type | régler le bail |
| taux d'échec par type | corriger ou alerter |
| nombre de tâches expirées par bail | workers trop lents |
| nombre de réessais | dimensionner |
| tâches en file morte | action humaine nécessaire |
| dérive entre l'heure prévue et l'heure réelle | problème d'horloge ou de charge |

---

## 4. API

### 4.1 Créer une tâche

```http
POST /v1/jobs
Authorization: Bearer <jeton de service>
Idempotency-Key: rappel-123-2026-12-06
Content-Type: application/json

{
  "type": "rappel.echeance",
  "donnees": {
    "emprunt_id": "456"
  },
  "run_at": "2026-12-06T08:00:00Z",
  "priorite": 5,
  "essais_max": 3
}
```

Réponse :

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "job_id": "j_01J...",
  "statut": "en_attente",
  "run_at": "2026-12-06T08:00:00Z"
}
```

On peut aussi donner `delay_seconds` au lieu de `run_at`. Dans ce cas, le
serveur calcule la date avec l'heure de la base.

### 4.2 Routes

| Méthode | Route | Rôle | Codes |
|---|---|---|---|
| `POST` | `/v1/jobs` | créer une tâche | `201`, `409`, `422` |
| `GET` | `/v1/jobs/{id}` | lire l'état | `200`, `404` |
| `DELETE` | `/v1/jobs/{id}` | annuler avant exécution | `202`, `409` |
| `POST` | `/v1/jobs/{id}/relance` | relancer une tâche échouée | `202`, `409` |
| `GET` | `/v1/jobs?statut=echec` | lister les échecs | `200` |
| `POST` | `/v1/schedules` | créer une planification | `201`, `409`, `422` |
| `GET` | `/v1/schedules/{id}` | lire une planification | `200`, `404` |
| `PATCH` | `/v1/schedules/{id}` | modifier ou désactiver | `200`, `404` |
| `DELETE` | `/v1/schedules/{id}` | supprimer | `204`, `404` |
| `GET` | `/v1/dlq` | lister la file morte | `200` |
| `POST` | `/v1/dlq/{id}/remettre` | remettre en file | `202`, `409` |

### 4.3 Tâche récurrente

```http
POST /v1/schedules
Content-Type: application/json

{
  "nom": "rapport-quotidien",
  "regle": "FREQ=DAILY;BYHOUR=6;BYMINUTE=0",
  "fuseau": "UTC",
  "type": "rapport.quotidien",
  "donnees": {}
}
```

La règle suit le format RRULE de la RFC 5545. Un cron classique peut suffire
pour des cas simples, mais RRULE exprime mieux « le dernier jour ouvré du
mois » ou « toutes les deux semaines ».

### 4.4 État d'une tâche

```json
{
  "job_id": "j_01J...",
  "type": "rappel.echeance",
  "statut": "echec_temporaire",
  "tentatives": 1,
  "essais_max": 3,
  "prochaine_tentative": "2026-12-06T08:01:00Z",
  "derniere_erreur": "timeout_fournisseur"
}
```

### 4.5 Annulation

Une annulation n'est possible que si la tâche n'a pas commencé. Si elle est en
cours, on répond `409` et on laisse le traitement se terminer, ou on demande au
handler de s'arrêter par un drapeau coopératif. On ne tue pas un worker au
hasard au milieu d'une écriture.

---

## 5. Modèle de données

### 5.1 Tâches

```sql
CREATE TABLE jobs (
  id              uuid PRIMARY KEY,
  type            text NOT NULL,
  donnees         jsonb NOT NULL DEFAULT '{}',
  statut          text NOT NULL DEFAULT 'en_attente'
                  CHECK (statut IN ('en_attente', 'en_cours', 'reussi',
                                    'echec_temporaire', 'echec_definitif',
                                    'annule')),
  run_at          timestamptz NOT NULL,
  priorite        smallint NOT NULL DEFAULT 0,
  tentatives      integer NOT NULL DEFAULT 0,
  essais_max      integer NOT NULL DEFAULT 3,
  cle_idempotence text,
  bail_jusqu_a    timestamptz,
  verrou_par      text,
  derniere_erreur text,
  cree_le         timestamptz NOT NULL DEFAULT now(),
  modifie_le      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cle_idempotence)
);

CREATE INDEX jobs_a_executer_idx
  ON jobs (run_at, priorite DESC)
  WHERE statut IN ('en_attente', 'echec_temporaire');
CREATE INDEX jobs_statut_idx ON jobs (statut);
CREATE INDEX jobs_bail_idx ON jobs (bail_jusqu_a)
  WHERE statut = 'en_cours';
```

L'index partiel sur les tâches à exécuter est important : la table peut
contenir des millions de tâches terminées, mais le worker ne lit que les
lignes utiles.

### 5.2 Réservation atomique

```sql
WITH candidates AS (
  SELECT id
  FROM jobs
  WHERE statut IN ('en_attente', 'echec_temporaire')
    AND run_at <= now()
  ORDER BY priorite DESC, run_at
  FOR UPDATE SKIP LOCKED
  LIMIT 500
)
UPDATE jobs
SET statut = 'en_cours',
    tentatives = tentatives + 1,
    verrou_par = $1,
    bail_jusqu_a = now() + interval '30 seconds',
    modifie_le = now()
FROM candidates
WHERE jobs.id = candidates.id
RETURNING jobs.*;
```

`SKIP LOCKED` permet à plusieurs workers de réserver des lignes différentes
sans se bloquer. C'est le cœur d'une file en base relationnelle.

### 5.3 Exécutions

```sql
CREATE TABLE job_runs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id      uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  tentative   integer NOT NULL,
  debut       timestamptz NOT NULL DEFAULT now(),
  fin         timestamptz,
  statut      text NOT NULL CHECK (statut IN ('en_cours', 'reussi', 'echec')),
  erreur      text,
  worker      text
);

CREATE INDEX job_runs_job_idx ON job_runs (job_id, tentative);
```

Cette table sert à l'audit et au diagnostic. Elle ne doit pas contenir de
secret ni de donnée personnelle inutile.

### 5.4 Planifications

```sql
CREATE TABLE schedules (
  id           uuid PRIMARY KEY,
  nom          text NOT NULL,
  regle        text NOT NULL,
  fuseau       text NOT NULL DEFAULT 'UTC',
  type         text NOT NULL,
  donnees      jsonb NOT NULL DEFAULT '{}',
  actif        boolean NOT NULL DEFAULT true,
  prochain_run timestamptz NOT NULL,
  dernier_run  timestamptz,
  rattrapage   text NOT NULL DEFAULT 'une_fois'
               CHECK (rattrapage IN ('ignorer', 'une_fois', 'toutes')),
  cree_le      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX schedules_prochain_run_idx
  ON schedules (prochain_run)
  WHERE actif = true;
```

### 5.5 Boîte de sortie (outbox)

```sql
CREATE TABLE outbox_jobs (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job_id     uuid NOT NULL,
  cree_le    timestamptz NOT NULL DEFAULT now(),
  traite_le  timestamptz
);
```

Si une tâche est créée dans la même transaction qu'une écriture métier, la
ligne d'outbox garantit que la tâche sera publiée même si le processus tombe
juste après le commit.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    P["Service métier"] -->|"POST /v1/jobs"| API["API jobs"]
    API -->|"transaction"| PG[("PostgreSQL<br/>jobs + outbox")]
    SCH["Scheduler<br/>planifications"] -->|"crée des jobs"| PG
    PG -->|"relais outbox"| Q["File d'exécution"]
    Q --> W1["Worker 1"]
    Q --> W2["Worker 2"]
    Q --> W3["Worker 3"]
    W1 -->|"résultat"| PG
    W2 -->|"résultat"| PG
    W3 -->|"résultat"| PG
    PG -->|"échec définitif"| DLQ["File des messages morts"]
    DLQ -->|"remise manuelle"| Q
    MON["Tableaux de bord<br/>et alertes"] -.-> PG
    MON -.-> Q
```

### 6.1 Deux architectures possibles

**Petit volume : PostgreSQL suffit.** La table `jobs` est la file. Les workers
réservent avec `FOR UPDATE SKIP LOCKED`. On garde un seul système à exploiter,
une seule sauvegarde, une seule transaction. C'est le choix proposé au départ.

**Fort volume : un courtier spécialisé.** Redis, SQS ou un autre courtier
absorbent le débit et gèrent les délais. PostgreSQL garde l'état métier et
l'outbox. On ajoute une brique quand la mesure montre que la base ne suffit
plus, pas avant.

### 6.2 Chemin d'une tâche ponctuelle

1. Le service écrit la tâche et une ligne d'outbox dans sa transaction.
2. Le relais lit l'outbox et pousse la tâche dans la file.
3. Un worker réserve la tâche, avec un bail de 30 secondes.
4. Il exécute le handler, puis écrit le résultat et retire le bail.
5. Si le worker meurt, le bail expire et un autre worker reprend la tâche.
6. En cas d'échec temporaire, la tâche revient avec une date future.
7. Après le dernier essai, elle passe en échec définitif et va en file morte.

### 6.3 Chemin d'une tâche récurrente

1. Le scheduler lit les planifications dont `prochain_run` est passé.
2. Il crée une tâche avec une clé d'idempotence stable, par exemple
   `rapport-quotidien:2026-12-06`.
3. Il calcule le prochain `prochain_run` et l'écrit dans la même transaction.
4. Si deux schedulers tournent, la clé d'idempotence et un verrou empêchent le
   doublon.
5. Après un arrêt, la politique de rattrapage décide : ignorer, exécuter une
   fois, ou exécuter toutes les occurrences manquées.

### 6.4 Horloge et fuseaux

On utilise l'heure de la base pour décider qu'une tâche est due. Les workers
peuvent avoir une horloge légèrement différente ; une tâche ne doit pas être
exécutée en avance parce qu'un worker avance de deux secondes. Les règles
récurrentes stockent un fuseau explicitement. Le passage à l'heure d'été peut
créer une heure qui n'existe pas ou qui existe deux fois : il faut un cas de
test dédié.

---

## 7. Choix et compromis

### 7.1 Base de données ou courtier

| Sujet | PostgreSQL + `SKIP LOCKED` | Courtier (Redis, SQS) |
|---|---|---|
| Mise en place | simple, déjà là | nouvelle brique |
| Transaction avec le métier | oui | non, d'où l'outbox |
| Débit | bon jusqu'à un certain point | très élevé |
| Délais longs | index sur `run_at` | fonctionnalité native |
| Observation | SQL | outils du courtier |
| Exploitation | une sauvegarde | une sauvegarde de plus |
| Risque | table qui grossit | double écriture |

Choix proposé : **commencer par PostgreSQL**, puis ajouter un courtier quand la
mesure montre que la base est le goulot. C'est la méthode « plus petite brique
d'abord ».

### 7.2 Scrutation ou notification

| Sujet | Scrutation (poll) | Notification (push) |
|---|---|---|
| Latence | dépend de l'intervalle | faible |
| Charge | requêtes régulières même sans travail | à la demande |
| Complexité | faible | connexion à maintenir |
| Panne | le worker réessaie | reconnexion à gérer |

Choix proposé : scrutation au départ, avec un intervalle court et un index
adapté. Un courtier apporte la notification quand le volume le justifie.

### 7.3 Au moins une fois ou exactement une fois

Comme pour les notifications, on choisit **au moins une fois** et on rend le
handler idempotent. Un worker peut mourir après avoir fait l'effet de bord mais
avant d'écrire « réussi ». La tâche sera reprise. Le handler doit donc :

- vérifier si l'effet a déjà eu lieu ;
- utiliser une clé d'idempotence pour l'appel externe ;
- écrire le résultat dans une transaction ;
- tolérer un doublon sans produire de double effet.

### 7.4 Priorité

Une priorité élevée peut affamer les tâches basses. On borne l'âge maximal
d'une tâche basse ou on réserve une part de la capacité. Une priorité n'est pas
une garantie de temps réel.

### 7.5 Rattrapage après un arrêt

| Politique | Effet | Usage |
|---|---|---|
| Ignorer | on reprend à la prochaine occurrence | rapport périodique |
| Une fois | on exécute une seule fois, même si plusieurs sont manquées | synchronisation |
| Toutes | on exécute chaque occurrence manquée | calcul journalier |

Le choix dépend du métier. Une facture manquée ne se rattrape pas comme un
classement recalculé.

### 7.6 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| File initiale | PostgreSQL + `SKIP LOCKED` | courtier dès le départ | plus petite brique |
| Réservation | atomique, par lot | lire puis mettre à jour | évite la course |
| Garantie | au moins une fois + idempotence | exactement une fois annoncée | honnêteté |
| Bail | 30 s, prolongé si besoin | pas de bail | reprend après panne |
| Réessai | délai croissant + jitter | boucle immédiate | éviter la tempête |
| Échec définitif | file morte + alerte | réessai infini | ne pas bloquer |
| Planification | RRULE + fuseau | cron sans fuseau | heure locale correcte |
| Doublon récurrent | clé stable | verrou seul | verrou tombe avec le processus |
| Heure | heure de la base | heure du worker | éviter la dérive |
| Rattrapage | politique par type | une règle unique | le métier décide |

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| API | Faux service qui crée une tâche | authentification, droits par type |
| Tâche | Injection dans les données | schéma par type, validation, pas de code |
| Worker | Exécution de code arbitraire | handlers fermés, pas d'évaluation dynamique |
| Réseau | SSRF par une URL fournie | liste blanche, pas d'URL utilisateur |
| Client | Déni de service par planifications | quota, limite par client, priorité |
| Données | Fuite de secret dans `donnees` | interdire les secrets, coffre séparé |
| Exécution | Élévation de privilèges | worker avec droits minimaux |
| File | Rejeu d'une tâche | clé d'idempotence, audit |
| Planification | Modification non autorisée | rôle administrateur, journal |
| Journal | Fuite de données | pas de contenu sensible, durée bornée |

### 8.2 Points sensibles

- **Code arbitraire** : une tâche contient un `type` et des données, pas un
  script. Le worker associe le `type` à un handler connu. Sinon, la file devient
  un moyen d'exécuter du code sur le serveur.
- **SSRF** : si une tâche récupère une URL, l'URL ne doit pas permettre
  d'atteindre le réseau interne. On utilise une liste blanche de domaines et on
  bloque les adresses privées.
- **Droits** : un worker qui supprime des données n'a pas besoin des droits
  d'administrateur. On sépare les rôles par type de tâche.
- **Secrets** : on ne met pas de mot de passe, de clé ou de jeton dans
  `donnees`. Le handler lit le secret dans le coffre au moment de l'exécution.
- **Quota** : un client ne doit pas pouvoir créer un million de tâches. On
  limite par client, par type et par période.
- **Annulation** : une tâche annulée ne doit pas s'exécuter. La vérification se
  fait au moment de la réservation et, si possible, juste avant l'effet de bord.
- **Audit** : on garde qui a créé, modifié, annulé ou relancé une tâche. Les
  données sensibles sont masquées.
- **Vie privée** : les tâches contiennent souvent des identifiants et des
  adresses. On écrit la durée de conservation et on purge les données
  personnelles après la période utile.
- **Supply chain** : les handlers et les dépendances des workers sont mis à jour
  et vérifiés. Un worker compromis peut faire beaucoup de dégâts.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| Deux workers réservent en même temps | aucune tâche réservée deux fois |
| Worker tué pendant la tâche | reprise après le bail |
| Tâche annulée juste avant exécution | pas exécutée |
| Même clé d'idempotence deux fois | une seule tâche |
| Planification en double | une seule occurrence |
| Tâche avec un type inconnu | refus, file morte, alerte |
| URL interne dans les données | refusée |
| `run_at` dans le passé | exécutée rapidement |
| Tâche qui échoue 3 fois | échec définitif, file morte |
| File saturée | alerte, pas de perte silencieuse |
| Changement d'heure | cas de test dédié |
| Worker avec une horloge en avance | pas d'exécution anticipée |

---

## 9. Lien avec notre code

Aucun code public d'Atlas n'implémente encore de file durable. On décrit donc
un dispositif de tâche planifiée et d'envoi par lots, à titre d'exemple, pour
comparer ce qui existe et ce qui manque.

| Sujet | Ce qu'on observe |
|---|---|
| Planification | un cron quotidien à 6 h |
| Route planifiée | un `GET` appelé par le planificateur |
| Secret de la tâche | un secret dédié dans la configuration |
| Rattrapage | une fonction de réconciliation des ventes récentes |
| Envoi par lots | une fonction d'envoi dédiée |
| Taille du lot | un lot de 5 messages |

Ce que ce dispositif fait bien :

- la tâche est déclenchée par un planificateur externe, pas par un
  `setInterval` dans l'application ;
- la route est protégée par un secret ;
- le travail est borné par un lot ;
- le résultat est enregistré.

Ce qui manque pour une vraie file de tâches planifiées :

- une file durable pour les tâches ponctuelles avec date ;
- une réservation atomique et un bail ;
- des réessais avec délai croissant ;
- une file des messages morts ;
- une clé d'idempotence pour les occurrences ;
- une politique de rattrapage après un arrêt ;
- un tableau de bord de la profondeur et de l'âge.

L'exercice ne remplace pas la tâche planifiée existante. Il montre comment
passer d'un cron externe simple à une file qui accepte des dates, reprend après
panne et se surveille.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : exécuter des tâches plus tard, au moins une fois, avec reprise,
   réessai et file morte.
2. **Échelle** : 20 000 000 de tâches par jour, 231,5/s en moyenne, 2 500/s au
   pic.
3. **Capacité** : 50 tâches simultanées et 500 ms par tâche donnent 100/s par
   worker, donc 25 workers, et 30 avec une marge.
4. **Réservation** : `FOR UPDATE SKIP LOCKED`, par lots de 500, toutes les
   100 ms, soit une capacité théorique de 5 000/s.
5. **Stockage** : 20 Go de tâches par jour, 600 Go sur 30 jours, environ 780 Go
   avec les index. Les exécutions ajoutent 6 Go par jour.
6. **Garantie** : au moins une fois, handler idempotent, clé d'idempotence.
7. **Reprise** : bail de 30 s, prolongé par le worker ; bail expiré, tâche
   reprise par un autre.
8. **Réessai** : délai croissant avec jitter, nombre d'essais borné, file morte
   pour les échecs définitifs.
9. **Récurrent** : RRULE avec fuseau, clé stable par occurrence, politique de
   rattrapage par type.
10. **Sécurité et mesure** : handlers fermés, pas de secret dans les données,
    quotas, audit, profondeur de file, âge, latence, taux d'échec.

### 10.2 Ce qui distingue une bonne réponse

- Elle écrit la réservation atomique, pas seulement « un worker prend la
  tâche ».
- Elle distingue le bail de la durée de la tâche.
- Elle explique pourquoi « exactement une fois » n'est pas une promesse
  honnête.
- Elle traite le cas du worker tué au mauvais moment.
- Elle sépare le scheduler des workers.
- Elle choisit une politique de rattrapage concrète.
- Elle nomme le coût d'une file en base et le moment où ajouter un courtier.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| `sleep` dans l'API | stocker la date et rendre la main |
| `SELECT` puis `UPDATE` sans verrou | `FOR UPDATE SKIP LOCKED` |
| Pas de bail | une tâche reste `en_cours` pour toujours |
| Réessai infini | limite d'essais et file morte |
| Réessai sans délai | délai croissant et jitter |
| Tâche non idempotente | clé et vérification de l'effet |
| Une seule file sans priorité | séparer ou borner les tâches basses |
| Scheduler exécuté sur chaque instance sans verrou | clé d'idempotence et verrou |
| Cron sans fuseau | stocker le fuseau |
| Rattrapage non décidé | politique par type |
| Secret dans `donnees` | lire le secret au moment de l'exécution |
| Type de tâche fourni par le client exécuté tel quel | handlers fermés |
| Table qui grossit sans purge | archivage et index partiel |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — Comment construis-tu une file fiable avec PostgreSQL ?

**Réponse.** J'utilise une table `jobs` avec un index partiel sur les tâches
dues. Un worker réserve un lot avec `SELECT ... FOR UPDATE SKIP LOCKED`, puis
met à jour les lignes en `en_cours` avec un bail et un identifiant de worker,
dans la même transaction. `SKIP LOCKED` permet à plusieurs workers de prendre
des lignes différentes sans se bloquer. Si le worker meurt, le bail expire et
un autre worker reprend la tâche. Je garde aussi une table d'exécutions pour le
diagnostic. Je choisis cette solution au début parce qu'elle utilise la même
base que le métier, donc la tâche peut être créée dans la même transaction.
Quand la mesure montre que la base est le goulot, j'ajoute un courtier et une
outbox.

### Question 2 — Comment gères-tu les tâches récurrentes et les doublons ?

**Réponse.** Le scheduler lit les planifications dues et crée une tâche avec
une clé d'idempotence stable, par exemple le nom de la planification et la date
de l'occurrence. La contrainte d'unicité empêche deux schedulers de créer la
même occurrence. Je calcule et j'écris le prochain `run_at` dans la même
transaction que la création. Si plusieurs instances tournent, j'ajoute un
verrou en base, mais je ne compte pas sur lui seul : le verrou tombe si le
processus meurt, alors que la clé d'idempotence reste. Pour le rattrapage, je
choisis par type : ignorer, exécuter une fois, ou exécuter toutes les
occurrences manquées.

### Question 3 — Que se passe-t-il si une tâche tourne deux fois ?

**Réponse.** Je pars du principe que cela peut arriver, car je promets « au
moins une fois ». Le handler doit être idempotent : il vérifie si l'effet a
déjà eu lieu, il utilise une clé d'idempotence pour les appels externes, et il
écrit le résultat et la fin de la tâche dans une transaction. Si la tâche
envoie un e-mail, la clé de déduplication évite le doublon. Si elle débite un
compte, la clé ou une contrainte d'unicité empêche le double débit. Si elle
n'est pas idempotente et ne peut pas le devenir, je la découpe ou je change le
métier. Je préfère une tâche qui peut être rejouée sans danger à une promesse
d'exactement une fois que le système ne peut pas tenir.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| PostgreSQL — SELECT | <https://www.postgresql.org/docs/current/sql-select.html> | `FOR UPDATE SKIP LOCKED` |
| PostgreSQL — Explicit Locking | <https://www.postgresql.org/docs/current/explicit-locking.html> | verrous de lignes |
| PostgreSQL — Date/Time Functions | <https://www.postgresql.org/docs/current/functions-datetime.html> | temps, intervalles, fuseaux |
| Redis — Sorted Sets | <https://redis.io/docs/latest/develop/data-types/sorted-sets/> | file de retard |
| Redis — Streams | <https://redis.io/docs/latest/develop/data-types/streams/> | file avec accusé |
| Redis — ZADD | <https://redis.io/docs/latest/commands/zadd/> | ajout d'une tâche datée |
| BullMQ | <https://docs.bullmq.io/> | file et workers |
| BullMQ — Retrying failing jobs | <https://docs.bullmq.io/guide/retrying-failing-jobs> | réessais et délais |
| BullMQ — Repeatable jobs | <https://docs.bullmq.io/guide/jobs/repeatable> | tâches récurrentes |
| Celery | <https://docs.celeryq.dev/en/stable/> | autre modèle de file |
| Kubernetes — CronJob | <https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/> | planification dans un cluster |
| Amazon EventBridge Scheduler | <https://docs.aws.amazon.com/scheduler/latest/UserGuide/what-is-scheduler.html> | planification gérée |
| Cloudflare — Cron Triggers | <https://developers.cloudflare.com/workers/configuration/cron-triggers/> | planification sans serveur |
| Amazon SQS — Visibility timeout | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html> | bail et reprise |
| Amazon SQS — Dead-letter queues | <https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html> | file des messages morts |
| Microservices.io — Transactional outbox | <https://microservices.io/patterns/data/transactional-outbox.html> | créer la tâche sans perdre |
| RFC 5545 — iCalendar | <https://www.rfc-editor.org/rfc/rfc5545.html> | règles de récurrence |
| RFC 3339 — Date and Time | <https://www.rfc-editor.org/rfc/rfc3339.html> | format des horodatages |
| Google SRE — Handling overload | <https://sre.google/sre-book/handling-overload/> | surcharge et rejet |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [05 — Service de notifications](05-service-notifications.md) · **Étape suivante :** [07 — Paiement](07-paiement.md)
<!-- parcours-nav-footer:end -->
