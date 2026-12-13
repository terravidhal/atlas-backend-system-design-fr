# ADR-0006 — Pas d'authentification ni de quota en v1

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Le projet 1 a pour but d'apprendre le cycle HTTP, la validation, les erreurs, le contrat OpenAPI, la base et les tests. L'authentification est un objectif de B05 et B10, et la limitation de débit est traitée dans l'exercice 02 et B05. Ajouter les deux maintenant augmenterait le périmètre et masquerait les notions du projet 1.

Cependant, une API de raccourcissement sans authentification peut être utilisée pour créer des liens vers des sites malveillants ou pour épuiser les ressources. Elle ne doit donc pas être exposée sur Internet.

## Décision

- La v1 **n'a ni authentification ni quota**.
- L'API est prévue pour un usage **local ou privé**, sur `localhost` ou un réseau de confiance.
- Le contrat OpenAPI déclare explicitement `security: []`.
- Toute exposition publique est interdite tant que l'authentification et la limitation de débit ne sont pas en place.
- Si l'API doit devenir publique, cet ADR est remplacé par un nouvel ADR qui décrit le mécanisme d'authentification et de quota.

## Alternatives considérées

1. **Clé d'API simple dès la v1** — refusée : elle ajoute un stockage de clés, une rotation, des tests d'autorisation et une gestion d'erreurs `401`/`403` qui appartiennent à B05 et B10.
2. **JWT dès la v1** — refusée : même raison, avec en plus la gestion des utilisateurs, des mots de passe et des jetons.
3. **Limite par IP sans authentification** — refusée pour la v1 : c'est exactement l'exercice 02, avec Redis et les algorithmes de quota. Le faire maintenant mélangerait deux apprentissages.
4. **API publique sans protection** — refusée : risque de spam, d'énumération et d'abus de ressources.

## Conséquences

- **Positives** :
  - le périmètre reste celui du niveau 0, et plus précisément de `projet-01` ;
  - les tests se concentrent sur le métier, la validation et les erreurs ;
  - la suite (B05, B10, exercice 02) arrive avec un problème concret à résoudre : protéger une API existante.
- **Négatives** :
  - toute personne ayant accès au réseau peut créer, lister et désactiver des liens ;
  - aucune trace de propriétaire n'est stockée ;
  - l'API ne peut pas être montrée publiquement.
- **Actions** :
  - écouter sur `localhost` en développement ;
  - ajouter un avertissement dans le README du projet ;
  - ne pas déployer publiquement avant l'ADR d'authentification ;
  - traiter la limitation de débit dans l'exercice 02 et B05.
