# Dossier « Organisation, découpage, estimation et tests » — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [02, 07]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : méthode, backlog, estimation, tests, DoD, rituels.
- Supprime les crochets `[...]`.
- Aucun nom de ville ni de pays dans les exemples.
- Les estimations sont des fourchettes, pas des promesses.
- Les choix sont marqués « proposé, à valider par le décideur ».

---

## 1. Contexte et méthode

| Élément | Contenu |
|---|---|
| Projet | [nom] |
| Taille de l'équipe | [nombre ou rôles] |
| Disponibilité | [heures par semaine] |
| Méthode proposée | [Scrum allégé / Kanban / flux simple] |
| Itération | [durée] |
| Outil de suivi | [tableau / issue tracker] |
| Date | [AAAA-MM-JJ] |

### Pourquoi cette méthode

[Deux ou trois phrases : nature du travail, fréquence des interruptions, besoin
de retour, taille de l'équipe.]

### Ce qu'on ne fait pas

| Pratique écartée | Raison |
|---|---|
| [rituel] | [pas de décision produite] |
| [métrique] | [mauvaise incitation] |

---

## 2. Backlog

### 2.1 Épopées

| ID | Épopée | Valeur attendue | Priorité |
|---|---|---|---|
| E-01 | [épopée] | [valeur] | [Must] |
| E-02 | [ ] | [ ] | [ ] |
| E-03 | [ ] | [ ] | [ ] |

### 2.2 Stories

| ID | Story | Épopée | Valeur | Priorité | Estimation |
|---|---|---|---|---|---|
| S-01 | En tant que [acteur], je veux [action], afin de [valeur] | [E-01] | [valeur] | [Must] | [fourchette] |
| S-02 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-03 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-04 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-05 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-06 | [ ] | [ ] | [ ] | [ ] | [ ] |

### 2.3 Critères d'acceptation

#### S-01 — [titre]

```text
Étant donné [contexte],
quand [action],
alors [résultat attendu].

Étant donné [contexte d'erreur],
quand [action],
alors [erreur attendue].
```

#### S-02 — [titre]

```text
Étant donné [contexte],
quand [action],
alors [résultat attendu].
```

### 2.4 INVEST

| Story | Indépendante | Négociable | Utile | Estimable | Petite | Testable |
|---|---|---|---|---|---|---|
| S-01 | [oui/non] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-02 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-03 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 2.5 Tranches verticales

| Story | Route | Service | Donnée | Test | Valeur visible |
|---|---|---|---|---|---|
| S-01 | [route] | [service] | [table] | [test] | [valeur] |
| S-02 | [ ] | [ ] | [ ] | [ ] | [ ] |

---

## 3. Estimation

### 3.1 Références

| Story de référence | Points | Pourquoi |
|---|---|---|
| [story simple] | 1 | [critère] |
| [story moyenne] | 3 | [critère] |
| [story complexe] | 8 | [critère] |

### 3.2 Estimations

| Story | Optimiste | Probable | Pessimiste | Formule | Fourchette retenue |
|---|---|---|---|---|---|
| S-01 | [ ] | [ ] | [ ] | [(O + 4P + Pe) ÷ 6] | [ ] |
| S-02 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-03 | [ ] | [ ] | [ ] | [ ] | [ ] |

### 3.3 Hypothèses et incertitudes

| ID | Hypothèse | Impact si fausse | Spike prévu |
|---|---|---|---|
| H-01 | [ ] | [ ] | [oui/non] |
| H-02 | [ ] | [ ] | [ ] |

### 3.4 Capacité de l'itération

| Élément | Valeur |
|---|---|
| Jours disponibles | [ ] |
| Réunions et support | [ ] |
| Congés | [ ] |
| Capacité nette | [ ] |
| Engagement proposé | [ ] |

**Rappel.** La vélocité sert à planifier, pas à juger les personnes.

---

## 4. Stratégie de tests

### 4.1 Niveaux

| Niveau | Ce qu'on teste | Outil | Commande | Fréquence |
|---|---|---|---|---|
| Unitaire | [règles] | [Jest/Vitest] | `npm test` | chaque push |
| Intégration | [repository + base] | [Testcontainers] | `npm run test:integration` | chaque push |
| Contrat | [OpenAPI] | [linter] | `npm run lint:api` | chaque push |
| E2E API | [routes] | [supertest] | `npm run test:e2e` | chaque push |
| Sécurité | [accès, rôles] | [tests] | [commande] | chaque push |
| Charge | [lecture/écriture] | [k6] | `k6 run ...` | avant mise en service |
| Interface | [parcours] | [outil] | [commande] | si interface |

### 4.2 Ce qu'on teste par risque

| Risque | Zone | Niveau de test | Justification |
|---|---|---|---|
| Élevé | [paiement / droits / suppression] | [unitaire + intégration + e2e] | [impact] |
| Moyen | [création] | [unitaire + e2e] | [impact] |
| Faible | [liste] | [unitaire] | [impact] |

### 4.3 Cas négatifs

| ID | Cas | Résultat attendu | Niveau |
|---|---|---|---|
| N-01 | sans jeton | 401 | e2e |
| N-02 | rôle insuffisant | 403 | e2e |
| N-03 | objet d'un autre | 403 ou 404 | e2e |
| N-04 | corps invalide | 400 | e2e |
| N-05 | doublon | 409 | intégration |
| N-06 | conflit de dates | 409 | e2e |
| N-07 | fichier trop lourd | 413 ou 400 | e2e |
| N-08 | erreur interne | 500 sans détail | e2e |

### 4.4 Données de test

| Type | Source | Nettoyage |
|---|---|---|
| Base de test | [conteneur / base dédiée] | [reset par test] |
| Fichiers | [fixtures] | [suppression] |
| Comptes | [jeu de données] | [recréation] |
| Secrets | [valeurs factices] | jamais de vrai secret |

### 4.5 Tests fragiles

| Test | Symptôme | Décision | Ticket |
|---|---|---|---|
| [test] | [échec intermittent] | [corriger / retirer] | [lien] |
| [ ] | [ ] | [ ] | [ ] |

---

## 5. Definition of Ready

- [ ] L'acteur et la valeur sont clairs.
- [ ] Les critères d'acceptation existent.
- [ ] Les dépendances sont identifiées.
- [ ] Les questions bloquantes sont levées.
- [ ] La story tient dans l'itération.
- [ ] Le contrat ou la maquette est disponible si nécessaire.

---

## 6. Definition of Done

```markdown
# Definition of Done — [projet]

Une story est terminée quand :

## Code
- [ ] Le code est relu.
- [ ] Le style du projet est respecté.
- [ ] Aucun secret n'est ajouté au dépôt.
- [ ] Aucune dépendance inutile n'est ajoutée.

## Tests
- [ ] Les tests unitaires couvrent la règle métier.
- [ ] Les tests d'intégration couvrent la base si nécessaire.
- [ ] Les tests e2e couvrent le cas heureux et un cas d'erreur.
- [ ] Les tests passent en local et en CI.
- [ ] Aucun test ignoré sans ticket.

## Contrat et données
- [ ] Le contrat OpenAPI est à jour.
- [ ] La migration est versionnée et réversible.
- [ ] Les index nécessaires existent.

## Sécurité
- [ ] L'autorisation est testée, y compris en négatif.
- [ ] Les entrées sont validées.
- [ ] Les erreurs ne révèlent pas de détail interne.
- [ ] Aucune vulnérabilité critique connue dans les dépendances.

## Exploitation
- [ ] Les logs utiles sont ajoutés, sans donnée sensible.
- [ ] Les métriques ou alertes nécessaires existent.
- [ ] La configuration est documentée.
- [ ] La sauvegarde ou la reprise est vérifiée si nécessaire.

## Produit
- [ ] Les critères d'acceptation sont démontrés.
- [ ] La documentation est mise à jour si nécessaire.
- [ ] La story est déployable sans travail manuel caché.
```

### Ce qui n'est pas dans la DoD

| Élément | Pourquoi |
|---|---|
| [tâche] | [spécifique à une story, donc critère d'acceptation] |
| [tâche] | [pas vérifiable] |

---

## 7. Rituels

| Rituel | Quand | Durée | Sortie attendue |
|---|---|---|---|
| Raffinage | [fréquence] | [durée] | stories prêtes |
| Planification | [fréquence] | [durée] | objectif et engagement |
| Daily | [fréquence] | [durée] | obstacles |
| Revue | [fréquence] | [durée] | retour |
| Rétrospective | [fréquence] | [durée] | actions |
| Revue de code | [déclencheur] | [durée] | merge ou corrections |

### Actions de rétrospective

| ID | Action | Responsable | Échéance | Vérification |
|---|---|---|---|---|
| A-01 | [ ] | [ ] | [ ] | [ ] |
| A-02 | [ ] | [ ] | [ ] | [ ] |
| A-03 | [ ] | [ ] | [ ] | [ ] |

---

## 8. Indicateurs

| Indicateur | Définition | Usage | Seuil d'alerte |
|---|---|---|---|
| Lead time | demande → livraison | trouver les attentes | [ ] |
| Cycle time | début → fin | trouver les blocages | [ ] |
| Débit | éléments terminés par période | tendance | [ ] |
| WIP | travail en cours | limiter | [ ] |
| Défauts échappés | bugs après livraison | qualité | [ ] |
| Tests fragiles | échecs intermittents | confiance | [ ] |

**Rappel.** Un indicateur sert à poser une question, pas à classer des
personnes.

---

## 9. Risques et dépendances

| ID | Risque / dépendance | Impact | Mitigation | Statut |
|---|---|---|---|---|
| R-01 | [ ] | [ ] | [ ] | [ouvert] |
| R-02 | [ ] | [ ] | [ ] | [ ] |
| R-03 | [ ] | [ ] | [ ] | [ ] |

---

## 10. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [Agile Manifesto] | [URL] | [valeurs] |
| [Scrum Guide 2020] | [URL] | [DoD, incrément] |
| [User Stories Applied] | [URL] | [stories] |
| [INVEST] | [URL] | [qualité des stories] |
| [Test Pyramid] | [URL] | [stratégie] |
| [ISO/IEC/IEEE 29119] | [URL] | [processus de test] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 11. Checklist de sortie

- [ ] La méthode est choisie et justifiée.
- [ ] Les épopées et stories sont écrites avec une valeur.
- [ ] Chaque story a des critères d'acceptation.
- [ ] Chaque story est une tranche verticale.
- [ ] Les stories respectent INVEST.
- [ ] Les estimations sont relatives et en fourchette.
- [ ] La capacité de l'itération est calculée.
- [ ] La stratégie de tests couvre plusieurs niveaux.
- [ ] Les cas négatifs sont listés.
- [ ] Les tests fragiles sont traités.
- [ ] La Definition of Ready existe.
- [ ] La Definition of Done est courte et vérifiable.
- [ ] Les rituels produisent une décision ou un artefact.
- [ ] Les indicateurs ont un usage défini.
- [ ] Les actions de rétrospective ont un responsable et une échéance.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
