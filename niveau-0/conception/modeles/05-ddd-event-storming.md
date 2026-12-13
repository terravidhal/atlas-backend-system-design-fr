# Dossier de modélisation métier — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [02, 03, 04]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : glossaire, sous-domaines, event storming, contextes,
  context map, modèle tactique, mapping vers le code.
- Un mot = une notion = un sens par contexte.
- Supprime les crochets `[...]` et les lignes d'aide.
- Aucun nom de ville ni de pays dans les exemples.
- Les choix de découpage sont marqués « proposé, à valider par le décideur ».

---

## 1. Périmètre et participants

| Élément | Contenu |
|---|---|
| Domaine étudié | [ce que le modèle couvre] |
| Hors périmètre | [ce qui n'est pas couvert] |
| Experts du métier consultés | [rôles, pas de noms réels si confidentiel] |
| Date de l'atelier | [AAAA-MM-JJ] |
| Durée | [durée] |
| Version | [0.1] |

---

## 2. Langage ubiquitaire

| Terme | Définition | Contexte | Synonymes écartés | À ne pas confondre avec |
|---|---|---|---|---|
| [terme] | [définition simple] | [contexte] | [mots rejetés] | [notion voisine] |
| [terme] | [ ] | [ ] | [ ] | [ ] |
| [terme] | [ ] | [ ] | [ ] | [ ] |

### Décisions de vocabulaire

| ID | Mot choisi | Mot écarté | Raison | Statut |
|---|---|---|---|---|
| V-01 | [terme] | [autre] | [raison] | proposé, à valider par le décideur |

---

## 3. Sous-domaines

| Sous-domaine | Type | Responsabilité | Pourquoi ce classement |
|---|---|---|---|
| [nom] | [cœur / soutien / générique] | [responsabilité] | [raison] |
| [nom] | [ ] | [ ] | [ ] |
| [nom] | [ ] | [ ] | [ ] |

### Priorité d'investissement

| Sous-domaine | Effort de modélisation | Justification |
|---|---|---|
| [cœur] | [élevé] | [valeur métier] |
| [soutien] | [moyen] | [nécessaire mais standard] |
| [générique] | [faible] | [solution existante] |

---

## 4. Event storming

### 4.1 Ligne du temps

| # | Commande | Acteur | Agrégat | Événement | Policy | Read model | Hotspot |
|---|---|---|---|---|---|---|---|
| 1 | [Commande] | [acteur] | [agrégat] | [ÉvénementAuPassé] | [quand… alors…] | [vue] | [question] |
| 2 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| 3 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 4.2 Diagramme de la ligne du temps

```mermaid
flowchart LR
    C01["[Commande1]"] --> E1["[Evenement1]"]
    E1 --> P1{"[Policy ou decision]"}
    P1 -- oui --> C02["[Commande2]"]
    C02 --> E2["[Evenement2]"]
    E2 --> E3["[Evenement3]"]
```

### 4.3 Hotspots

| ID | Hotspot | Désaccord ou incertitude | Décision ou prochaine étape | Statut |
|---|---|---|---|---|
| H-01 | [sujet] | [désaccord] | [action] | [ouvert / tranché] |
| H-02 | [ ] | [ ] | [ ] | [ ] |

### 4.4 Systèmes externes

| Système externe | Rôle | Événement ou appel | Protocole |
|---|---|---|---|
| [système] | [rôle] | [échange] | [protocole] |

---

## 5. Bounded contexts

| Contexte | Responsabilité | Mots clés | Événements produits | Équipe ou module |
|---|---|---|---|---|
| [Contexte] | [responsabilité] | [mots] | [événements] | [module] |
| [Contexte] | [ ] | [ ] | [ ] | [ ] |
| [Contexte] | [ ] | [ ] | [ ] | [ ] |

### Ce qui est explicitement dehors

| Contexte | Ne fait pas | Raison |
|---|---|---|
| [Contexte] | [tâche exclue] | [frontière] |

---

## 6. Context map

### 6.1 Diagramme

```mermaid
flowchart LR
    A["[Contexte A]"]
    B["[Contexte B]"]
    C["[Contexte C]"]
    A -->|"[contrat]"| B
    C -->|"[contrat]"| B
```

### 6.2 Relations

| Amont | Aval | Relation | Contrat | Direction | Justification |
|---|---|---|---|---|---|
| [Contexte] | [Contexte] | [OHS / Customer-Supplier / ACL / Conformist / Partnership / Separate Ways] | [API / événement / format] | [amont → aval] | [raison] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### 6.3 Traductions (anti-corruption layer)

| Amont | Modèle amont | Modèle aval | Traduction | Où |
|---|---|---|---|---|
| [système] | [terme amont] | [terme aval] | [règle] | [adaptateur] |

---

## 7. Modèle tactique par contexte

### 7.1 [Nom du contexte]

#### Entités et objets valeur

| Élément | Genre | Identité | Attributs principaux | Rôle |
|---|---|---|---|---|
| [Element] | [entité] | [identifiant] | [attributs] | [rôle] |
| [Element] | [objet valeur] | [aucune] | [attributs] | [rôle] |

#### Agrégats

| Agrégat | Racine | Invariants | Références externes | Transaction |
|---|---|---|---|---|
| [Agrégat] | [Racine] | [invariants] | [ids] | [une transaction par opération] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

#### Événements de domaine

| Événement | Déclenché par | Données | Consommateurs | Policy associée |
|---|---|---|---|---|
| [ÉvénementAuPassé] | [commande] | [champs] | [contexte] | [policy] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

#### Repositories

| Repository | Agrégat | Opérations | Implémentation prévue |
|---|---|---|---|
| [Repository] | [Agrégat] | [trouverParId, enregistrer, supprimer] | [base / mémoire] |

#### Services de domaine

| Service | Opération | Agrégats impliqués | Pourquoi pas dans un agrégat |
|---|---|---|---|
| [Service] | [opération] | [agrégats] | [raison] |

### 7.2 [Nom du contexte suivant]

[Répète les mêmes tableaux pour chaque contexte.]

---

## 8. Mapping vers les modules NestJS

| Contexte | Module NestJS | Dépend de | Ne dépend pas de | Contrat exposé |
|---|---|---|---|---|
| [Contexte] | [XModule] | [modules] | [modules] | [service / API / événement] |
| [ ] | [ ] | [ ] | [ ] | [ ] |

### Décisions de découpage

| ID | Décision | Alternatives | Statut |
|---|---|---|---|
| D-01 | [contexte → module] | [alternative] | proposé, à valider par le décideur |
| D-02 | [contexte → service plus tard] | [monolithe modulaire] | proposé, à valider par le décideur |

**Rappel.** Un contexte n'est pas un microservice. Le découpage en services se
décide dans 08, sur une mesure, pas sur une mode.

---

## 9. Traçabilité

| Élément métier | Exigence | Diagramme 04 | Test prévu |
|---|---|---|---|
| [agrégat / événement] | [F-xx / RG-xx] | [diagramme] | [test] |
| [ ] | [ ] | [ ] | [ ] |

---

## 10. Questions ouvertes

| ID | Question | Impact | Qui décide | Statut |
|---|---|---|---|---|
| Q-01 | [question] | [impact] | [rôle] | ouverte |
| Q-02 | [ ] | [ ] | [ ] | [ ] |

---

## 11. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [titre] | [URL] | [section] |
| [titre] | [URL] | [section] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 12. Checklist de sortie

- [ ] Le glossaire couvre les mots du périmètre, avec un sens par contexte.
- [ ] Les sous-domaines sont classés cœur, soutien, générique.
- [ ] La ligne du temps est ordonnée et lisible.
- [ ] Chaque événement est au passé.
- [ ] Chaque commande est à l'infinitif.
- [ ] Les hotspots ont une décision ou une prochaine étape.
- [ ] Les contextes sont nommés et justifiés.
- [ ] La context map indique le sens et le contrat de chaque relation.
- [ ] Chaque agrégat a une racine, des invariants et un test prévu.
- [ ] Les objets valeur sont identifiés.
- [ ] Chaque contexte est relié à un module NestJS ou à un ADR.
- [ ] Le découpage en services n'est pas décidé sans mesure.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
