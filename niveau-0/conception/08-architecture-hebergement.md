# 08 — Choisir son architecture et son hébergement : monolithe, modules, services, coûts

<!-- parcours-nav:start -->
> **Tu es ici : étape 13 sur 47 du parcours.** Bloc : Conception, fiche 08.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 02, 04, 05, 06, 07 · **Livrable** : une
> décision d'architecture et un budget d'hébergement, copiés depuis
> `modeles/08-architecture-hebergement.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] relier une architecture aux **caractéristiques qualité** du projet ;
- [ ] distinguer **monolithe**, **monolithe modulaire**, **services** et
      **serverless** ;
- [ ] expliquer pourquoi le **monolithe modulaire** est souvent le bon départ ;
- [ ] reconnaître les **signaux** qui justifient de découper en services ;
- [ ] comparer les **modes d'hébergement** sans choisir par mode ;
- [ ] construire un **modèle de coût** avec prix de renouvellement, engagement,
      taxes et coûts cachés ;
- [ ] lire un prix promotionnel sans se tromper sur le coût annuel réel ;
- [ ] écrire un **ADR** d'architecture et d'hébergement ;
- [ ] prévoir la **sortie** : comment changer d'hébergeur sans tout réécrire.

**Pourquoi ce module existe.** L'architecture et l'hébergement sont des
décisions coûteuses. Un découpage prématuré en services ajoute du réseau, des
pannes partielles, des transactions distribuées et des coûts d'exploitation.
À l'inverse, un monolithe sans frontières devient impossible à faire évoluer.
Ce module apprend à choisir le **plus petit montage qui tient**, puis à mesurer
avant d'ajouter de la complexité.

**Ce que l'on ne fait pas encore.** On ne déploie pas réellement (projet B12),
on ne fait pas de test de charge (atlas N0), et on ne signe pas de contrat
d'hébergement. On décide, on chiffre et on écrit les hypothèses.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Architecture** | La façon dont les grandes parties du système sont découpées et reliées. |
| **Caractéristique qualité** | Une exigence non fonctionnelle : performance, disponibilité, sécurité, coût, maintenabilité. |
| **Monolithe** | Une seule application déployée comme un seul bloc. |
| **Monolithe modulaire** | Un seul déploiement, mais des modules internes aux frontières claires. |
| **Service** | Un composant déployé séparément, qui communique par le réseau. |
| **Microservices** | Un style où plusieurs petits services indépendants composent l'application. |
| **Serverless** | Un modèle où le fournisseur gère les serveurs et facture à l'usage. |
| **Conteneur** | Un paquet qui contient l'application et ses dépendances. |
| **Orchestrateur** | Un logiciel qui place, redémarre et équilibre des conteneurs. |
| **PaaS** | *Platform as a Service* : une plateforme qui gère le système et le déploiement. |
| **serveur dédié** | *Virtual Private Server* : une machine virtuelle que l'on administre. |
| **IaaS** | *Infrastructure as a Service* : des ressources brutes (machine, réseau, disque). |
| **SLA** | Engagement de niveau de service, avec des conséquences contractuelles. |
| **SLO** | Objectif de niveau de service, mesuré par l'équipe. |
| **TCO** | *Total Cost of Ownership* : coût complet sur une durée, pas seulement la facture mensuelle. |
| **CAPEX** | Dépense d'investissement initiale. |
| **OPEX** | Dépense de fonctionnement récurrente. |
| **Prix d'appel** | Prix promotionnel de la première période. |
| **Prix de renouvellement** | Prix facturé après la promotion, souvent plus élevé. |
| **Engagement** | Durée minimale pendant laquelle on paie, même si on n'utilise plus. |
| **Egress** | Données qui sortent du fournisseur, souvent facturées. |
| **Élasticité** | Capacité à ajouter ou retirer des ressources rapidement. |
| **Verrouillage fournisseur** | Difficulté à changer de fournisseur sans réécrire. |
| **Conway** | L'architecture d'un système reflète la structure de l'organisation qui le construit. |

---

## 3. Partir des caractéristiques qualité

Une architecture ne se choisit pas parce qu'elle est « moderne ». Elle se
choisit parce qu'elle favorise les qualités qui comptent **pour ce projet**.

| Caractéristique | Question | Exemple de cible |
|---|---|---|
| **Performance** | Quel temps de réponse au p95 ? | [cible à mesurer] |
| **Disponibilité** | Combien de temps d'arrêt acceptable ? | [cible] |
| **Évolutivité** | Que se passe-t-il si la charge double ? | [hypothèse] |
| **Maintenabilité** | Peut-on ajouter une fonctionnalité sans tout casser ? | [revue] |
| **Testabilité** | Peut-on tester sans tout déployer ? | [tests] |
| **Sécurité** | Quelle surface d'attaque accepte-t-on ? | [07] |
| **Coût** | Quel budget mensuel et annuel ? | [budget] |
| **Simplicité** | Combien de composants à exploiter ? | [nombre] |
| **Portabilité** | Peut-on changer d'hébergeur ? | [procédure] |
| **Conformité** | Où les données peuvent-elles résider ? | [règle] |

**Règle.** Deux ou trois caractéristiques dominent. On les écrit avant de
choisir. Une architecture qui optimise tout n'optimise rien.

---

## 4. Les styles d'architecture

| Style | Idée | Forces | Limites | Quand le choisir |
|---|---|---|---|---|
| **Monolithe simple** | Un seul déploiement, souvent en couches. | simple à développer, à tester et à déployer ; peu de réseau | couplage si les frontières ne sont pas tenues ; un bug peut tout arrêter | petit projet, petite équipe, domaine simple |
| **Monolithe modulaire** | Un seul déploiement, modules internes explicites. | frontières claires, transactions locales, coût faible | demande de la discipline ; un déploiement commun | projet petit ou moyen, plusieurs domaines |
| **N-tiers** | Présentation, logique, données, parfois cache. | familier, portable, peu de réécriture | couches horizontales rigides, déploiement commun | migration d'un existant, besoin de séparation réseau |
| **Web-queue-worker** | Un front HTTP et des workers asynchrones. | découple les tâches lentes, absorbe les pics | dépend d'une file, complexité de traitement | emails, PDF, imports, traitements longs |
| **Microservices** | Plusieurs services indépendants, données par service. | déploiement indépendant, équipes autonomes, mise à l'échelle ciblée | réseau, pannes partielles, transactions distribuées, exploitation lourde | domaine complexe, plusieurs équipes, besoin réel d'indépendance |
| **Event-driven** | Les composants échangent des événements. | découplage, réactivité, extensibilité | cohérence à terme, débogage difficile, schémas d'événements | flux asynchrones, intégration de systèmes |
| **Serverless** | Fonctions ou conteneurs gérés, facturés à l'usage. | pas de serveur à administrer, élasticité | démarrage à froid, limites, coût imprévisible à fort trafic, verrouillage | charge irrégulière, petits traitements, prototypes |

**Attention.** Ces styles se mélangent. Un monolithe peut avoir un worker
asynchrone. Un service peut être serverless. On choisit par **composant**, pas
par étiquette globale.

---

## 5. Le monolithe modulaire comme point de départ

### 5.1 Pourquoi commencer simple

Martin Fowler décrit un phénomène constant : presque toutes les réussites en
microservices ont commencé par un monolithe qui a grossi, puis a été découpé ;
presque tous les systèmes conçus dès le départ en microservices ont rencontré de
sérieux problèmes. Il appelle **Microservice Premium** le coût supplémentaire
des services : déploiement automatisé, supervision, gestion des pannes,
cohérence à terme, etc.

```mermaid
flowchart LR
    A["Petit projet"] --> B["Monolithe<br/>modulaire"]
    B -->|"mesure :<br/>charge, equipe,<br/>deploiement"| C{"Un module<br/>doit-il vivre<br/>seul ?"}
    C -- non --> B
    C -- oui --> D["Extraire<br/>un service"]
    D -->|"mesure"| C
```

**Règle.** On ne paie pas la complexité d'un système distribué avant que le
produit ne l'ait méritée.

### 5.2 Tenir les frontières dans un monolithe

Un monolithe modulaire n'est pas un gros dossier fourre-tout. Il impose :

- **un module par contexte métier** (`comptes`, `materiel`, `emprunts`,
  `moderation`) ;
- **une interface publique** par module, le reste est privé ;
- **pas d'accès direct aux tables d'un autre module** ;
- **des transactions locales** à l'intérieur d'un module ;
- **des tests par module** et des tests d'intégration aux frontières ;
- **une règle de dépendance** écrite : qui peut appeler qui.

```mermaid
flowchart TD
    API["API / contrôleurs"] --> C["Module comptes"]
    API --> M["Module materiel"]
    API --> E["Module emprunts"]
    E -->|"interface publique"| M
    E -->|"interface publique"| C
    M -.->|"interdit :<br/>tables de emprunts"| E
```

**Piège.** Un monolithe modulaire devient un « distribué sans réseau » si les
modules partagent les mêmes tables et s'appellent dans tous les sens. La
frontière doit être vérifiable par une revue ou un test d'architecture.

### 5.3 Les signaux qui justifient un service

On extrait un service quand un **fait mesuré** le justifie :

| Signal | Question | Exemple |
|---|---|---|
| **Déploiement** | Un module change souvent et bloque les autres ? | facturation vs catalogue |
| **Équipe** | Une équipe veut livrer sans attendre les autres ? | équipe paiement autonome |
| **Charge** | Un module a besoin de scaler seul ? | moteur de recherche |
| **Panne** | Une panne doit être isolée ? | notifications ne doivent pas bloquer les commandes |
| **Données** | Un module a un modèle de données incompatible ? | séries temporelles, recherche |
| **Conformité** | Une partie doit être isolée ? | données de paiement |
| **Technologie** | Un module a besoin d'un autre langage ou runtime ? | calcul spécialisé |

**Si aucun signal n'est vrai, ne découpez pas.** Un service de plus, c'est un
déploiement de plus, un tableau de bord de plus, une panne de plus à gérer.

### 5.4 Le coût réel des services

| Coût | Ce que cela change |
|---|---|
| Réseau | latence, timeouts, retries, messages perdus |
| Transactions | plus de transaction locale unique ; sagas, compensation |
| Données | une base par service, jointures distribuées, duplication |
| Contrats | versionner les API et les événements |
| Observabilité | traces distribuées, corrélation, logs centralisés |
| CI/CD | pipelines par service, environnements, déploiement progressif |
| Sécurité | authentification service à service, rotation de secrets |
| Exploitation | astreinte, quotas, coûts par service |
| Organisation | une équipe par service, sinon couplage caché |

**Règle.** Un découpage qui ne réduit pas la douleur mesurée est un
investissement à perte.

---

## 6. Choisir un style : arbre de décision

```mermaid
flowchart TD
    A{"Domaine complexe<br/>et plusieurs equipes ?"} -->|"non"| B{"Besoin de taches<br/>longues ou asynchrones ?"}
    A -->|"oui"| C{"Besoin mesure<br/>de deploiements<br/>independants ?"}
    C -->|"non"| D["Monolithe<br/>modulaire"]
    C -->|"oui"| E["Services<br/>ou event-driven"]
    B -->|"non"| D
    B -->|"oui"| F["Monolithe<br/>+ worker"]
    D --> G{"Charge irreguliere<br/>ou tres faible ?"}
    G -->|"oui"| H["Envisager<br/>serverless"]
    G -->|"non"| I["serveur dédié / conteneurs /<br/>PaaS"]
```

**Lecture.** Le chemin par défaut mène au monolithe modulaire. Les autres
branches demandent une justification écrite.

---

## 7. Les modes d'hébergement

| Mode | Ce que gère le fournisseur | Ce que gère l'équipe | Forces | Limites |
|---|---|---|---|---|
| **serveur dédié** | machine, réseau, hyperviseur | OS, runtime, application, sauvegardes | simple, pas cher, contrôle | administration, pas d'élasticité automatique, point unique |
| **Serveur dédié** | matériel, réseau | OS et tout le reste | performances prévisibles | coût fixe, engagement, exploitation |
| **PaaS** | OS, runtime, déploiement, scaling de base | application, configuration, données | rapide à démarrer, peu d'exploitation | moins de contrôle, coût à l'usage, verrouillage |
| **Conteneurs managés** | orchestration, nœuds | images, manifestes, politiques | portabilité, scaling, standard | complexité, coût, courbe d'apprentissage |
| **Kubernetes** | selon l'offre | cluster, réseau, sécurité, stockage | flexibilité maximale | lourd pour un petit projet |
| **Serverless** | serveurs, scaling | fonctions, configuration, données | élasticité, coût à l'usage | démarrage à froid, limites, debugging, verrouillage |
| **Base managée** | sauvegarde, réplication, mises à jour | schéma, requêtes, droits | fiabilité, temps gagné | coût, moins de contrôle, dépendance |
| **Stockage objet** | durabilité, disponibilité | objets, droits, cycle de vie | pas cher, durable | latence, pas de système de fichiers POSIX |
| **Sur site** | tout | tout | contrôle total, conformité | coût, exploitation, capacité |

### 7.1 Comment choisir

1. **Contrainte légale** : où les données peuvent-elles être stockées ?
2. **Compétence** : qui saura exploiter le système à 2 h du matin ?
3. **Charge** : stable, en pics, imprévisible ?
4. **Budget** : fixe ou variable ? Quel est le pire mois ?
5. **Disponibilité** : que se passe-t-il si la machine tombe ?
6. **Sortie** : peut-on exporter les données et repartir ?

```mermaid
flowchart LR
    A["Besoin"] --> B{"Equipe peut<br/>administrer ?"}
    B -- non --> C["PaaS ou<br/>managé"]
    B -- oui --> D{"Charge stable<br/>et previsible ?"}
    D -- oui --> E["serveur dédié ou<br/>dedie"]
    D -- non --> F{"Pics courts<br/>et rares ?"}
    F -- oui --> G["Serverless<br/>ou autoscaling"]
    F -- non --> H["Conteneurs<br/>ou serveur dédié + scaler"]
```

---

## 8. Construire un modèle de coût

### 8.1 Le coût complet

Le prix mensuel affiché n'est pas le coût. Le **TCO** additionne :

| Catégorie | Exemples | Fixe ou variable |
|---|---|---|
| Calcul | machine, conteneur, fonction | souvent variable |
| Stockage | disque, base, objets, sauvegardes | variable |
| Réseau | egress, IP, load balancer, NAT | variable |
| Base de données | instance, stockage, IOPS, sauvegardes | variable |
| Surveillance | logs, métriques, traces | variable |
| Sécurité | certificats, coffre de secrets, WAF | variable |
| Noms de domaine | enregistrement, renouvellement, restauration | fixe |
| Licences | système, base, outil | fixe |
| Support | option payante | fixe |
| Temps humain | exploitation, astreinte, mises à jour | souvent oublié |
| Sortie | export, migration, double fonctionnement | ponctuel |

**Formules utiles.**

- Coût mensuel lissé = prix horaire × nombre d'heures du mois (souvent 730).
- Coût annuel = coût mensuel × 12 + frais ponctuels.
- TCO sur 3 ans = somme des coûts annuels + migration + support + temps.
- Coût par utilisateur = TCO ÷ nombre d'utilisateurs actifs.
- Coût d'un pic = ressources supplémentaires × durée du pic.

**Règle.** Un chiffre sans hypothèse est un chiffre inventé. Écris la source, la
date et la formule.

### 8.2 Les coûts cachés

| Coût caché | Pourquoi il surprend | Comment le maîtriser |
|---|---|---|
| **Egress** | Les données sortantes sont facturées. | Mesurer, mettre en cache, choisir un fournisseur inclusif. |
| **Sauvegardes** | Elles grandissent avec les données. | Politique de rétention et compression. |
| **Snapshots** | Ils s'accumulent sans purge. | Cycle de vie automatique. |
| **IOPS** | Les disques performants coûtent plus. | Mesurer avant d'augmenter. |
| **IPv4** | Une adresse peut être payante. | IPv6 si possible, sinon budgéter. |
| **NAT** | Le trafic traité est facturé. | Regrouper, éviter les détours. |
| **Logs** | Le stockage et l'ingestion coûtent. | Niveaux, rétention, échantillonnage. |
| **Support** | Souvent une option. | Comparer avec le coût d'une panne. |
| **Licences** | Le prix ne suit pas la machine. | Inventaire et renouvellement. |
| **Domaine** | Le renouvellement peut doubler. | Regarder la colonne renouvellement. |
| **Certificats** | Renouvellement et automatisation. | ACME quand c'est possible. |
| **Temps humain** | Le premier coût réel. | Compter les heures d'exploitation. |

### 8.3 Prix d'appel et prix de renouvellement

C'est le piège le plus courant pour un nom de domaine et pour certains
hébergements.

```mermaid
flowchart LR
    A["Prix affiché<br/>la premiere annee"] --> B{"Est-ce le prix<br/>de renouvellement ?"}
    B -- non --> C["Chercher la grille<br/>de renouvellement"]
    B -- oui --> D["Comparer sur<br/>3 ans"]
    C --> D
    D --> E["Ajouter taxes,<br/>options, sortie"]
    E --> F["Budget<br/>annuel"]
```

**Exemples de relevés, le 4 décembre 2026.** Ces valeurs servent à comprendre la
méthode, pas à figer un budget : elles changent vite et doivent être revérifiées.

| Offre | Prix affiché | Prix de renouvellement | Engagement | Source |
|---|---|---|---|---|
| Nom de domaine `.com` | 9,99 USD la première année | 16,49 USD par an | 1 an | page publique OVHcloud |
| Machine virtuelle d'entrée | à partir de 5,99 € HT par mois | prix mensuel plafond, facturation horaire | aucune durée minimale | page publique Hetzner |
| *Savings Plan* de calcul | remise jusqu'à 66 % ou 72 % | tarif fixe pendant la durée | 1 ou 3 ans, non annulable | documentation AWS |

**Lecture.** Le domaine coûte plus cher la deuxième année que la première. La
machine virtuelle a un prix plafond et peut être arrêtée, mais les ressources
arrêtées peuvent rester facturées. L'engagement de calcul baisse le prix, mais
il faut être sûr de la charge : on ne le prend pas sur un projet qui démarre.

**Ces chiffres bougent.** La méthode compte plus que la valeur : note la date du
relevé, l'extension, la devise, les taxes et les options.

### 8.4 Engagement et flexibilité

| Modèle | Prix | Engagement | Risque |
|---|---|---|---|
| **À l'usage** | plus élevé au détail | aucun | coût imprévisible si la charge explose |
| **Mensuel** | moyen | souvent aucun | changement de prix |
| **Annuel** | remisé | 12 mois | payer même si on arrête |
| **3 ans** | très remisé | 36 mois | verrouillage fort |
| **Réservation** | remisé | 1 ou 3 ans, non annulable | engagement ferme |
| **Spot / préemptible** | très bas | aucun | interruption possible |

**Exemple vérifié.** Les *Savings Plans* d'un grand fournisseur offrent une
remise pouvant atteindre 66 % (calcul flexible) ou 72 % (famille d'instances
précise), en échange d'un engagement de 1 ou 3 ans. L'engagement ne peut pas
être annulé pendant la durée. Les *Reserved Instances* ne se renouvellent pas
automatiquement : à l'expiration, on repasse au prix à l'usage.

**Règle.** On ne prend un engagement que sur une charge **stable et mesurée**.
Pour un projet qui démarre, l'absence d'engagement vaut souvent la remise
perdue.

### 8.5 Lire une grille tarifaire

Pose toujours ces questions :

1. Le prix est-il **hors taxes** ou **TTC** ?
2. Est-ce **par heure**, **par mois** ou **par an** ?
3. Y a-t-il un **prix plafond** ?
4. Que se passe-t-il si on **supprime** la ressource en cours de mois ?
5. Le **trafic sortant** est-il inclus ? Combien ?
6. Les **sauvegardes** sont-elles incluses ?
7. L'**adresse IPv4** est-elle incluse ?
8. Le **support** est-il inclus ?
9. Quel est le **prix de renouvellement** ?
10. Y a-t-il une **durée minimale** ou des **frais de sortie** ?
11. Que se passe-t-il si on **dépasse** le quota ?
12. Peut-on **exporter** les données et partir ?

**Astuce.** Fais le calcul sur **36 mois**, pas sur le premier mois. C'est là
que les promotions et les engagements se voient.

---

## 9. Exemple de budget

Le tableau se remplit avec des **relevés datés**, pas avec des souvenirs.

| Poste | Fournisseur / offre | Prix relevé | Unité | Renouvellement | Engagement | Total 36 mois |
|---|---|---|---|---|---|---|
| Calcul | [offre] | [prix] | [mois] | [prix] | [aucun/12/36] | [calcul] |
| Base | [offre] | [prix] | [mois] | [prix] | [ ] | [calcul] |
| Stockage objet | [offre] | [prix] | [Go/mois] | [prix] | [ ] | [calcul] |
| Sauvegardes | [offre] | [prix] | [Go/mois] | [prix] | [ ] | [calcul] |
| Trafic sortant | [offre] | [prix] | [Go] | [prix] | [ ] | [calcul] |
| Nom de domaine | [bureau] | [prix] | [an] | [prix] | [ ] | [calcul] |
| Certificat | [offre] | [prix] | [an] | [prix] | [ ] | [calcul] |
| Surveillance | [offre] | [prix] | [mois] | [prix] | [ ] | [calcul] |
| Support | [offre] | [prix] | [mois] | [prix] | [ ] | [calcul] |
| Temps humain | [heures] | [taux] | [mois] | [ ] | [ ] | [calcul] |
| **Total** | | | | | | **[calcul]** |

**Colonnes obligatoires.** Prix, unité, date du relevé, renouvellement,
engagement, total sur 36 mois. Sans ces colonnes, le budget n'est pas
comparable.

---

## 10. Exemple complet — le fil rouge

### 10.1 Hypothèses

| Donnée | Valeur | Source |
|---|---|---|
| Utilisateurs | quelques dizaines à quelques centaines | hypothèse |
| Requêtes | faible volume, pics le week-end | hypothèse |
| Données | photos et descriptions, volume modéré | hypothèse |
| Disponibilité attendue | pas de service critique 24/7 | hypothèse |
| Compétence | une personne qui sait administrer Linux | hypothèse |
| Budget | à définir avec le porteur du projet | hypothèse |

### 10.2 Architecture proposée

```mermaid
flowchart LR
    U["Utilisateurs"] -->|"HTTPS"| P["Reverse proxy<br/>TLS"]
    P --> API["API NestJS"]
    API --> DB[("PostgreSQL")]
    API --> OBJ[("Stockage objet<br/>photos")]
    API --> MAIL["Service email"]
    API -->|"sauvegarde"| BKP[("Sauvegarde<br/>hors machine")]
```

**Proposition, à valider par le décideur.**

- un **monolithe modulaire** NestJS, découpé en modules métier ;
- PostgreSQL sur la même machine au démarrage, ou base managée si le budget le
  permet ;
- photos dans un stockage objet, pas sur le disque de l'API ;
- sauvegarde quotidienne vers un stockage objet séparé ;
- TLS automatique via un reverse proxy ;
- domaine enregistré avec renouvellement budgété ;
- surveillance simple : disponibilité, erreurs, latence, espace disque.

**Ce qu'on refuse pour l'instant.**

| Option refusée | Raison | Quand la réévaluer |
|---|---|---|
| Microservices | pas de signal mesuré, petite équipe | si un module doit scaler ou être déployé seul |
| Kubernetes | surcoût d'exploitation | si plusieurs services et une équipe plateforme |
| Multi-région | complexité et coût | si la disponibilité ou la latence l'exigent |
| Base graphe ou vecteurs | le besoin métier ne le justifie pas | après un profil d'accès mesuré |
| Engagement 3 ans | charge non mesurée | après 6 à 12 mois de factures stables |

### 10.3 Comparaison de deux hébergements

| Critère | Option A : serveur dédié unique | Option B : PaaS + base managée |
|---|---|---|
| Mise en route | rapide | très rapide |
| Exploitation | à la charge de l'équipe | réduite |
| Sauvegardes | à organiser | souvent incluses, à vérifier |
| Montée en charge | manuelle | plus simple |
| Coût fixe | plutôt bas | plus élevé |
| Coût variable | faible | à l'usage |
| Verrouillage | faible | moyen |
| Point unique | oui | réduit |
| Convient si | budget serré, équipe technique | priorité à la disponibilité |

**Décision proposée.** Option A au démarrage, avec une **voie de sortie** vers
l'option B documentée. À valider par le décideur.

### 10.4 ADR proposé

```markdown
# ADR-0001 — Monolithe modulaire sur une machine, avec sauvegarde externe

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]
- **Décideurs** : [rôles]

## Contexte
Petite équipe, charge faible, plusieurs modules métier, budget limité,
compétence Linux disponible.

## Décision
Un seul déploiement NestJS, modules internes aux frontières explicites,
PostgreSQL, photos en stockage objet, sauvegarde quotidienne hors machine.

## Alternatives considérées
1. Microservices — coût d'exploitation et transactions distribuées non justifiés.
2. PaaS complet — plus simple mais plus cher et moins de contrôle au démarrage.
3. Kubernetes — surdimensionné pour un seul service.

## Conséquences
- **Positives** : simplicité, transactions locales, coût faible, déploiement unique.
- **Négatives** : point unique, scaling manuel, un déploiement pour tous les modules.
- **Actions** : tester la restauration, surveiller la charge, réévaluer après mesure.
```

---

## 11. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Microservices dès le premier jour | choix par mode | revenir au monolithe modulaire, mesurer |
| Modules qui partagent les tables | frontières non tenues | interface publique, schéma séparé ou règles de dépendance |
| Facture qui explose | egress, logs, NAT, sauvegardes | mesurer, alerter, rétention |
| Budget faux | prix d'appel utilisé | utiliser le prix de renouvellement |
| Engagement trop long | charge non mesurée | rester flexible au début |
| Fournisseur impossible à quitter | données non exportables | clause d'export, format ouvert, test de sortie |
| Machine unique qui tombe | pas de sauvegarde ni de reprise | sauvegarde testée, plan de reprise |
| Kubernetes pour un service | surdimensionnement | serveur dédié, PaaS ou conteneurs simples |
| Base et API sur la même machine sans sauvegarde | simplicité mal comprise | sauvegarde externe et test de restauration |
| Coût humain oublié | on ne compte que la facture | ajouter les heures d'exploitation |
| Prix horaire comparé à un prix mensuel | unités mélangées | tout ramener au mois et à l'année |
| Choisir un hébergeur sans tester la latence | aucune mesure | mesurer depuis les utilisateurs |

---

## 12. Exercice

### Énoncé

Reprends le fil rouge. Produis :

1. trois caractéristiques qualité dominantes, avec une cible ;
2. un choix d'architecture justifié (monolithe modulaire ou autre) ;
3. un diagramme de déploiement simple ;
4. un tableau de comparaison de deux hébergements ;
5. un budget sur 36 mois avec prix de renouvellement, engagement et coûts
   cachés ;
6. une liste de ce que tu refuses de faire maintenant, avec la condition de
   réévaluation ;
7. un ADR d'architecture et un ADR d'hébergement ;
8. une procédure de sortie : comment exporter les données et changer de
   fournisseur.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucun prix inventé : chaque prix est daté et lié à une source.
- [ ] Les prix sont comparés sur 36 mois, taxes et options incluses.
- [ ] Les hypothèses de charge sont écrites.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Le budget distingue fixe, variable et temps humain.

### Indice

Le piège n'est pas de choisir « le moins cher » : c'est de comparer des choses
comparables. Ramène tout au mois, puis à 36 mois. Ajoute le renouvellement du
domaine, le trafic sortant et le temps d'exploitation.

### Correction — extrait

````markdown
## Caractéristiques qualité

| Caractéristique | Cible | Mesure |
|---|---|---|
| Simplicité | un seul déploiement | revue |
| Coût | budget mensuel plafonné | facture |
| Disponibilité | reprise sous [durée] | test de restauration |

## Architecture

Monolithe modulaire NestJS, PostgreSQL, stockage objet, sauvegarde externe.
Proposé, à valider par le décideur.

## Budget 36 mois

| Poste | Prix mensuel | Renouvellement | Engagement | Total 36 mois |
|---|---|---|---|---|
| Calcul | [relevé daté] | [relevé daté] | aucun | [calcul] |
| Base | [relevé daté] | [relevé daté] | aucun | [calcul] |
| Stockage | [relevé daté] | [relevé daté] | aucun | [calcul] |
| Domaine | — | [prix/an] | 1 an | [calcul] |
| Temps humain | [heures × taux] | — | — | [calcul] |

## Ce qu'on refuse

| Option | Raison | Réévaluation |
|---|---|---|
| Microservices | pas de signal | après mesure de charge |
| Engagement 3 ans | charge inconnue | après 6 à 12 mois |
| Multi-région | coût et complexité | si disponibilité exigée |

## Sortie

- export SQL et export des objets ;
- format ouvert, pas de format propriétaire ;
- test de restauration et de migration ;
- documentation de la procédure.
````

### Ce que l'exercice apprend

Une bonne décision d'architecture est **la plus petite qui satisfait les
qualités importantes**. Un bon budget est **comparable** : même unité, même
durée, mêmes options. Le prix de renouvellement et l'engagement font partie du
coût, pas de la décoration.

---

## 13. Checklist de sortie

- [ ] Les caractéristiques qualité dominantes sont écrites avec une cible.
- [ ] Le style d'architecture est choisi et justifié.
- [ ] Le monolithe modulaire a des frontières vérifiables.
- [ ] Chaque service éventuel répond à un signal mesuré.
- [ ] Les coûts des services sont listés.
- [ ] Deux hébergements au moins sont comparés.
- [ ] Le budget couvre 36 mois, taxes et options incluses.
- [ ] Le prix de renouvellement est utilisé, pas le prix d'appel.
- [ ] L'engagement et le risque sont explicites.
- [ ] Les coûts cachés sont listés.
- [ ] Le temps humain est compté.
- [ ] La sauvegarde et la restauration sont prévues.
- [ ] La sortie et l'export sont prévus.
- [ ] Un ADR d'architecture et un ADR d'hébergement existent.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 14. Sources

- **Martin Fowler** — « Monolith First », 3 juin 2015.
  <https://martinfowler.com/bliki/MonolithFirst.html>. Pourquoi commencer par un
  monolithe et découper ensuite.
- **Martin Fowler** — « Microservice Premium », 13 mai 2015.
  <https://martinfowler.com/bliki/MicroservicePremium.html>. Le coût de
  productivité des microservices.
- **Martin Fowler** — « Microservice Trade-Offs », 1er juillet 2015.
  <https://martinfowler.com/articles/microservice-trade-offs.html>. Compromis
  entre monolithe et services.
- **Microsoft Learn** — *Architecture Styles* (Azure Architecture Center).
  <https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/>.
  N-tiers, web-queue-worker, microservices, event-driven, big data, big compute.
- **Microsoft Learn** — *Microservices Architecture Style*.
  <https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices>.
  Composants, bénéfices, défis et anti-patterns.
- **Microsoft Learn** — *Design review checklist for Cost Optimization*.
  <https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/checklist>.
  Modèle de coût, collecte des coûts, alertes, optimisation.
- **Microsoft Learn** — *Get the best rates from providers*.
  <https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/get-best-rates>.
  Modèles de facturation, engagement, remises.
- **The Twelve-Factor App** — <https://12factor.net/>. Configuration par
  environnement, processus sans état, parité dev/prod, journaux, arrêt propre.
- **AWS** — *Savings Plans User Guide*.
  <https://docs.aws.amazon.com/savingsplans/latest/userguide/what-is-savings-plans.html>.
  Engagement de 1 ou 3 ans, remises, modalités de paiement.
- **AWS** — *Reserved Instances for Amazon EC2*.
  <https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-reserved-instances.html>.
  Engagement, expiration, retour au prix à l'usage.
- **AWS** — *Data Transfer*.
  <https://aws.amazon.com/ec2/pricing/on-demand/>. Trafic entrant, sortant,
  entre zones et régions.
- **OVHcloud** — *Domain names*.
  <https://www.ovhcloud.com/en/domains/>. Prix de création, prix de
  renouvellement et frais de restauration affichés.
- **Hetzner** — *Cloud pricing*.
  <https://www.hetzner.com/cloud/prices/>. Facturation horaire, plafond mensuel,
  trafic inclus, durée minimale.
- **HashiCorp** — *Vault Documentation*.
  <https://developer.hashicorp.com/vault/docs>. Gestion des secrets et des accès.
- **Sam Newman** — *Building Microservices*, 2e édition, O'Reilly Media, 2021,
  ISBN 978-1-4920-3402-5. Découpage, communication, tests, déploiement,
  observabilité, sécurité, résilience.
- **Sam Newman** — *Monolith to Microservices*, O'Reilly Media, 2019,
  ISBN 978-1-4920-4784-1. Migration progressive, seams, strangler fig.
- **Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani** — *Software
  Architecture: The Hard Parts*, O'Reilly Media, 2021, ISBN 978-1-4920-8689-5.
  Compromis de découpage, propriété des données, workflows.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [07 — Sécurité dès la conception : STRIDE, OWASP Top 10, ASVS, données personnelles, secrets](07-securite-des-la-conception.md) · **Étape suivante :** [09 — Organisation : agile, découpage, estimation, stratégie de tests, définition de « terminé »](09-organisation-tests.md)
<!-- parcours-nav-footer:end -->
