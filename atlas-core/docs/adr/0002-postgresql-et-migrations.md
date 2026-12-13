# ADR-0002 — PostgreSQL et migrations explicites

- **Statut** : accepté
- **Date** : 2026-12-08
- **Décideur** : toi
- **Remplacé par** : —

## Contexte

Les tâches ont des relations futures (workspaces, projets, commentaires) et des
règles de cohérence (statut valide, titre borné). Les données sont la vérité du
système. Le schéma doit être reproductible sur une base vide et ne doit jamais
changer par surprise.

## Décision

On utilise **PostgreSQL** et **TypeORM** avec :

- `synchronize: false` : le schéma ne change que par migration ;
- une entité de persistance séparée du domaine ;
- des migrations versionnées, avec `up` et `down` ;
- une contrainte `CHECK` pour le statut, en plus de la validation côté code.

## Alternatives considérées

1. **Base NoSQL** — rejeté : les contraintes et les relations sont utiles ici ;
   aucun besoin de schéma flexible n'est mesuré.
2. **`synchronize: true`** — rejeté : pratique en démonstration, dangereux dès
   qu'il y a des données ; il peut supprimer ou modifier des colonnes.
3. **Prisma** — possible, mais TypeORM est déjà le choix de référence du
   programme et de la formation ; un changement mériterait un ADR dédié.

## Conséquences

- **Positives** : schéma explicite, migrations réversibles, contraintes qui
  protègent même contre un accès SQL direct.
- **Négatives** : il faut écrire les migrations à la main et les appliquer au
  déploiement.
- **Conditions de retrait** : changer d'ORM ou de base seulement après une
  mesure ou un besoin clair, et via un nouvel ADR.
