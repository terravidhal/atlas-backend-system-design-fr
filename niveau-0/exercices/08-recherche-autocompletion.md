# 08 — Recherche et autocomplétion

<!-- parcours-nav:start -->
> **Tu es ici : étape 23 sur 47 du parcours.** Bloc : Exercices, exercice 08.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Niveau** : difficile.
> **Temps** : 45 minutes seul, puis lecture du corrigé.
> **Méthode** : 01 à 10 du dossier [`../conception/`](../conception).
> **Statut** : exercice et corrigé écrits.

---

## 1. Énoncé

Un catalogue en ligne vend des objets de seconde main. Il veut une barre de
recherche qui :

- propose des suggestions **pendant** que la personne tape ;
- retrouve un objet même avec une faute de frappe ou un accent oublié ;
- classe les résultats par pertinence, puis par popularité ;
- filtre par catégorie, prix et disponibilité ;
- affiche le nombre de résultats par filtre ;
- reste rapide au pic et supporte les robots qui scannent le catalogue ;
- garde l'index à jour quand un objet est ajouté, modifié ou retiré.

La recherche est publique. La création et la modification des objets demandent
un compte vendeur. Le catalogue doit grandir sans être réécrit.

**Hors périmètre** : publicité, recommandation personnalisée, recherche d'images,
traduction automatique, correction grammaticale de la requête.

---

## 2. Questions à se poser (01 et 02)

### 01 — Étude préalable

| Question | Pourquoi elle compte |
|---|---|
| Qui cherche, qui publie ? | La lecture est publique, l'écriture est contrôlée |
| Que cherche-t-on : un titre, une description, une catégorie ? | Chaque champ a un poids différent |
| Quelles fautes sont fréquentes ? | Accents, pluriels, fautes de frappe, synonymes |
| Quelle fraîcheur exige l'index ? | Un objet vendu doit disparaître vite |
| Quels filtres sont indispensables ? | Le nombre de filtres change le coût |
| Que se passe-t-il si l'index est en retard ? | Résultat absent, prix faux, objet vendu affiché |
| Comment mesure-t-on la qualité ? | Cliquer sur le premier résultat, abandon, reformulation |
| Quel est le risque d'abus ? | Robots, requêtes coûteuses, extraction du catalogue |
| Quelles données personnelles ? | Requêtes tapées, adresse IP, historique |

### 02 — Cahier des charges minimal

| Question | Réponse attendue |
|---|---|
| Fonction obligatoire | rechercher par texte et proposer des suggestions |
| Fonction obligatoire | tolérer une petite faute ou un accent |
| Fonction obligatoire | filtrer et compter par facette |
| Fonction obligatoire | indexer un changement en moins d'une minute |
| Fonction optionnelle | synonymes métier, tri par prix |
| Critère d'acceptation | une recherche répond en moins de 200 ms au p95 |
| Critère d'acceptation | une suggestion répond en moins de 100 ms au p95 |
| Critère d'acceptation | un objet retiré n'apparaît plus après la limite d'indexation |
| Contrainte | une requête ne peut pas faire tomber le service |
| Refus | indexer en écrivant deux fois sans mécanisme de reprise |

**Règle** : une exigence sans critère observable n'est pas une exigence.

---

## 3. Estimation d'échelle

Les valeurs sont des **hypothèses de travail**. Elles servent à poser les calculs,
pas à décrire un système réel. La dernière colonne dit comment les remplacer par
une mesure.

### 3.1 Hypothèses

| ID | Hypothèse | Valeur choisie | Comment la vérifier |
|---|---|---:|---|
| H-01 | Objets dans le catalogue | 10 000 000 | compter la table |
| H-02 | Recherches complètes par jour | 50 000 000 | compter les journaux |
| H-03 | Suggestions par recherche | 4 | mesurer le front |
| H-04 | Facteur de pic | 4 fois la moyenne | mesurer l'heure chargée |
| H-05 | Taille de texte indexée par objet | 1 000 octets | mesurer un échantillon |
| H-06 | Surcoût de l'index inversé | × 3 | mesurer la taille sur disque |
| H-07 | Copies de l'index | 2 | choix d'exploitation |
| H-08 | Requêtes distinctes populaires | 5 000 000 | compter les requêtes |
| H-09 | Taille d'une suggestion | 100 octets | mesurer Redis |
| H-10 | Part servie par le cache | 60 % | mesurer le taux de succès |
| H-11 | Objets modifiés par jour | 1 000 000 | compter les écritures |
| H-12 | Résultats par page | 20 | décision produit |

### 3.2 Recherches complètes

```text
recherches par jour      = 50 000 000
secondes dans une journée = 86 400
recherches moyennes/s    = 50 000 000 / 86 400
                         ≈ 578,7
arrondi                  ≈ 579 recherches/s
pic                      = 579 × 4
                         = 2 316 recherches/s
```

### 3.3 Suggestions

Chaque recherche complète est précédée de quatre appels de suggestion.

```text
suggestions par jour = 50 000 000 × 4
                     = 200 000 000
suggestions moyennes/s = 200 000 000 / 86 400
                       ≈ 2 315/s
pic                    = 2 315 × 4
                       = 9 260/s
```

### 3.4 Débit total au pic

```text
total au pic = recherches + suggestions
             = 2 316 + 9 260
             = 11 576 requêtes/s
```

Avec un cache qui sert 60 % des requêtes, le moteur de recherche voit environ :

```text
requêtes jusqu'au moteur = 11 576 × (1 - 60 %)
                         = 11 576 × 0,40
                         ≈ 4 630 requêtes/s
```

Ce chiffre est une hypothèse : le cache des suggestions est souvent meilleur que
celui des recherches complètes. Il faut le mesurer séparément.

### 3.5 Taille de l'index

```text
texte brut = 10 000 000 × 1 000 octets
           = 10 000 000 000 octets
           = 10 Go
index inversé = 10 Go × 3
              = 30 Go
avec 2 copies = 30 Go × 2
              = 60 Go
```

### 3.6 Dictionnaire de suggestions

```text
suggestions = 5 000 000 × 100 octets
            = 500 000 000 octets
            = 500 Mo
avec 2 copies = 1 Go
```

### 3.7 Écritures et indexation

```text
objets modifiés/s = 1 000 000 / 86 400
                  ≈ 11,6/s
pic               = 11,6 × 4
                  ≈ 46/s
```

Une modification d'objet ne doit pas bloquer la recherche. On accepte un petit
retard d'indexation, à condition de le mesurer et de l'annoncer.

### 3.8 Découpage de l'index

```text
taille d'un index primaire = 30 Go / 3 partitions
                           = 10 Go par partition
avec 2 copies              = 60 Go au total
```

Trois partitions suffisent pour ce volume. Ce n'est pas la seule découpe
possible : on peut partitionner par catégorie ou par date, mais cela crée des
partitions inégales.

### 3.9 Ce qu'il faut mesurer ensuite

| Mesure | Pourquoi |
|---|---|
| latence p95 et p99 de la recherche | vérifier le critère d'acceptation |
| latence des suggestions | la frappe doit rester fluide |
| taux de succès du cache | savoir s'il sert vraiment |
| retard d'indexation | objet vendu encore visible ou non |
| requêtes sans résultat | détecter un problème de synonymes |
| taux de clic sur le premier résultat | mesurer la qualité |
| coût CPU par requête | dimensionner les partitions |
| requêtes les plus lentes | protéger le service |

---

## 4. API

### 4.1 Routes

| Méthode | Route | Rôle | Accès |
|---|---|---|---|
| `GET` | `/v1/search` | rechercher | publique |
| `GET` | `/v1/suggest` | suggérer pendant la frappe | publique |
| `POST` | `/v1/search/feedback` | signaler un clic | publique, limité |
| `GET` | `/v1/search/status` | retard d'indexation | administrateur |

### 4.2 Recherche

```http
GET /v1/search?q=chaise%20bois&categorie=meubles&prix_max=5000&page=1&limit=20
```

```json
{
  "requete": "chaise bois",
  "total": 1240,
  "items": [
    {
      "id": "a_123",
      "titre": "Chaise en bois massif",
      "prix_cents": 4500,
      "categorie": "meubles",
      "disponible": true,
      "score": 12.4,
      "extrait": "Chaise en <em>bois</em> massif, très bon état"
    }
  ],
  "facettes": {
    "categorie": [
      { "valeur": "meubles", "nombre": 980 },
      { "valeur": "jardin", "nombre": 260 }
    ],
    "disponible": [
      { "valeur": true, "nombre": 1100 },
      { "valeur": false, "nombre": 140 }
    ]
  },
  "page": 1,
  "pages": 62,
  "next_cursor": null
}
```

Points importants :

- `extrait` contient un balisage de surbrillance. Il doit être échappé côté
  serveur pour éviter une injection HTML.
- `page` et `limit` sont bornés : page maximale 100, `limit` maximal 50. Une
  pagination profonde coûte cher.
- Les facettes sont calculées sur l'ensemble des résultats, pas seulement sur la
  page affichée.

### 4.3 Suggestions

```http
GET /v1/suggest?q=cha&limit=8
```

```json
{
  "items": [
    { "texte": "chaise", "type": "categorie" },
    { "texte": "chaise de bureau", "type": "requete" },
    { "texte": "chaise en bois", "type": "requete" },
    { "texte": "chauffage", "type": "categorie" }
  ]
}
```

Une suggestion ne doit pas déclencher une recherche complète. Le front attend
une petite réponse, avec un délai court.

### 4.4 Erreurs

Format RFC 9457 :

| Cas | Code | `type` |
|---|---:|---|
| Requête vide | 400 | `.../requete-vide` |
| Requête trop longue | 400 | `.../requete-trop-longue` |
| Trop de requêtes | 429 | `.../trop-de-requetes` |
| Moteur indisponible | 503 | `.../recherche-indisponible` |

---

## 5. Modèle de données

### 5.1 Source de vérité

La source de vérité reste PostgreSQL. L'index de recherche est une **copie
dérivée** : on peut le reconstruire à partir de la base.

```sql
CREATE TABLE objets (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  titre        text NOT NULL,
  description  text NOT NULL,
  mots_cles    text[] NOT NULL DEFAULT '{}',
  categorie_id bigint NOT NULL REFERENCES categories(id),
  prix_cents   integer NOT NULL CHECK (prix_cents >= 0),
  disponible   boolean NOT NULL DEFAULT true,
  vendeur_id   bigint NOT NULL REFERENCES utilisateurs(id),
  cree_le      timestamptz NOT NULL DEFAULT now(),
  maj_le       timestamptz NOT NULL DEFAULT now(),
  supprime_le  timestamptz NULL
);

CREATE INDEX objets_maj_le_idx ON objets (maj_le);
CREATE INDEX objets_categorie_dispo_idx
  ON objets (categorie_id, disponible)
  WHERE supprime_le IS NULL;
```

### 5.2 Boîte de sortie pour l'indexation

Écrire dans PostgreSQL puis dans le moteur de recherche, sans protection, c'est
le problème de la **double écriture** : si le second écrit échoue, les deux
systèmes divergent. On écrit donc l'ordre d'indexation dans la même transaction
que la modification.

```sql
CREATE TABLE outbox_indexation (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  objet_id   bigint NOT NULL,
  operation  text NOT NULL CHECK (operation IN ('upsert', 'delete')),
  cree_le    timestamptz NOT NULL DEFAULT now(),
  traite_le  timestamptz NULL
);

CREATE INDEX outbox_indexation_a_traiter_idx
  ON outbox_indexation (cree_le)
  WHERE traite_le IS NULL;
```

Un relais lit les lignes non traitées et les envoie au moteur. Chaque envoi est
idempotent : réindexer deux fois le même objet donne le même résultat.

### 5.3 Index de recherche

L'index contient seulement les champs utiles et un numéro de version pour
ignorer un message plus ancien qu'un autre.

```text
index objets
  id            clé
  titre         texte, poids fort
  description   texte, poids moyen
  mots_cles     texte, poids fort
  categorie     mot-clé
  prix_cents    entier
  disponible    booléen
  maj_le        date
  version       entier
```

Le champ `version` augmente à chaque modification. Un message d'indexation
ancien ne doit pas écraser un message récent.

### 5.4 Suggestions

Deux approches possibles :

- **dans le moteur** : un champ de complétion ou un analyseur à préfixes ;
- **dans Redis** : un ensemble trié par popularité, par préfixe.

Pour démarrer, on peut remplir un ensemble trié Redis avec les requêtes
populaires :

```text
clé   : suggest:{prefixe}
type  : sorted set
score : nombre de recherches sur 30 jours
membre: texte suggéré
```

On garde seulement les préfixes utiles (1 à 20 caractères) et les 20 meilleures
suggestions par préfixe. Construire **tous** les préfixes de toutes les requêtes
coûte trop cher : on ne garde que les préfixes des requêtes populaires.

### 5.5 Journal de qualité

On garde un journal agrégé, pas chaque frappe :

```sql
CREATE TABLE recherche_journal (
  jour        date NOT NULL,
  requete_hash text NOT NULL,
  nb          bigint NOT NULL DEFAULT 0,
  nb_clics    bigint NOT NULL DEFAULT 0,
  nb_zero     bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, requete_hash)
);
```

On stocke une empreinte de la requête, pas le texte brut, sauf si une finalité
claire le justifie. Une requête peut contenir des données personnelles.

---

## 6. Schéma d'architecture

```mermaid
flowchart LR
    C["Navigateur"] -->|"GET /suggest"| API["API de recherche"]
    C -->|"GET /search"| API
    API -->|"lire les suggestions"| SC[("Redis<br/>suggestions")]
    API -->|"lire le cache"| RC[("Redis<br/>résultats")]
    RC -->|"miss"| SE["Moteur de recherche"]
    SE -->|"interroger"| S1["Partition 1"]
    SE -->|"interroger"| S2["Partition 2"]
    SE -->|"interroger"| S3["Partition 3"]
    V["Compte vendeur"] -->|"modifier un objet"| API2["API catalogue"]
    API2 -->|"transaction"| PG[("PostgreSQL<br/>source de vérité")]
    PG -->|"relais outbox"| IDX["Indexeur"]
    IDX -->|"upsert idempotent"| SE
    IDX -.->|"mettre à jour"| SC
    API -->|"événement de clic"| Q["File analytique"]
    Q --> AGG["Agrégateur"]
    AGG -->|"suggestions populaires"| SC
```

### 6.1 Chemin d'une recherche

1. Le navigateur appelle `/v1/suggest` après un court délai de frappe.
2. L'API lit le cache de suggestions et répond en moins de 100 ms.
3. Quand la personne valide, le navigateur appelle `/v1/search`.
4. L'API vérifie le cache de résultats. En cas de succès, elle répond.
5. Sinon, elle interroge le moteur, qui répartit la requête sur les partitions.
6. Elle met le résultat en cache avec une durée courte, puis répond.
7. Le clic éventuel est envoyé à la file analytique, sans bloquer la réponse.

### 6.2 Chemin d'indexation

1. Le vendeur modifie un objet dans PostgreSQL.
2. La même transaction écrit une ligne `outbox_indexation`.
3. Un relais lit la ligne et envoie un `upsert` au moteur.
4. Le moteur applique le document si sa `version` est plus récente.
5. Le relais marque la ligne comme traitée.
6. Si le moteur est indisponible, la ligne reste à traiter et sera reprise.

### 6.3 Retard d'indexation

On mesure `now() - max(maj_le)` des objets non encore traités. On expose un
indicateur et on alerte au-delà d'un seuil, par exemple une minute. Un objet
vendu peut rester visible quelques secondes : c'est un compromis accepté, écrit
et surveillé.

---

## 7. Choix et compromis

### 7.1 PostgreSQL seul ou moteur dédié

| Sujet | PostgreSQL (texte intégral + trigrammes) | Moteur dédié |
|---|---|---|
| Mise en place | simple, une base de moins | un service de plus |
| Pertinence | correcte | meilleure, réglable |
| Facettes | possible mais coûteux | native |
| Très gros volume | limité | conçu pour |
| Cohérence | même transaction | copie à synchroniser |

Choix proposé : **commencer avec PostgreSQL**, parce que la base existe déjà et
que le volume initial ne justifie pas un second système. On passe au moteur
dédié quand une mesure montre que la pertinence, les facettes ou la latence ne
tiennent plus. Ce passage se prépare dès le début avec une outbox, pour ne pas
avoir à réécrire la synchronisation.

### 7.2 Autocomplétion

| Méthode | Avantage | Défaut |
|---|---|---|
| `LIKE 'prefixe%'` | simple | dépend des index, pas de tolérance |
| Trigrammes | tolère les fautes | plus de mémoire et de calcul |
| Préfixes (edge n-gram) | rapide | index plus gros |
| Champ de complétion | très rapide | moins flexible |
| Cache Redis | excellent pour le populaire | ne couvre pas l'inédit |

Choix proposé : **cache des préfixes populaires + préfixes de l'index** pour le
reste. On ne reconstruit pas tous les préfixes possibles.

### 7.3 Classement

Au départ : score plein texte (BM25 ou équivalent), puis un petit bonus de
popularité et de fraîcheur. On n'ajoute pas d'apprentissage automatique sans
données de clic suffisantes.

```text
score = score_texte + 0,2 × popularité_normalisée + 0,1 × fraîcheur
```

Ces coefficients sont des **hypothèses de réglage**, pas une vérité. On les
évalue avec un jeu de requêtes et de clics attendus.

### 7.4 Comparaison des décisions

| Sujet | Choix proposé | Alternative refusée | Raison |
|---|---|---|---|
| Source de vérité | PostgreSQL | moteur de recherche seul | reconstruire l'index |
| Synchronisation | outbox | double écriture directe | éviter la divergence |
| Pagination | page bornée + curseur | page profonde illimitée | coût et mémoire |
| Suggestions | cache + préfixes | `%mot%` à chaque frappe | trop lent |
| Faute de frappe | trigrammes ou moteur | correction maison | complexe et fragile |
| Facettes | moteur ou agrégats | compter page par page | faux total |
| Multi-région | non au départ | répliques mondiales | complexité sans mesure |

### 7.5 Quand changer d'avis

- Si p95 dépasse 200 ms malgré le cache, on ajoute une partition ou on passe au
  moteur dédié.
- Si les requêtes sans résultat dépassent un seuil, on ajoute des synonymes et
  une tolérance aux fautes.
- Si l'indexation prend du retard, on augmente les relais ou on regroupe les
  messages.
- Si les robots coûtent trop cher, on limite le débit et on réserve les facettes
  aux clients identifiés.

---

## 8. Sécurité (07)

### 8.1 Menaces STRIDE

| Élément | Menace | Réponse |
|---|---|---|
| Requête | Injection dans la syntaxe du moteur | valider et construire la requête côté serveur |
| Requête | Requête très coûteuse | longueur bornée, délai maximal, termes limités |
| Service | Déni de service par suggestions | limite de débit par IP et par session |
| Catalogue | Extraction massive par un robot | quotas, pagination bornée, détection |
| Résultat | XSS dans l'extrait surligné | échapper le contenu, baliser uniquement les termes |
| Index | Fuite d'un objet masqué | filtre de visibilité dans la requête |
| Journal | Requêtes personnelles stockées | empreinte, durée de conservation courte |
| Compte | Modification d'un objet d'autrui | contrôle du propriétaire côté API |
| Cache | Résultat d'un autre locataire | clé de cache avec identifiant de locataire |

### 8.2 Points sensibles

- **Injection de requête** : on ne colle jamais le texte utilisateur dans un
  langage de requête. On utilise l'API du moteur, qui sépare les termes et la
  syntaxe.
- **Coût d'une requête** : une requête très longue ou un joker peut coûter cher.
  On borne la longueur, le nombre de termes et le temps d'exécution.
- **Surbrillance** : l'extrait est construit par le serveur. On échappe les
  balises du contenu et on n'insère que nos propres balises `<em>`.
- **Visibilité** : un objet supprimé ou masqué doit être filtré dans la requête,
  pas seulement dans l'affichage. Sinon il reste trouvable.
- **Scraping** : le catalogue est public, mais un robot peut le copier. On limite
  le débit, on borne la pagination et on détecte les schémas anormaux.
- **Données personnelles** : une requête peut révéler une intention. On agrège
  et on minimise. On documente la finalité et la durée.
- **Cache** : la clé doit inclure les filtres et le locataire. Sinon un résultat
  privé peut être servi à un autre client.

### 8.3 Tests négatifs

| Test | Résultat attendu |
|---|---|
| `q` de 10 000 caractères | `400` ou requête tronquée, jamais un blocage |
| `q` avec des caractères de syntaxe | traités comme du texte |
| 1 000 suggestions en une minute | `429` |
| Objet supprimé | absent des résultats après le délai |
| Objet masqué d'un autre vendeur | jamais renvoyé |
| Contenu avec `<script>` | échappé dans l'extrait |
| `limit=100000` | borné à 50 |
| `page=100000` | refusé ou borné |
| Moteur arrêté | `503` propre, pas de boucle |
| Cache vidé | les résultats restent corrects |

---

## 9. Lien avec notre code

Il n'existe pas encore de moteur de recherche dans nos dépôts. En revanche,
Certifstudio possède déjà une recherche de registre, et elle montre exactement le
point de bascule de cet exercice.

| Sujet | Fichier | Ce qu'on y trouve |
|---|---|---|
| Taille de page | `lib/certs/registry-export.ts:15` | `PAGE_SIZE = 50` |
| Limite d'export | `lib/certs/registry-export.ts:17` | `EXPORT_MAX = 50_000` |
| Requête bornée | `lib/certs/registry-export.ts:29` | `q` tronqué à 100 caractères |
| Recherche par sous-chaîne | `lib/certs/registry-export.ts:48` à `:52` | `ilike '%q%'` sur quatre colonnes |
| Tri et pagination | `lib/certs/registry-export.ts:82` à `:84` | `orderBy`, `limit`, `offset` |

Pourquoi ce code est correct **à son échelle** : il cherche dans les certificats
d'un seul compte, avec un volume faible. Une recherche `%mot%` sur quatre
colonnes reste acceptable quand il y a quelques milliers de lignes.

Pourquoi il ne suffit plus à l'échelle de cet exercice : un motif qui commence
par `%` ne peut pas utiliser un index B-tree classique. PostgreSQL doit lire les
lignes. Avec des millions d'objets, il faut soit un index GIN de trigrammes
(`pg_trgm`), soit un index de texte intégral, soit un moteur dédié.

Dans `niveau-0/nestjs`, la pagination de B04 utilise aussi un décalage :

- `../nestjs/B04-reponses-serialisation/src/catalogue/infrastructure/depot-materiel.typeorm.ts:24`
  à `:28` : `findAndCount` avec `skip` et `take`.

C'est simple et lisible pour un catalogue de petite taille. Une recherche à
grande échelle préfère une pagination par curseur, car `OFFSET` oblige la base à
parcourir les lignes précédentes.

À réutiliser : les erreurs RFC 9457 de
[`../nestjs/B04-reponses-serialisation/`](../nestjs/B04-reponses-serialisation),
l'authentification et le propriétaire de
[`../nestjs/B05-authentification/`](../nestjs/B05-authentification),
et la contrainte d'unicité de B02 comme modèle de garantie côté base.

Ce qui manque et qu'il faudrait écrire : un index de recherche, une outbox
d'indexation, un relais idempotent, un cache de suggestions, un journal de
qualité.

---

## 10. Corrigé

### 10.1 Réponse en dix points

1. **Besoin** : rechercher et suggérer pendant la frappe, tolérer les fautes,
   filtrer, classer, rester à jour.
2. **Échelle** : 50 000 000 de recherches et 200 000 000 de suggestions par jour,
   soit environ 579 recherches/s et 2 315 suggestions/s en moyenne, 2 316 et
   9 260/s au pic avec un facteur 4.
3. **Cache** : avec 60 % de succès, le moteur voit environ 4 630 requêtes/s au
   pic. Le cache des suggestions est le premier levier.
4. **Index** : 10 Go de texte, environ 30 Go avec l'index inversé, 60 Go avec
   deux copies. Trois partitions donnent 10 Go primaires par partition.
5. **Source de vérité** : PostgreSQL. L'index est une copie reconstructible.
6. **Synchronisation** : outbox transactionnelle, relais idempotent, numéro de
   version pour ignorer un message ancien.
7. **API** : `/v1/search`, `/v1/suggest`, `/v1/search/feedback`, pagination
   bornée, erreurs RFC 9457.
8. **Données** : objets, outbox, index dérivé, suggestions populaires, journal
   agrégé. Pas de frappe brute conservée par défaut.
9. **Sécurité** : requête construite côté serveur, longueur et délai bornés,
   extraits échappés, visibilité filtrée, quotas anti-robots.
10. **Mesure** : latence p95, taux de cache, retard d'indexation, requêtes sans
    résultat, clics sur le premier résultat.

### 10.2 Ce qui distingue une bonne réponse

- Elle commence par PostgreSQL et explique **quand** ajouter un moteur dédié.
- Elle montre le coût des suggestions, souvent oublié.
- Elle traite la double écriture avec une outbox, pas avec de l'espoir.
- Elle borne la pagination et le temps de requête.
- Elle échappe la surbrillance.
- Elle mesure la qualité, pas seulement la latence.

### 10.3 Erreurs fréquentes

| Erreur | Correction |
|---|---|
| Interroger la base à chaque frappe | cache et index de préfixes |
| Coller la requête dans la syntaxe du moteur | API du moteur, termes séparés |
| Écrire en base puis dans l'index sans outbox | double écriture, divergence |
| Compter les facettes sur la page affichée | faux total |
| Autoriser `limit=100000` | borner la taille |
| Garder le texte brut de chaque requête | empreinte et agrégat |
| Oublier la visibilité dans la requête | objet masqué encore trouvable |
| Croire que l'index est toujours à jour | mesurer le retard et l'exposer |

---

## 11. Trois questions d'entretien avec réponse

### Question 1 — PostgreSQL suffit-il, ou faut-il un moteur de recherche dédié ?

**Réponse.** Je commence avec PostgreSQL, parce qu'il offre le texte intégral et
les trigrammes, et que la base est déjà là. Cela évite d'exploiter un second
système et de synchroniser deux sources trop tôt. Je passe à un moteur dédié
quand une mesure le justifie : pertinence insuffisante, facettes trop coûteuses,
latence au-delà du budget, ou volume que la base ne tient plus. Pour ne pas
réécrire la synchronisation le jour du passage, je prépare dès le début une
outbox et un relais idempotent. Le moteur dédié n'est donc pas un choix de
départ, c'est une réponse à une mesure.

### Question 2 — Comment construis-tu une autocomplétion rapide et à jour ?

**Réponse.** Je sépare deux cas. Pour les préfixes populaires, je remplis un cache
avec les meilleures suggestions, construites à partir des recherches agrégées.
Pour l'inédit, j'utilise un index de préfixes dans le moteur. Je borne la
longueur, le nombre de suggestions et le temps de réponse, et j'ajoute un petit
délai côté navigateur pour ne pas envoyer une requête par touche. La fraîcheur a
un coût : plus je reconstruis souvent, plus je consomme. Je mesure le retard et
je l'annonce plutôt que de promettre un temps réel impossible.

### Question 3 — Comment gardes-tu l'index cohérent avec la base ?

**Réponse.** Je n'écris jamais en base puis dans l'index sans protection. La
modification et l'ordre d'indexation sont écrits dans la même transaction, dans
une table d'outbox. Un relais lit les ordres non traités et envoie un `upsert`
idempotent au moteur. Chaque document porte un numéro de version : un message
ancien ne doit pas écraser un message récent. Le relais peut rejouer un message
sans dommage. Je surveille le retard d'indexation et je peux reconstruire tout
l'index à partir de la base si nécessaire. La base reste la source de vérité.

---

## 12. Lectures (liens vérifiés le 5 décembre 2026)

| Source | Lien | Pourquoi la lire |
|---|---|---|
| PostgreSQL — Full Text Search | <https://www.postgresql.org/docs/current/textsearch.html> | recherche texte sans moteur externe |
| PostgreSQL — Controlling Text Search | <https://www.postgresql.org/docs/current/textsearch-controls.html> | classement, requêtes, surbrillance |
| PostgreSQL — pg_trgm | <https://www.postgresql.org/docs/current/pgtrgm.html> | tolérance aux fautes et `%mot%` |
| PostgreSQL — GIN Indexes | <https://www.postgresql.org/docs/current/gin.html> | index adapté au texte et aux tableaux |
| Elasticsearch — search-as-you-type | <https://www.elastic.co/guide/en/elasticsearch/reference/current/search-as-you-type.html> | complétion par préfixes |
| Elasticsearch — Reference | <https://www.elastic.co/guide/en/elasticsearch/reference/current/index.html> | index, analyseurs, requêtes |
| Apache Lucene Core | <https://lucene.apache.org/core/> | index inversé et recherche |
| Algolia — Documentation | <https://www.algolia.com/doc/> | recherche gérée, suggestions |
| Meilisearch — Documentation | <https://www.meilisearch.com/docs> | moteur open source, tolérance aux fautes |
| Typesense — Documentation | <https://typesense.org/docs/> | moteur open source, facettes |
| Redis — Sorted sets | <https://redis.io/docs/latest/develop/data-types/sorted-sets/> | suggestions classées par popularité |
| OWASP API Security Top 10 2023 | <https://api-security.owasp.org/editions/2023/en/0x11-t10/> | abus de ressources et d'accès |
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |
| System Design Primer | <https://github.com/donnemartin/system-design-primer> | vocabulaire et estimations |

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [07 — Paiement](07-paiement.md) · **Étape suivante :** [09 — Fil d'actualité](09-fil-actualite.md)
<!-- parcours-nav-footer:end -->
