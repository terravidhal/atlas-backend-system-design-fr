# Index des décisions — chapitre B03

> Une décision acceptée est datée et attribuée à son décideur. Une décision
> remplacée n'est jamais supprimée : on écrit un nouvel ADR qui la référence.

| ADR | Décision | Statut |
|---|---|---|
| [ADR-0001](0001-orm.md) | TypeORM pour le projet B | accepté (validé pour ce parcours) |

B03 réutilise ADR-0001 : il ajoute une troisième migration, un dépôt utilisateur
et un hachage Argon2id sans changer l'ORM ni la façon de migrer.

## Références

- Michael Nygard — *Documenting Architecture Decisions* :
  <https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>.
- ADR officiel du socle : [`../../../docs/adr/0001-orm.md`](../../../docs/adr/0001-orm.md).
