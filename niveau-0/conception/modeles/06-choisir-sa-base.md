# Dossier « Choisir sa base » — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [03, 04, 05]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : contexte, données, profils d'accès, exigences,
  familles candidates, grille, décision, architecture, exploitation.
- Un chiffre de volume est une **hypothèse** tant qu'il n'est pas mesuré.
- Supprime les crochets `[...]` et les lignes d'aide.
- Aucun nom de ville ni de pays dans les exemples.
- Les choix sont marqués « proposé, à valider par le décideur ».

---

## 1. Contexte et contraintes

| Élément | Contenu |
|---|---|
| Projet | [nom] |
| Domaine | [domaine] |
| Taille de l'équipe | [nombre ou rôle] |
| Compétences disponibles | [SQL / NoSQL / ops] |
| Budget d'exploitation | [hypothèse] |
| Hébergement prévu | [local / cloud / serveur dédié] |
| Contraintes légales | [données personnelles, rétention] |
| Date | [AAAA-MM-JJ] |

---

## 2. Inventaire des données

| Donnée | Description | Liens avec d'autres données | Sensible ? |
|---|---|---|---|
| [donnée] | [description] | [liens] | [oui / non] |
| [donnée] | [ ] | [ ] | [ ] |
| [donnée] | [ ] | [ ] | [ ] |

### Règles de gestion liées

| Donnée | Règle | Contrainte attendue | Source |
|---|---|---|---|
| [donnée] | [RG-xx] | [unicité / transaction / autre] | [03] |
| [ ] | [ ] | [ ] | [ ] |

---

## 3. Profils d'accès

| Jeu de données | Lecture dominante | Écriture dominante | Requêtes principales | Fréquence |
|---|---|---|---|---|
| [données] | [par id / plage / jointure / texte / graphe / vecteur] | [unitaire / lot / ajout seul] | [requêtes] | [ordre de grandeur] |
| [ ] | [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

### Requêtes critiques

| ID | Requête | Données lues | Filtre | Tri | Cible de latence |
|---|---|---|---|---|---|
| Q-01 | [description] | [données] | [filtre] | [tri] | [hypothèse] |
| Q-02 | [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 4. Exigences

| ID | Exigence | Cible | Mesure | Priorité |
|---|---|---|---|---|
| E-01 | Transaction multi-entités | [oui / non, lesquelles] | [test] | [Must] |
| E-02 | Cohérence | [forte / à terme] | [test] | [ ] |
| E-03 | Latence | [p95 cible] | [mesure] | [ ] |
| E-04 | Débit | [écritures/s, lectures/s] | [mesure] | [ ] |
| E-05 | Volume | [ordre de grandeur] | [mesure] | [ ] |
| E-06 | Rétention | [durée] | [politique] | [ ] |
| E-07 | Sauvegarde | [RPO / RTO] | [test de restauration] | [ ] |
| E-08 | Recherche | [texte / vecteur / geo] | [test] | [ ] |
| E-09 | Coût | [budget] | [facture] | [ ] |

**Rappel.** Une exigence sans cible mesurable est un souhait. Les cibles sont
des hypothèses jusqu'à la mesure.

---

## 5. Familles candidates

Coche les familles que tu veux évaluer, puis remplis la grille.

| Famille | Candidate ? | Pourquoi | Contre |
|---|---|---|---|
| Relationnelle | [oui / non] | [raison] | [limite] |
| Document | [oui / non] | [ ] | [ ] |
| Clé-valeur | [oui / non] | [ ] | [ ] |
| Colonnes | [oui / non] | [ ] | [ ] |
| Graphe | [oui / non] | [ ] | [ ] |
| Séries temporelles | [oui / non] | [ ] | [ ] |
| Vecteurs | [oui / non] | [ ] | [ ] |

### Produits envisagés

| Famille | Produit | Version | Licence | Justification |
|---|---|---|---|---|
| [famille] | [produit] | [version] | [licence] | [raison] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 6. Grille de décision

### 6.1 Critères et poids

| Critère | Question | Poids | Justification du poids |
|---|---|---:|---|
| Adéquation au modèle | [question] | [ ] | [ ] |
| Requêtes | [ ] | [ ] | [ ] |
| Transactions | [ ] | [ ] | [ ] |
| Montée en charge | [ ] | [ ] | [ ] |
| Latence | [ ] | [ ] | [ ] |
| Exploitation | [ ] | [ ] | [ ] |
| Compétences | [ ] | [ ] | [ ] |
| Coût | [ ] | [ ] | [ ] |
| Écosystème | [ ] | [ ] | [ ] |
| Sortie / migration | [ ] | [ ] | [ ] |

### 6.2 Notation

Barème proposé : 1 = mauvais, 3 = correct, 5 = excellent.

| Critère | Poids | [Famille 1] | [Famille 2] | [Famille 3] |
|---|---:|---:|---:|---:|
| Adéquation au modèle | [ ] | [ ] | [ ] | [ ] |
| Requêtes | [ ] | [ ] | [ ] | [ ] |
| Transactions | [ ] | [ ] | [ ] | [ ] |
| Montée en charge | [ ] | [ ] | [ ] | [ ] |
| Latence | [ ] | [ ] | [ ] | [ ] |
| Exploitation | [ ] | [ ] | [ ] | [ ] |
| Compétences | [ ] | [ ] | [ ] | [ ] |
| Coût | [ ] | [ ] | [ ] | [ ] |
| Écosystème | [ ] | [ ] | [ ] | [ ] |
| Sortie | [ ] | [ ] | [ ] | [ ] |
| **Total pondéré** | | [ ] | [ ] | [ ] |

### 6.3 Critères éliminatoires

| Critère éliminatoire | Vérifié pour [famille 1] | Vérifié pour [famille 2] | Vérifié pour [famille 3] |
|---|---|---|---|
| Transaction multi-entités si nécessaire | [oui / non] | [ ] | [ ] |
| Contrainte d'unicité si nécessaire | [ ] | [ ] | [ ] |
| Sauvegarde et restauration éprouvées | [ ] | [ ] | [ ] |
| Compétence ou temps d'apprentissage | [ ] | [ ] | [ ] |

Un score élevé ne compense pas un critère éliminatoire manqué.

---

## 7. Décision proposée

| Jeu de données | Famille et produit | Rôle | Justification | Statut |
|---|---|---|---|---|
| [données] | [famille / produit] | [vérité / cache / recherche] | [profil d'accès] | proposé, à valider par le décideur |
| [ ] | [ ] | [ ] | [ ] | [ ] |

### Source de vérité

| Donnée | Source de vérité | Copies / projections | Synchronisation |
|---|---|---|---|
| [donnée] | [base] | [cache / index] | [stratégie] |
| [ ] | [ ] | [ ] | [ ] |

### Ce qu'on refuse

| Option refusée | Raison | Quand la réévaluer |
|---|---|---|
| [base] | [raison] | [condition de mesure] |
| [ ] | [ ] | [ ] |

---

## 8. Architecture de données cible

```mermaid
flowchart LR
    API["[API]"] --> MAIN[(" [Base principale] ")]
    API --> CACHE[(" [Cache] ")]
    MAIN --> EXT["[Extension / index]"]
    API -.->|"[si mesure]"| SPECIAL[(" [Base specialisee] ")]
```

### Flux de données

| Flux | Source | Destination | Mode | Fréquence | Perte tolérée ? |
|---|---|---|---|---|---|
| [flux] | [source] | [destination] | [sync / async] | [fréquence] | [oui / non] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 9. Exploitation

| Sujet | Décision | Responsable | Test / preuve |
|---|---|---|---|
| Sauvegarde | [fréquence, lieu] | [rôle] | [test de restauration] |
| Restauration | [RTO] | [ ] | [date du dernier test] |
| Supervision | [métriques] | [ ] | [tableau de bord] |
| Montée de version | [procédure] | [ ] | [répétition] |
| Chiffrement | [au repos / en transit] | [ ] | [configuration] |
| Accès | [rôles] | [ ] | [revue] |
| Coût | [budget] | [ ] | [suivi] |
| Migration / sortie | [export] | [ ] | [test] |

**Rappel.** Une sauvegarde non restaurée n'est pas une sauvegarde prouvée.

---

## 10. Risques

| ID | Risque | Probabilité | Impact | Mitigation | Statut |
|---|---|---|---|---|---|
| R-01 | [risque] | [faible / moyen / élevé] | [faible / moyen / élevé] | [action] | [ouvert] |
| R-02 | [ ] | [ ] | [ ] | [ ] | [ ] |

### Hypothèses à mesurer

| ID | Hypothèse | Comment la mesurer | Date prévue |
|---|---|---|---|
| H-01 | [hypothèse] | [méthode] | [date] |
| H-02 | [ ] | [ ] | [ ] |

---

## 11. ADR lié

| ADR | Titre | Statut | Lien |
|---|---|---|---|
| [0001] | [choix de base] | [proposé] | [chemin] |

---

## 12. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 13. Checklist de sortie

- [ ] Chaque jeu de données a un profil d'accès écrit.
- [ ] Les volumes sont marqués comme hypothèses.
- [ ] Les besoins de transaction et de cohérence sont explicites.
- [ ] Chaque famille candidate est évaluée avec les mêmes critères.
- [ ] Les poids sont justifiés.
- [ ] Les critères éliminatoires sont vérifiés.
- [ ] La décision par jeu de données est écrite et justifiée.
- [ ] Une seule source de vérité est désignée par donnée.
- [ ] L'ajout d'une seconde base est justifié par un profil d'accès.
- [ ] La sauvegarde, la restauration et la supervision sont prévues.
- [ ] La migration et la sortie sont envisagées.
- [ ] La décision est marquée « proposé, à valider par le décideur ».
- [ ] Un ADR est prévu pour la décision structurante.
- [ ] Aucun nom de ville ni de pays n'apparaît.
