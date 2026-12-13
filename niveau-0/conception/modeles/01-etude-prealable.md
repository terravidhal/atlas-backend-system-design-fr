# Étude préalable — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis chaque section. Supprime les crochets `[...]` et les lignes d'aide.
- Si une information manque, écris « à vérifier » ou « hypothèse ». N'invente rien.
- Ne mets aucun nom de ville ni de pays dans les exemples.
- Ne présente jamais une décision comme déjà prise : écris « proposé, à valider par le décideur ».

---

## 1. Fiche de cadrage

| Élément | Contenu |
|---|---|
| Commanditaire | [qui demande le projet, qui décide] |
| Problème | [ce qui pose difficulté aujourd'hui, en trois phrases maximum] |
| Résultat attendu | [ce qui sera différent si le projet réussit] |
| Critère de succès | [comportement observable, sans chiffre inventé] |
| Contraintes connues | [temps, budget, compétences, matériel, droit] |
| Périmètre inclus | [ce que le projet fait] |
| Hors périmètre | [ce que le projet ne fait pas] |

**Le problème est-il écrit sans nommer une technologie ?** [oui / non, à corriger]

---

## 2. Besoin et acteurs

### 2.1 Acteurs

| Acteur | Ce qu'il veut faire | Droits | Interdits | Fréquence |
|---|---|---|---|---|
| [acteur 1] | [cas d'usage] | [droits] | [interdits] | [fréquence] |
| [acteur 2] | [cas d'usage] | [droits] | [interdits] | [fréquence] |
| [acteur 3] | [cas d'usage] | [droits] | [interdits] | [fréquence] |

### 2.2 Cas d'usage principaux

| ID | Cas d'usage | Acteur | Résultat attendu |
|---|---|---|---|
| UC-01 | [action] | [acteur] | [résultat observable] |
| UC-02 | [action] | [acteur] | [résultat observable] |
| UC-03 | [action] | [acteur] | [résultat observable] |

### 2.3 Règles métier connues

| ID | Règle | Pourquoi elle existe |
|---|---|---|
| RB-01 | [règle en français simple] | [justification] |
| RB-02 | [règle en français simple] | [justification] |
| RB-03 | [règle en français simple] | [justification] |

---

## 3. Existant

| Élément | Constat | Preuve |
|---|---|---|
| Processus actuel | [comment on fait aujourd'hui] | [document, entretien, capture anonymisée] |
| Outils | [messagerie, tableur, papier, mémoire] | [preuve] |
| Données déjà présentes | [noms, contacts, dates, photos] | [preuve] |
| Irritant 1 | [problème concret] | [preuve] |
| Irritant 2 | [problème concret] | [preuve] |
| Coût actuel | [temps perdu, erreurs, doublons] | [à mesurer / source] |
| Contournements | [ce que les gens font déjà pour compenser] | [preuve] |

**Chaque irritant a-t-il une preuve ?** [oui / non, à compléter]

---

## 4. Concurrents et alternatives

### 4.1 Options étudiées

| Option | Type | Forces | Faiblesses | Coût | Verdict provisoire |
|---|---|---|---|---|---|
| Ne rien faire | statu quo | [forces] | [faiblesses] | [coût] | [verdict] |
| [service existant] | utiliser | [forces] | [faiblesses] | [coût] | [verdict] |
| [outil à adapter] | adapter | [forces] | [faiblesses] | [coût] | [verdict] |
| Construire | construire | [forces] | [faiblesses] | [coût] | [verdict] |

### 4.2 Critères de comparaison

| Critère | Question | Option 1 | Option 2 | Option 3 |
|---|---|---|---|---|
| Couverture du besoin | quels cas d'usage sont couverts ? | [ ] | [ ] | [ ] |
| Coût | abonnement, hébergement, maintenance | [ ] | [ ] | [ ] |
| Données | où vont les données, peut-on les exporter ? | [ ] | [ ] | [ ] |
| Contrôle | peut-on adapter les règles ? | [ ] | [ ] | [ ] |
| Dépendance | que se passe-t-il si le fournisseur ferme ? | [ ] | [ ] | [ ] |
| Complexité | temps d'apprentissage et de maintenance | [ ] | [ ] | [ ] |
| Conformité | règles de données personnelles respectées ? | [ ] | [ ] | [ ] |

**Aucun texte, écran ou code d'un concurrent n'est recopié.** [à vérifier]

---

## 5. Faisabilité

| Famille | Question | Réponse | Preuve ou hypothèse | Statut |
|---|---|---|---|---|
| Technique | a-t-on les compétences, les outils, le matériel ? | [réponse] | [preuve / hypothèse] | [vérifié / hypothèse] |
| Économique | peut-on payer l'hébergement, les outils, le temps ? | [réponse] | [devis / budget / à chiffrer] | [vérifié / hypothèse] |
| Légale et réglementaire | quelles données, quelles obligations, quels contrats ? | [réponse] | [texte / avis / à vérifier] | [vérifié / hypothèse] |
| Opérationnelle | qui modère, qui maintient, qui répond ? | [réponse] | [rôle / procédure] | [vérifié / hypothèse] |
| Planning | peut-on livrer une première version utile à temps ? | [réponse] | [découpage] | [vérifié / hypothèse] |

**Aucun budget ni aucune durée inventés.** [à vérifier]

---

## 6. Risques

### 6.1 Échelles

| Échelle | Valeurs |
|---|---|
| Probabilité | faible / moyenne / forte |
| Impact | faible / moyen / fort / très fort |
| Priorité | [règle de calcul choisie] |

### 6.2 Registre

| ID | Risque | Cause | Effet | Probabilité | Impact | Traitement | Responsable | Date de suivi |
|---|---|---|---|---|---|---|---|---|
| R-01 | [risque] | [cause] | [effet] | [ ] | [ ] | [éviter / réduire / transférer / accepter] | [ ] | [ ] |
| R-02 | [risque] | [cause] | [effet] | [ ] | [ ] | [ ] | [ ] | [ ] |
| R-03 | [risque] | [cause] | [effet] | [ ] | [ ] | [ ] | [ ] | [ ] |

**Chaque risque a-t-il un responsable et une date de suivi ?** [oui / non, à compléter]

---

## 7. Recommandation

| Élément | Contenu |
|---|---|
| Date | [AAAA-MM-JJ] |
| Auteur | [nom] |
| Recommandation | [GO / NO GO / POC] |
| Justification | [trois à cinq phrases, liées aux sections précédentes] |
| Conditions | [ce qui doit être vrai pour continuer] |
| Prochaine étape | [cahier des charges / arrêt / POC] |
| Statut | proposé, à valider par le décideur |

### Ce qui pourrait faire changer la recommandation

- [condition 1] ;
- [condition 2] ;
- [condition 3].

---

## 8. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien vérifié. Voir
`SOURCES.md`.

---

## 9. Checklist de sortie

- [ ] Le problème est écrit sans nommer une technologie.
- [ ] Les acteurs et leurs droits sont listés.
- [ ] L'existant a au moins une preuve par irritant.
- [ ] Trois alternatives sont comparées, dont « ne rien faire ».
- [ ] Les cinq familles de faisabilité sont abordées.
- [ ] Chaque « oui » a une preuve ou est marqué « hypothèse ».
- [ ] Le registre contient au moins trois risques avec un traitement.
- [ ] La recommandation est GO, NO GO ou POC, avec des conditions.
- [ ] La mention « proposé, à valider par le décideur » est présente.
- [ ] Aucun chiffre n'est présenté comme un fait sans source ou mesure.
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
