# Index des décisions — chapitres B05 à B08

> Une décision acceptée est datée et attribuée à son décideur. Une décision
> remplacée n'est jamais supprimée : on écrit un nouvel ADR qui la référence.
> Les décisions de B05 et B08 restent proposées, à valider par le décideur.

| ADR | Décision | Statut |
|---|---|---|
| [ADR-0001](0001-orm.md) | TypeORM pour le projet B | accepté (validé pour ce parcours) |
| [ADR-0002](0002-sessions-serveur.md) | Session serveur plutôt que JWT pour B05 | proposé, à valider par le décideur |
| [ADR-0003](0003-configuration.md) | Configuration par environnement et validation au démarrage pour B08 | proposé, à valider par le décideur |

B05 réutilise ADR-0001 : il ajoute deux tables, deux dépôts et une garde sans
changer l'ORM ni la façon de migrer. ADR-0002 explique le choix de la session
serveur, ses risques et ce qui serait différent avec un jeton JWT. ADR-0003
ajoute `@nestjs/config`, un schéma de validation au démarrage et une règle
unique pour les fichiers `.env` ; il ne change ni l'ORM, ni les migrations, ni
les décisions de sécurité de B05.

## Références

- Michael Nygard — *Documenting Architecture Decisions* :
  <https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>.
- ADR officiel du socle : [`../../../docs/adr/0001-orm.md`](../../../docs/adr/0001-orm.md).
