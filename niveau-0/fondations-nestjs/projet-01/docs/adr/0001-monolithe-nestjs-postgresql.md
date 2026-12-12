# ADR-0001 — Un monolithe NestJS et une base PostgreSQL

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Le projet 1 doit créer des liens courts, rediriger et compter les clics. Les estimations donnent environ 13 requêtes par seconde au pic, 6 Go de données par an et moins de 2 connexions simultanées à la base. Une seule personne développe le projet, à temps partiel.

Aucune mesure ne montre encore un besoin de cache, de file de messages, de broker ou de découpage en services. Ajouter ces briques maintenant rendrait le système plus difficile à comprendre sans résoudre un problème observé.

## Décision

Construire **une seule application NestJS** et **une seule base PostgreSQL**. L'application expose toutes les routes ; la base stocke les liens et les clics. Les repositories sont derrière des interfaces pour préparer la suite, mais il n'y a ni cache, ni file, ni broker, ni microservice.

## Alternatives considérées

1. **Microservices dès le départ** — refusé : plusieurs services ajouteraient des appels réseau, des traces distribuées et des transactions distribuées pour un volume que deux conteneurs suffisent à porter.
2. **Serverless et base clé-valeur** — refusé pour ce projet : le modèle relationnel aide à garantir l'unicité du code, les contraintes d'URL et les statistiques avec des requêtes simples. Le coût d'apprentissage serait déplacé vers l'infrastructure.
3. **Cache Redis immédiat** — refusé : aucune mesure ne montre que PostgreSQL est trop lent. Le cache sera étudié au projet 2 (limiteur de débit) puis au projet 7 (fil d'actualité).

## Conséquences

- **Positives** :
  - un seul déploiement, un seul journal, un seul modèle de données ;
  - les tests e2e peuvent couvrir l'API et la vraie base sans réseau entre services ;
  - le système reste assez petit pour être compris en une semaine.
- **Négatives** :
  - l'API et la base sont des points de défaillance uniques ;
  - les stats de clics sur un lien viral peuvent devenir lentes ;
  - le découpage futur demandera de déplacer des frontières, pas seulement d'ajouter des machines.
- **Actions** :
  - mesurer avant d'ajouter une brique (étape 10) ;
  - garder le domaine indépendant de NestJS et de PostgreSQL ;
  - réviser cet ADR si une mesure, une équipe ou un cycle de déploiement justifie un découpage.
