# Index des décisions — chapitres B05 à B12

> Une décision acceptée est datée et attribuée à son décideur. Une décision
> remplacée n'est jamais supprimée : on écrit un nouvel ADR qui la référence.
> Les décisions de B05, B08, B09, B10, B11 et B12 restent proposées, à valider par
> toi.

| ADR | Décision | Statut |
|---|---|---|
| [ADR-0001](0001-orm.md) | TypeORM pour le projet B | accepté (validé pour ce parcours) |
| [ADR-0002](0002-sessions-serveur.md) | Session serveur plutôt que JWT pour B05 | proposé, à valider par le décideur |
| [ADR-0003](0003-configuration.md) | Configuration par environnement et validation au démarrage pour B08 | proposé, à valider par le décideur |
| [ADR-0004](0004-relations.md) | Relations explicites, sans `eager`, pour B09 | proposé, à valider par le décideur |
| [ADR-0005](0005-droits.md) | Deux rôles et propriété vérifiée dans le service pour B10 | proposé, à valider par le décideur |
| [ADR-0006](0006-requetes-et-index.md) | QueryBuilder, index mesurés et statistiques SQL pour B11 | proposé, à valider par le décideur |
| [ADR-0007](0007-deploiement.md) | Image multi-étapes, Compose, migrations au démarrage et deux sondes pour B12 | proposé, à valider par le décideur |

B05 réutilise ADR-0001 : il ajoute deux tables, deux dépôts et une garde sans
changer l'ORM ni la façon de migrer. ADR-0002 explique le choix de la session
serveur, ses risques et ce qui serait différent avec un jeton JWT. ADR-0003
ajoute `@nestjs/config`, un schéma de validation au démarrage et une règle
unique pour les fichiers `.env` ; il ne change ni l'ORM, ni les migrations, ni
les décisions de sécurité de B05. ADR-0004 fixe le chargement explicite des
relations. ADR-0005 fixe deux rôles (`utilisateur`, `admin`) et vérifie la
propriété dans le service, avec des refus `403` au format RFC 9457. ADR-0006
fixe la recherche par `LIKE` paramétré, les index `pg_trgm` et partiels, et les
statistiques calculées en SQL. ADR-0007 fixe l'image multi-étapes, l'utilisateur
non privilégié, les migrations compilées appliquées au démarrage, les deux sondes de
santé et la journalisation sur la sortie standard.

## Références

- Michael Nygard — *Documenting Architecture Decisions* :
  <https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions>.
- ADR officiel du socle : [`../../../docs/adr/0001-orm.md`](../../../docs/adr/0001-orm.md).
