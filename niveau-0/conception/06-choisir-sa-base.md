# 06 — Choisir sa base : relationnelle, document, clé-valeur, colonnes, graphe, séries temporelles, vecteurs

<!-- parcours-nav:start -->
> **Tu es ici : étape 11 sur 47 du parcours.** Bloc : Conception, fiche 06.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 03, 04, 05 · **Livrable** : une grille de
> décision remplie, copiée depuis `modeles/06-choisir-sa-base.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] décrire les **sept familles de bases** avec leurs forces et leurs limites ;
- [ ] expliquer ce que le théorème **CAP** dit et ne dit pas ;
- [ ] partir des **profils d'accès** (lecture, écriture, requêtes) et non de la
      mode ;
- [ ] remplir une **grille de décision** avec des critères et des poids ;
- [ ] justifier le choix d'**une seule base** quand elle suffit ;
- [ ] décider quand ajouter une **seconde base** (polyglot persistence) ;
- [ ] prévoir l'**exploitation** : sauvegarde, restauration, surveillance, coût.

**Pourquoi ce module existe.** Le choix d'une base est l'une des décisions les
plus coûteuses d'un backend. Une base mal choisie se paie en migrations, en
latence, en bugs de cohérence et en heures d'exploitation. Ce module apprend à
décider avec des **profils d'accès mesurés ou estimés**, pas avec une préférence
personnelle.

**Ce que l'on ne fait pas encore.** On ne code pas. On ne mesure pas encore la
charge réelle (c'est l'atlas N0). On ne choisit pas l'hébergement (08). On
choisit une **famille** et on justifie, en sachant que le choix pourra être
révisé après mesure.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **SGBD** | Système de gestion de base de données : le logiciel qui stocke et interroge les données. |
| **Modèle de données** | La façon dont les données sont organisées : tables, documents, clés, colonnes, graphe. |
| **Relationnel** | Modèle en tables, avec des lignes, des colonnes, des clés et des jointures. |
| **Document** | Modèle en documents souvent JSON, où des données liées sont regroupées. |
| **Clé-valeur** | Modèle où chaque valeur est accessible par une clé unique. |
| **Colonnes / famille de colonnes** | Modèle en lignes larges et creuses, organisées en familles de colonnes. |
| **Graphe** | Modèle en nœuds et relations, optimisé pour suivre des liens. |
| **Série temporelle** | Modèle optimisé pour des valeurs horodatées, souvent en ajout seul. |
| **Vecteur** | Modèle qui stocke des représentations numériques et cherche les plus proches. |
| **Schéma** | La structure attendue des données ; il peut être imposé à l'écriture ou à la lecture. |
| **ACID** | Atomicité, Cohérence, Isolation, Durabilité : les garanties d'une transaction forte. |
| **BASE** | Un ensemble de garanties plus souples, souvent opposé à ACID dans les systèmes distribués. |
| **CAP** | Un théorème qui dit qu'en cas de partition réseau, on ne peut pas garantir à la fois cohérence forte et disponibilité totale. |
| **Cohérence** | Le fait que tous les lecteurs voient la même valeur au même moment, ou non. |
| **Latence** | Le temps d'une réponse. |
| **Débit** | Le nombre d'opérations par seconde. |
| **Index** | Une structure qui accélère certaines lectures, au prix d'écritures et d'espace. |
| **Partition / shard** | Découpage des données en morceaux, souvent par clé ou par plage. |
| **Embedding** | Un vecteur de nombres qui représente un contenu (texte, image). |
| **ANN** | *Approximate Nearest Neighbor* : recherche approximative des vecteurs les plus proches. |
| **Rappel (recall)** | La proportion des vrais voisins retrouvés par une recherche approximative. |
| **Hypertable** | Table PostgreSQL découpée automatiquement par le temps, dans TimescaleDB. |
| **Polyglot persistence** | Utiliser plusieurs bases pour des besoins différents dans la même application. |

---

## 3. Les sept familles en un tableau

| Famille | Idée | Forces | Limites | Usages typiques |
|---|---|---|---|---|
| **Relationnelle** | tables, clés, jointures, ACID | contraintes fortes, transactions, jointures, SQL mûr | montée en charge horizontale plus difficile, normalisation coûteuse en lecture | commandes, stock, comptabilité, réservations |
| **Document** | documents imbriqués, souvent JSON | schéma souple, agrégats naturels, lecture d'un objet complet | jointures limitées, duplication, cohérence par document | catalogues, contenus, profils |
| **Clé-valeur** | une clé, une valeur | très simple, très rapide, scalable | peu de requêtes, pas de jointure | cache, sessions, drapeaux, compteurs |
| **Colonnes** | lignes larges et creuses | écriture massive, grands volumes | modélisation par requête, pas de jointure | télémétrie, historiques, personnalisation |
| **Graphe** | nœuds et relations | parcours de liens profonds | balayages massifs moins adaptés | réseaux sociaux, fraude, dépendances |
| **Séries temporelles** | valeurs horodatées | compression, agrégats par fenêtre, rétention | cardinalité des étiquettes, requêtes spécialisées | métriques, capteurs, supervision |
| **Vecteurs** | représentations numériques | recherche sémantique, similarité | index coûteux, rappel/latence à régler | recherche sémantique, recommandation |

**Attention.** Ce tableau donne des tendances, pas des verdicts. Une base
relationnelle moderne sait aussi stocker du JSON, faire de la recherche texte,
de la géolocalisation et des vecteurs. On choisit après avoir regardé les
**requêtes**.

---

## 4. CAP et cohérence : ce qu'il faut retenir

### Le théorème

Le résultat de Gilbert et Lynch (2002) dit qu'un système distribué ne peut pas
garantir en même temps, **en cas de partition réseau** :

- la **cohérence** (tous les nœuds voient la même valeur) ;
- la **disponibilité** (toute requête reçoit une réponse) ;
- la **tolérance aux partitions** (le système continue malgré la coupure).

Autrement dit : quand le réseau se coupe, on choisit entre répondre avec un
risque d'incohérence et refuser ou retarder pour rester cohérent.

### Ce que CAP ne dit pas

- Ce n'est pas « choisis 2 sur 3 » en permanence : la partition est un cas
  particulier.
- Ce n'est pas une étiquette définitive pour un produit : le comportement dépend
  de la configuration et de l'opération.
- Ce n'est pas une excuse pour ignorer la cohérence : la plupart des applications
  de gestion ont besoin de transactions fortes.

### ACID ou BASE ?

| Besoin | Plutôt ACID | Plutôt BASE |
|---|---|---|
| argent, stock, réservation | oui | non |
| compteur de vues, cache | non | oui |
| catalogue consulté | souvent oui | parfois oui |
| journal d'événements | oui pour l'écriture | tolérant pour la lecture |

**Règle.** On choisit le niveau de garantie par **opération**, pas par mode. Une
application peut avoir des parties ACID et des parties tolérantes.

---

## 5. Partir des profils d'accès

Avant de choisir une base, réponds à ces questions pour **chaque jeu de
données** :

1. **Combien de lectures et d'écritures ?** rapport lecture/écriture.
2. **Quel type de lecture ?** par clé, par plage, par jointure, texte, parcours
   de graphe, similarité.
3. **Quel type d'écriture ?** unitaire, en lot, en ajout seul, mise à jour
   fréquente.
4. **Quelles garanties ?** transaction multi-lignes, unicité, cohérence forte.
5. **Quel volume et quelle croissance ?** ordre de grandeur, pas un chiffre
   inventé.
6. **Quelle rétention ?** combien de temps on garde, que fait-on des vieilles
   données.
7. **Quelles requêtes imprévues ?** un modèle trop rigide bloque les évolutions.
8. **Quelle exploitation ?** sauvegarde, restauration, supervision, coût.

### Tableau de profils

| Jeu de données | Lecture dominante | Écriture dominante | Transaction ? | Volume | Rétention |
|---|---|---|---|---|---|
| [données] | [type] | [type] | [oui / non] | [ordre de grandeur] | [durée] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

**Règle.** Un chiffre de volume est une **hypothèse** tant qu'il n'est pas
mesuré. On écrit « hypothèse » à côté.

---

## 6. Les familles en détail

### 6.1 Relationnelle

**Comment ça marche.** Des tables, des lignes, des colonnes, des clés primaires
et étrangères, des jointures, des transactions ACID. PostgreSQL, MySQL et SQL
Server en sont des exemples.

**Forces.**

- contraintes déclaratives : `NOT NULL`, `UNIQUE`, `CHECK`, clés étrangères ;
- transactions multi-lignes ;
- jointures et agrégations riches ;
- SQL standard et outillage mûr ;
- extensions : JSONB, recherche texte, géolocalisation (PostGIS), vecteurs
  (pgvector).

**Limites.**

- la montée en charge horizontale demande du partitionnement ou du sharding ;
- un schéma très normalisé peut coûter cher en lectures ;
- les jointures distribuées entre plusieurs bases sont difficiles.

**Quand la choisir.**

- plusieurs entités doivent rester cohérentes ensemble ;
- les requêtes ne sont pas toutes connues à l'avance ;
- on a besoin de contraintes fortes et de rapports ;
- on débute : c'est le choix par défaut le plus sûr.

**Exemple.** Le fil rouge : membres, matériels, emprunts, contraintes
d'unicité, transactions. **PostgreSQL suffit**, et c'est **proposé, à valider
par le décideur**.

### 6.2 Document

**Comment ça marche.** On stocke des documents (souvent JSON) dans des
collections. Les données accédées ensemble sont stockées ensemble ; on choisit
d'**imbriquer** ou de **référencer**.

**Forces.**

- schéma souple : tous les documents n'ont pas les mêmes champs ;
- lecture d'un agrégat complet en une requête ;
- évolution progressive du modèle ;
- validation de schéma possible si on la veut.

**Limites.**

- les jointures entre documents sont limitées ou coûteuses ;
- la duplication peut créer des incohérences ;
- une mise à jour imbriquée peut verrouiller beaucoup de choses ;
- les transactions multi-documents existent mais ont un coût.

**Quand la choisir.**

- le modèle est naturellement un document (contenu, catalogue) ;
- on lit surtout un objet complet ;
- le schéma varie beaucoup d'un élément à l'autre.

**Règle utile.** « Les données accédées ensemble sont stockées ensemble. » C'est
le principe mis en avant par la documentation MongoDB.

### 6.3 Clé-valeur

**Comment ça marche.** Une clé unique, une valeur opaque. On lit ou on écrit une
valeur par sa clé.

**Forces.**

- simplicité extrême ;
- latence très faible quand les données tiennent en mémoire ;
- montée en charge horizontale ;
- idéal pour un cache, une session, un drapeau.

**Limites.**

- peu de requêtes : pas de filtre par valeur sans concevoir une clé adaptée ;
- pas de jointure ;
- la valeur est souvent remplacée en entier ;
- la persistance et la durabilité dépendent de la configuration.

**Quand la choisir.**

- cache de lectures répétées ;
- sessions ou jetons ;
- compteurs et files simples ;
- pas comme source de vérité unique sans plan de persistance.

**Exemple.** Redis est un exemple courant de base clé-valeur en mémoire. Il ne
remplace pas la base de vérité des emprunts.

### 6.4 Colonnes (famille de colonnes)

**Comment ça marche.** Des lignes très larges et creuses, organisées en familles
de colonnes. La modélisation se fait **à partir des requêtes** : on choisit la
clé de partition et les colonnes à lire ensemble.

**Forces.**

- écriture massive et distribuée ;
- grands volumes avec tolérance aux pannes ;
- lecture efficace de colonnes ciblées ;
- schéma souple à l'intérieur des familles.

**Limites.**

- pas de jointure ;
- les requêtes imprévues deviennent coûteuses ;
- il faut concevoir la clé de partition dès le départ ;
- la cohérence est souvent configurable mais pas gratuite.

**Quand la choisir.**

- télémétrie, historiques, journaux à très fort débit ;
- données creuses et larges ;
- modèle de requête stable et connu.

**Exemple.** Apache Cassandra est une base en colonnes ; sa documentation
insiste sur le fait que la modélisation part des requêtes, pas des entités.

### 6.5 Graphe

**Comment ça marche.** Des nœuds, des relations typées et des propriétés. On
parcourt les liens au lieu de faire des jointures.

**Forces.**

- parcours profonds et variables ;
- modèle proche du métier relationnel : « qui connaît qui », « qui dépend de
  quoi » ;
- requêtes de chemins lisibles.

**Limites.**

- les balayages massifs sont moins adaptés ;
- il faut modéliser les relations avec soin ;
- l'exploitation et les compétences sont spécifiques ;
- beaucoup de besoins relationnels n'ont pas besoin d'un graphe.

**Quand la choisir.**

- la question principale est « quel chemin relie A à B ? » ;
- les relations ont autant d'importance que les objets ;
- la profondeur de parcours est variable.

**Exemple.** Neo4j utilise un modèle de graphe de propriétés : nœuds, relations
dirigées typées, propriétés.

### 6.6 Séries temporelles

**Comment ça marche.** Des données horodatées, souvent en ajout seul, avec des
requêtes par fenêtre de temps et des agrégats.

**Forces.**

- compression et rétention ;
- ingestion à haut débit ;
- agrégats par fenêtre (minute, heure, jour) ;
- gestion du désordre et des données tardives.

**Limites.**

- la cardinalité des étiquettes peut exploser ;
- il faut une stratégie de rétention et d'agrégation ;
- les langages et outils sont spécialisés ;
- inutile pour des données transactionnelles classiques.

**Quand la choisir.**

- métriques, capteurs, supervision, journaux d'événements ;
- besoin de baisser la résolution avec le temps.

**Exemple.** TimescaleDB est une extension de PostgreSQL qui ajoute des
hypertables, des vues agrégées continues et de la compression, tout en gardant
SQL.

### 6.7 Vecteurs

**Comment ça marche.** On stocke des vecteurs (embeddings) et on cherche les plus
proches selon une distance (cosinus, produit scalaire, distance euclidienne).
La recherche peut être exacte ou approximative (ANN).

**Forces.**

- recherche sémantique et similarité ;
- combinaison avec des filtres sur des métadonnées ;
- recherche hybride (texte + vecteurs) dans certains moteurs.

**Limites.**

- l'index coûte cher à construire et prend de la mémoire ;
- il faut régler le compromis **rappel / latence** ;
- le modèle d'embedding doit être versionné ;
- ce n'est pas une base de vérité pour les données métier.

**Quand la choisir.**

- recherche par similarité de contenu ;
- recommandation ;
- pas besoin d'un moteur dédié si `pgvector` suffit sur PostgreSQL.

**Exemple.** `pgvector` ajoute la recherche de vecteurs à PostgreSQL, avec des
index HNSW ou IVFFlat. Milvus est un moteur dédié à la recherche vectorielle à
grande échelle.

---

## 7. Rester simple : une base suffit souvent

```mermaid
flowchart TD
    A{"Besoin principal ?"} -->|"transactions, contraintes,<br/>jointures"| R["Relationnelle"]
    A -->|"documents, schema<br/>variable"| D["Document"]
    A -->|"cache, session,<br/>cle-valeur"| K["Cle-valeur"]
    A -->|"ecriture massive,<br/>colonnes creuses"| C["Colonnes"]
    A -->|"parcours de liens"| G["Graphe"]
    A -->|"valeurs horodatees"| T["Series temporelles"]
    A -->|"similarite de<br/>contenu"| V["Vecteurs"]
    R -.->|"souvent suffisant"| P["PostgreSQL<br/>+ JSONB + texte<br/>+ vecteurs + geo"]
    D -.->|"si le modele<br/>est vraiment<br/>un document"| M["MongoDB"]
```

**Message principal.** Une base relationnelle moderne couvre beaucoup de
besoins : structure, JSON, texte, géolocalisation, vecteurs. On ajoute une
seconde base seulement quand un **profil d'accès** le justifie clairement.

### Que sait faire PostgreSQL ?

| Besoin | Réponse PostgreSQL | Source |
|---|---|---|
| données structurées | tables, contraintes, transactions | documentation PostgreSQL |
| JSON souple | types `json` et `jsonb`, index GIN | documentation PostgreSQL |
| recherche texte | `tsvector`, `tsquery` (fonction native) | documentation PostgreSQL |
| géolocalisation | extension PostGIS | documentation PostGIS |
| vecteurs | extension `pgvector` | dépôt pgvector |
| séries temporelles | extension TimescaleDB | documentation TimescaleDB |

**Nuance.** « PostgreSQL peut tout faire » ne veut pas dire « PostgreSQL est le
meilleur partout ». À très grande échelle, un moteur spécialisé peut être
nécessaire. Mais on ne le sait qu'après avoir mesuré.

---

## 8. Polyglot persistence : quand ajouter une base

Le principe est simple : chaque base a un modèle et un coût d'exploitation. En
ajouter une, c'est accepter :

- une sauvegarde de plus ;
- une restauration à tester ;
- une surveillance de plus ;
- une cohérence à gérer entre deux systèmes ;
- des compétences à entretenir.

```mermaid
flowchart TD
    A["Un besoin nouveau"] --> B{"La base actuelle<br/>tient-elle ?"}
    B -- oui --> C["Rester sur une base"]
    B -- non --> D{"Le probleme est-il<br/>mesure ?"}
    D -- non --> E["Mesurer d'abord"]
    D -- oui --> F{"Le gain justifie-t-il<br/>l'exploitation ?"}
    F -- non --> C
    F -- oui --> G["Ajouter une base<br/>pour ce besoin precis"]
    G --> H["Prevoir sauvegarde,<br/>coherence, migration"]
```

**Règles.**

- Une seule base de vérité par donnée. Les copies sont des projections.
- Si deux bases contiennent la même donnée, il faut une stratégie de
  synchronisation et de réconciliation.
- On documente le choix dans un ADR.
- On prévoit la sortie : comment migrer si la base choisie ne convient plus.

---

## 9. La grille de décision

### Principe

On note chaque famille selon des **critères pondérés**. Les poids sont des
hypothèses de l'équipe, pas des vérités universelles.

```mermaid
flowchart LR
    A["1. Lister les profils<br/>d'acces"] --> B["2. Choisir les criteres<br/>et les poids"]
    B --> C["3. Noter chaque<br/>famille candidate"]
    C --> D["4. Calculer le score<br/>pondere"]
    D --> E["5. Verifier les<br/>eliminatoires"]
    E --> F["6. Decider et<br/>ecrire un ADR"]
    F -.->|"mesure"| A
```

### Critères typiques

| Critère | Question | Poids (hypothèse) |
|---|---|---|
| Adéquation au modèle | la famille représente-t-elle bien les données ? | [à fixer] |
| Requêtes | les requêtes principales sont-elles natives ? | [à fixer] |
| Transactions | a-t-on besoin d'ACID multi-entités ? | [à fixer] |
| Montée en charge | le volume et le débit prévus passent-ils ? | [à fixer] |
| Latence | la cible p95 est-elle atteignable ? | [à fixer] |
| Exploitation | sauvegarde, restauration, supervision sont-elles simples ? | [à fixer] |
| Compétences | l'équipe connaît-elle l'outil ? | [à fixer] |
| Coût | le coût total est-il acceptable ? | [à fixer] |
| Écosystème | les drivers, ORM et outils existent-ils ? | [à fixer] |
| Sortie | peut-on migrer sans tout réécrire ? | [à fixer] |

### Exemple de notation (à remplir)

| Critère | Poids | Relationnel | Document | Clé-valeur | Colonnes | Graphe | Séries | Vecteurs |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Adéquation au modèle | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Requêtes | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Transactions | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Montée en charge | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Exploitation | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Compétences | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| **Total** | | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### Critères éliminatoires

Certains critères ne se compensent pas :

- pas de transaction multi-entités alors qu'on en a besoin ;
- pas de contrainte d'unicité alors qu'elle protège une règle ;
- pas de sauvegarde/restauration éprouvée ;
- pas de compétence dans l'équipe et pas de temps pour apprendre.

Un score élevé ne sauve pas un critère éliminatoire manqué.

---

## 10. Exemple complet — le fil rouge

### 10.1 Profils d'accès

| Donnée | Lecture | Écriture | Transaction | Volume | Rétention |
|---|---|---|---|---|---|
| Membre | par id, par email | création, mise à jour | oui (unicité email) | faible | tant que le compte existe |
| Matériel | par id, par propriétaire, recherche | création, mise à jour | oui | moyen | tant que publié |
| Emprunt | par id, par membre, par matériel, en cours | création, retour | oui (pas de double prêt) | moyen | historique long |
| Événements d'audit | par date, par agrégat | ajout seul | non | élevé | [durée à décider] |
| Recherche sémantique | similarité | indexation | non | [à mesurer] | [à décider] |

### 10.2 Décision proposée

| Donnée | Famille proposée | Justification | Statut |
|---|---|---|---|
| Membre, Matériel, Emprunt | relationnelle (PostgreSQL) | contraintes fortes, transactions, jointures | proposé, à valider par le décideur |
| Sessions / cache | clé-valeur (Redis) | lecture rapide, données éphémères | proposé, à valider par le décideur |
| Audit | relationnelle d'abord | volume faible au début ; séries temporelles seulement après mesure | proposé, à valider par le décideur |
| Recherche sémantique | `pgvector` d'abord | évite une base de plus ; moteur dédié seulement si mesure | proposé, à valider par le décideur |

### 10.3 Architecture de données cible

```mermaid
flowchart LR
    API["API NestJS"] --> PG[("PostgreSQL<br/>verite metier")]
    API --> RD[("Redis<br/>cache et sessions")]
    PG --> VEC["pgvector<br/>(extension)"]
    API -.->|"plus tard, si mesure"| TS[("Series temporelles")]
```

### 10.4 Ce qu'on refuse

- Ajouter une base graphe : les requêtes du fil rouge ne sont pas des parcours
  profonds.
- Ajouter une base document : les données sont fortement reliées et
  transactionnelles.
- Ajouter une base colonnes : le volume estimé ne le justifie pas encore.
- Choisir une base par mode : le choix est fondé sur les profils d'accès.

**Règle.** Ces refus sont révisables après mesure. Un refus écrit vaut mieux
qu'un doute non dit.

---

## 11. Exploitation : ce qu'on oublie souvent

| Sujet | Question | Réponse attendue |
|---|---|---|
| Sauvegarde | à quelle fréquence, où, testée quand ? | procédure et test de restauration |
| Restauration | combien de temps pour revenir ? | objectif de reprise |
| Supervision | quelles métriques, quels seuils ? | tableau de bord et alertes |
| Montée de version | comment migrer sans coupure ? | plan et fenêtre |
| Chiffrement | au repos, en transit ? | TLS, chiffrement disque |
| Accès | qui peut lire quoi ? | rôles et moindre privilège |
| Coût | stockage, sauvegarde, réseau, licences ? | budget et suivi |
| Sortie | comment migrer ailleurs ? | export et tests |

**À retenir.** Une base qui n'a pas de restauration testée n'a pas de
sauvegarde : elle a un espoir.

---

## 12. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Base choisie par mode | pas de profils d'accès | revenir aux requêtes |
| Jointures impossibles | on a choisi une base sans jointure sans le savoir | modéliser les accès, ou changer de famille |
| Deux bases pour la même donnée | pas de source de vérité | choisir une vérité, l'autre devient une projection |
| Cache utilisé comme base principale | on a confondu vitesse et durabilité | base de vérité + cache |
| Sharding dès le début | on optimise sans mesure | rester simple, mesurer, partitionner ensuite |
| Base graphe pour tout | on aime le concept | vérifier que les requêtes sont des parcours |
| Base vecteurs comme base métier | on mélange recherche et vérité | garder les données métier dans la base principale |
| Aucune sauvegarde testée | on a supposé que la réplication suffit | tester une restauration |
| Schéma figé sans évolution | on n'a pas prévu les requêtes futures | prévoir des migrations et du JSON ciblé |
| Choix non documenté | pas d'ADR | écrire la décision, les alternatives, les conséquences |

---

## 13. Exercice

### Énoncé

Reprends le club de lecture de l'exercice 01/02 (des membres prêtent des
livres). Produis :

1. un tableau de profils d'accès pour `Membre`, `Livre`, `Prêt`, `Avis` et
   `Recherche` ;
2. une liste de cinq critères avec des poids justifiés ;
3. une notation de trois familles candidates ;
4. une décision proposée par jeu de données ;
5. une architecture de données cible en Mermaid ;
6. une liste de ce que tu refuses d'ajouter et pourquoi ;
7. un plan de sauvegarde et de restauration.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucun chiffre de volume présenté comme mesuré : ce sont des hypothèses.
- [ ] Chaque décision a une justification liée à un profil d'accès.
- [ ] Les critères éliminatoires sont vérifiés.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».

### Indice

Les avis et la recherche sémantique sont les deux tentations. Demande-toi :
« est-ce que la base principale peut le faire sans ajouter un système à
exploiter ? » Si oui, commence par elle.

### Correction — extrait

````markdown
## Profils d'accès

| Donnée | Lecture dominante | Écriture | Transaction | Volume (hypothèse) |
|---|---|---|---|---|
| Membre | par id, par email | création, mise à jour | oui | faible |
| Livre | par id, par titre, recherche | création, mise à jour | oui | moyen |
| Prêt | par membre, par livre, en cours | création, retour | oui | moyen |
| Avis | par livre, par membre | création | non | moyen |
| Recherche | similarité de texte | indexation | non | à mesurer |

## Critères et poids (hypothèse)

| Critère | Poids | Raison |
|---|---:|---|
| Transactions | 5 | pas de double prêt |
| Requêtes | 4 | recherche et listes |
| Exploitation | 3 | petite équipe |
| Compétences | 3 | équipe NestJS/SQL |

## Décision proposée

| Donnée | Famille | Statut |
|---|---|---|
| Membre, Livre, Prêt, Avis | relationnelle (PostgreSQL) | proposé, à valider par le décideur |
| Recherche sémantique | pgvector d'abord | proposé, à valider par le décideur |

## Architecture

```mermaid
flowchart LR
    API["API"] --> PG[("PostgreSQL")]
    API --> RD[("Redis (cache)")]
    PG --> VEC["pgvector"]
```

## Sauvegarde

- sauvegarde complète quotidienne ;
- journal de transactions conservé selon la politique de reprise ;
- test de restauration tous les [durée] ;
- objectif de reprise : [à définir avec le métier].
````

### Ce que l'exercice apprend

Le bon choix n'est pas « la base la plus puissante », c'est « la base dont le
modèle et les garanties correspondent aux requêtes, et que l'équipe peut
exploiter ». Une base de plus, c'est un système de plus à sauvegarder, à
surveiller et à comprendre.

---

## 14. Checklist de sortie

- [ ] Chaque jeu de données a un profil d'accès écrit.
- [ ] Les volumes sont marqués comme hypothèses tant qu'ils ne sont pas mesurés.
- [ ] Les besoins de transaction et de cohérence sont explicites.
- [ ] Chaque famille candidate est évaluée avec les mêmes critères.
- [ ] Les poids sont justifiés, pas inventés.
- [ ] Les critères éliminatoires sont vérifiés.
- [ ] La décision par jeu de données est écrite et justifiée.
- [ ] Une seule base de vérité est désignée par donnée.
- [ ] L'ajout d'une seconde base est justifié par un profil d'accès.
- [ ] La sauvegarde, la restauration et la supervision sont prévues.
- [ ] La sortie (migration) est envisagée.
- [ ] La décision est marquée « proposé, à valider par le décideur ».
- [ ] Un ADR est prévu pour la décision structurante.
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 15. Sources

- **Microsoft Learn** — *Understand Data Models* (Azure Architecture Center).
  <https://learn.microsoft.com/en-us/azure/architecture/guide/technology-choices/data-store-overview>.
  Définitions et comparaison des modèles relationnel, document, clé-valeur,
  colonnes, graphe, séries temporelles, vecteurs ; heuristiques de choix.
- **PostgreSQL** — *Documentation : JSON Types*.
  <https://www.postgresql.org/docs/current/datatype-json.html>. Types `json` et
  `jsonb`, index GIN, conception de documents JSON.
- **PostgreSQL** — *Documentation : Constraints*.
  <https://www.postgresql.org/docs/current/ddl-constraints.html>. Contraintes
  `CHECK`, `NOT NULL`, `UNIQUE`, clés primaires et étrangères.
- **PostgreSQL** — *Documentation : Index Types*.
  <https://www.postgresql.org/docs/current/indexes-types.html>. Index B-tree,
  GIN, GiST et usages.
- **PostgreSQL** — *Documentation : Full Text Search*.
  <https://www.postgresql.org/docs/current/textsearch.html>. Recherche texte
  native avec `tsvector` et `tsquery`.
- **PostGIS** — *Documentation*. <https://postgis.net/docs/>. Types
  géographiques, index spatiaux et requêtes de distance dans PostgreSQL.
- **Redis** — *redis/redis*. <https://github.com/redis/redis>. Exemple de base
  clé-valeur en mémoire pour le cache et les sessions.
- **MongoDB** — *Data Modeling in MongoDB*.
  <https://www.mongodb.com/docs/manual/data-modeling/>. Modèle document,
  imbrication, référencement, principe « données accédées ensemble ».
- **Apache Cassandra** — *Cassandra Documentation*.
  <https://cassandra.apache.org/doc/latest/>. Modèle en colonnes, modélisation
  à partir des requêtes, architecture distribuée.
- **Neo4j** — *Graph database concepts*.
  <https://neo4j.com/docs/getting-started/appendix/graphdb-concepts/>. Nœuds,
  relations, propriétés, parcours.
- **TimescaleDB** — *Documentation*.
  <https://docs.timescale.com/>. Extension PostgreSQL pour les séries
  temporelles : hypertables, agrégats continus, compression, rétention.
- **pgvector** — *Open-source vector similarity search for Postgres*.
  <https://github.com/pgvector/pgvector>. Recherche exacte et approximative,
  index HNSW et IVFFlat.
- **Milvus** — *What is Milvus*.
  <https://milvus.io/docs/overview.md>. Base vectorielle, recherche ANN,
  filtrage, recherche hybride.
- **Seth Gilbert et Nancy Lynch** — « Brewer's conjecture and the feasibility of
  consistent, available, partition-tolerant web services », *ACM SIGACT News*,
  vol. 33, no 2, juin 2002, p. 51-59. DOI :
  <https://doi.org/10.1145/564585.564601>. Énoncé formel du théorème CAP.
- **Pramod J. Sadalage et Martin Fowler** — *NoSQL Distilled: A Brief Guide to
  the Emerging World of Polyglot Persistence*, Addison-Wesley, 2012,
  ISBN 978-0-321-82662-6. Modèles NoSQL, CAP, polyglot persistence.
- **Martin Kleppmann et Chris Riccomini** — *Designing Data-Intensive
  Applications*, 2e édition, O'Reilly Media, 2026. Modèles de données,
  réplication, partitionnement, transactions, cohérence.
- **Alex Petrov** — *Database Internals*, O'Reilly Media, 2019,
  ISBN 978-1-4920-4034-7. Stockage, index, journaux, réplication, consensus.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [05 — Modélisation métier : DDD, event storming, contextes](05-ddd-event-storming.md) · **Étape suivante :** [07 — Sécurité dès la conception : STRIDE, OWASP Top 10, ASVS, données personnelles, secrets](07-securite-des-la-conception.md)
<!-- parcours-nav-footer:end -->
