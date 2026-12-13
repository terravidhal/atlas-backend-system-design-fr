# Cahier des charges — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [étude préalable]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis chaque section. Supprime les crochets `[...]`.
- Chaque exigence a un identifiant stable : `F-xx`, `RG-xx`, `NF-xx`, `C-xx`, `US-xx`,
  `AC-xx`.
- Si une cible n'est pas encore mesurée, écris `[à définir]`. N'invente pas de chiffre.
- Aucun nom de ville ni de pays dans les exemples.
- Ne présente jamais une décision comme déjà prise : écris « proposé, à valider par le décideur ».

---

## 1. Contexte et périmètre

| Élément | Contenu |
|---|---|
| Problème | [résumé de l'étude préalable] |
| Objectif | [résultat attendu] |
| Utilisateurs | [acteurs principaux] |
| Périmètre inclus | [ce que le système fait] |
| Hors périmètre | [ce que le système ne fait pas] |
| Contraintes majeures | [temps, budget, droit, hébergement] |

---

## 2. Acteurs et droits

| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| [acteur 1] | [cas d'usage] | [droits] | [interdits] |
| [acteur 2] | [cas d'usage] | [droits] | [interdits] |
| [acteur 3] | [cas d'usage] | [droits] | [interdits] |

---

## 3. Exigences fonctionnelles

| ID | Exigence | Acteur | Règle | Priorité | Critère d'acceptation |
|---|---|---|---|---|---|
| F-01 | [action attendue] | [acteur] | [condition] | [Must / Should / Could / Won't] | [AC-xx] |
| F-02 | [action attendue] | [acteur] | [condition] | [ ] | [AC-xx] |
| F-03 | [action attendue] | [acteur] | [condition] | [ ] | [AC-xx] |

**Rappel.** Une exigence doit être testable. Si tu ne peux pas écrire un test, réécris-la.

---

## 4. Règles de gestion

| ID | Règle de gestion | Justification | Protection prévue | Test prévu |
|---|---|---|---|---|
| RG-01 | [règle en français simple] | [pourquoi] | [contrainte / code / trigger] | [test] |
| RG-02 | [règle en français simple] | [pourquoi] | [ ] | [ ] |
| RG-03 | [règle en français simple] | [pourquoi] | [ ] | [ ] |

---

## 5. Exigences non fonctionnelles

| ID | Exigence | Cible | Mesure | Priorité | Justification |
|---|---|---|---|---|---|
| NF-01 | [performance] | [à définir] | [test de charge] | [ ] | [ ] |
| NF-02 | [disponibilité] | [à définir] | [supervision] | [ ] | [ ] |
| NF-03 | [sécurité] | [contrôle attendu] | [revue / test] | [ ] | [ ] |
| NF-04 | [maintenabilité] | [modules, tests] | [revue / CI] | [ ] | [ ] |
| NF-05 | [accessibilité / compatibilité] | [cible] | [test manuel / outil] | [ ] | [ ] |

**Aucune cible numérique n'est inventée.** Les valeurs `[à définir]` seront fixées après
mesure, avec toi.

---

## 6. Exigences techniques

| ID | Exigence technique | Critère de vérification | Priorité |
|---|---|---|---|
| T-01 | [exigence technique] | [test / revue / linter] | [ ] |
| T-02 | [exigence technique] | [ ] | [ ] |
| T-03 | [exigence technique] | [ ] | [ ] |

**Rappel.** Une exigence technique décrit un résultat vérifiable. Une contrainte limite les
choix. Ne mélange pas les deux.

---

## 7. Contraintes

| ID | Contrainte | Type | Conséquence |
|---|---|---|---|
| 01 | [contrainte technique] | technique | [conséquence] |
| 02 | [contrainte légale] | légale | [conséquence] |
| 03 | [contrainte économique] | économique | [conséquence] |
| 04 | [contrainte opérationnelle] | opérationnelle | [conséquence] |
| 05 | [contrainte de planning] | planning | [conséquence] |

---

## 8. User stories

| ID | User story | Acteur | Priorité | Story liée à |
|---|---|---|---|---|
| US-01 | En tant que [acteur], je veux [action], afin de [bénéfice]. | [acteur] | [ ] | [F-xx] |
| US-02 | En tant que [acteur], je veux [action], afin de [bénéfice]. | [acteur] | [ ] | [F-xx] |
| US-03 | En tant que [acteur], je veux [action], afin de [bénéfice]. | [acteur] | [ ] | [F-xx] |

### Contrôle INVEST

| Story | Independent | Negotiable | Valuable | Estimable | Small | Testable |
|---|---|---|---|---|---|---|
| US-01 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| US-02 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| US-03 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 9. Critères d'acceptation

```gherkin
Feature: [nom de la fonctionnalité]
  Scenario: [cas heureux]
    Given [contexte initial]
    And [autre condition]
    When [action]
    Then [résultat observable]
    And [autre résultat observable]

  Scenario: [cas d'erreur]
    Given [contexte]
    When [action invalide]
    Then [refus attendu]
    And [message ou effet observable]
```

| ID | Story | Scénario | Résultat attendu | Niveau de test |
|---|---|---|---|---|
| AC-01 | US-01 | [cas heureux] | [résultat] | [unitaire / e2e / manuel] |
| AC-02 | US-01 | [cas d'erreur] | [refus] | [ ] |
| AC-03 | US-02 | [cas heureux] | [résultat] | [ ] |

---

## 10. Priorisation MoSCoW

| Niveau | Éléments | Justification |
|---|---|---|
| Must | [ ] | [ ] |
| Should | [ ] | [ ] |
| Could | [ ] | [ ] |
| Won't this time | [ ] | [ ] |

**La priorisation est une proposition, à valider par le décideur.**

---

## 11. Matrice de traçabilité

| Besoin (01) | Exigence | User story | Critère d'acceptation | Test |
|---|---|---|---|---|
| [besoin] | [F-xx] | [US-xx] | [AC-xx] | [test] |
| [besoin] | [F-xx] | [US-xx] | [AC-xx] | [test] |
| [besoin] | [NF-xx] | — | [AC-xx] | [test] |

**Vérifie les trous :** besoin sans exigence, exigence sans test, test sans besoin.

---

## 12. Hypothèses et questions ouvertes

### Hypothèses

| ID | Hypothèse | Impact si elle est fausse | Comment la vérifier |
|---|---|---|---|
| H-01 | [hypothèse] | [impact] | [méthode] |
| H-02 | [hypothèse] | [impact] | [méthode] |

### Questions ouvertes

| ID | Question | À qui | Échéance |
|---|---|---|---|
| Q-01 | [question] | [personne / rôle] | [date] |
| Q-02 | [question] | [personne / rôle] | [date] |

---

## 13. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien vérifié. Voir
`SOURCES.md`.

---

## 14. Checklist de sortie

- [ ] Le contexte et le périmètre sont écrits.
- [ ] Chaque acteur a des droits et des interdits.
- [ ] Chaque exigence fonctionnelle a un identifiant et une priorité.
- [ ] Chaque règle de gestion est écrite en français simple.
- [ ] Chaque exigence non fonctionnelle a une cible et une mesure.
- [ ] Les cibles non mesurées sont marquées `[à définir]`.
- [ ] Chaque exigence technique a un identifiant `T-xx` et un critère de vérification.
- [ ] Chaque contrainte est classée.
- [ ] Chaque user story suit le format « En tant que… je veux… afin de… ».
- [ ] Chaque user story passe le contrôle INVEST.
- [ ] Chaque story a au moins un critère d'acceptation observable.
- [ ] La priorisation MoSCoW est remplie et justifiée.
- [ ] La matrice de traçabilité est complète.
- [ ] Les décisions sont marquées « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît dans les exemples.
