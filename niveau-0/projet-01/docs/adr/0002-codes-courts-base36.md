# ADR-0002 — Codes courts Base36 générés par le serveur

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Un lien court doit avoir un code difficile à deviner, assez court pour être partagé, et unique. Il faut aussi accepter un alias choisi par le client. Le volume prévu est de 5 000 créations par jour, soit environ 1,8 million de liens par an.

Les codes doivent éviter les ambiguïtés de casse : `Promo` et `promo` ne doivent pas désigner deux liens différents. Les routes de l'API occupent déjà `/liens`, `/sante` et `/docs`.

## Décision

- Les codes générés font **8 caractères** dans l'alphabet **Base36 minuscule** (`0-9a-z`), soit `36^8 = 2 821 109 907 456` combinaisons.
- Les alias personnalisés font **4 à 12 caractères**, même alphabet, et sont refusés s'ils sont réservés (`liens`, `sante`, `docs`, `api`).
- La génération utilise une source aléatoire cryptographique, pas `Math.random`.
- L'unicité est garantie par la contrainte `UNIQUE (code)` en base. En cas de collision, le serveur régénère au plus 5 fois, puis renvoie `503`.

## Alternatives considérées

1. **Identifiant séquentiel encodé** — refusé : les codes seraient énumérables (`000001`, `000002`) et révéleraient le volume du service.
2. **Hash MD5 de l'URL en Base62** — refusé : il faut gérer les collisions, le code est plus long, et la même URL donnerait le même code, ce qui empêche de compter séparément deux campagnes.
3. **UUID tronqué** — refusé : la troncature augmente le risque de collision et produit des codes moins lisibles.
4. **Base62 sensible à la casse** — refusé : plus de combinaisons, mais des liens difficiles à dicter et des doublons visuels.

## Conséquences

- **Positives** :
  - 8 caractères restent courts et faciles à copier ;
  - l'alphabet minuscule évite les confusions de casse ;
  - l'espace de codes supporte des années de croissance avec une probabilité de collision faible et un retry invisible.
- **Négatives** :
  - un alias personnalisé comme `promo2026` est devinable ;
  - 41 bits d'entropie environ pour un code généré : suffisant contre l'énumération naïve, pas contre un attaquant déterminé sans limite de débit ;
  - les codes réservés doivent être mis à jour à chaque nouvelle route racine.
- **Actions** :
  - ajouter la limite de débit dans l'exercice 02 et B05 ;
  - documenter les codes réservés dans le contrat OpenAPI et dans la migration ;
  - mesurer le taux de collisions en production, même s'il doit rester proche de zéro.
