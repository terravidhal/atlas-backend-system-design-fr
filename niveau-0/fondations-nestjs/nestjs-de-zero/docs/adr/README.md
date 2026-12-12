# Décisions d'architecture (ADR)

Un ADR (Architecture Decision Record) est une fiche courte qui garde la trace
d'une décision structurante : le contexte, le choix, les alternatives et les
conséquences. On ne supprime jamais un ADR accepté : on le remplace par un
nouvel ADR qui le référence.

## Index

| Numéro | Titre | Statut | Date |
|---|---|---|---|
| [0001](0001-orm.md) | ORM du projet B : TypeORM | accepté | 2026-12-04 |

## Modèle

```markdown
# ADR-000N — Titre court

- **Statut** : proposé | accepté | remplacé | abandonné
- **Date** : AAAA-MM-JJ
- **Décideurs** : ...
- **Remplacé par** : ADR-XXXX (si applicable)

## Contexte
[Le problème, les contraintes, les faits. Pas d'opinion ici.]

## Décision
[Ce qu'on a choisi, en une ou deux phrases.]

## Alternatives considérées
1. [Alternative] — pourquoi elle n'a pas été retenue.
2. [Alternative] — pourquoi elle n'a pas été retenue.

## Conséquences
- **Positives** :
- **Négatives** :
- **Actions** :

## Références
- [Source officielle](https://...)
```

## Règles

- Un ADR par décision qui coûte cher à changer : base de données, ORM,
  authentification, découpage en modules, file de messages, cache.
- Une page suffit. On écrit des faits et des compromis, pas un discours.
- Une alternative doit avoir une raison de refus vérifiable.
- Les conséquences négatives sont obligatoires : une décision sans coût est
  suspecte.
