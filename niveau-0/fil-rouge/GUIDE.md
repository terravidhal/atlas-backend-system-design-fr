# Guide du bloc Fil rouge

<!-- parcours-nav:start -->
> **Tu es ici : étape 41 sur 47 du parcours.** Porte d'entrée du bloc Fil rouge (étapes 41 à 46). L'étape 41 sur 47 est le chapitre 01, juste après.
> **Difficulté : lourde — mesures de charge et machine puissante.**
<!-- parcours-nav:end -->

Ce bloc est l'**étape 7**, la dernière du parcours. Il compte six chapitres, de
`01` à `06`, puis le code [`atlas-core`](../../atlas-core/README.md). Tu les lis
dans l'ordre.

## Avant de commencer : partie lourde

> **Attention — partie lourde.** Les chapitres 02 à 06 lancent des mesures de
> charge. Il te faut Node 24.22.1, PostgreSQL 18, et de la marge : 4 cœurs et
> 8 Go de mémoire sont conseillés. Docker et k6 sont optionnels. Sur une machine
> faible, lis les chapitres et utilise GitHub Codespaces (2 cœurs, 8 Go par
> défaut) pour coder ; pour mesurer, une machine 4 cœurs ou plus est préférable.
> Détails et limites : [docs/AVANT-DE-COMMENCER.md](../../docs/AVANT-DE-COMMENCER.md).

## Ce que tu fais ici

1. Lis le chapitre indiqué en entier.
2. Ouvre [`atlas-core`](../../atlas-core/README.md) seulement quand le chapitre le demande.
3. Exécute les commandes du chapitre dans l'ordre.
4. Note les chiffres obtenus, avec la date et la machine.
5. Passe au chapitre suivant quand la checklist est cochée.

## Les chapitres, dans l'ordre

| N° | Chapitre à ouvrir | Difficulté |
|---:|---|---|
| 01 | [Fondations : le squelette d'`atlas-core`](01-fondations-nestjs.md) | moyenne (PostgreSQL) |
| 02 | [Observabilité et première baseline](02-observabilite-et-premiere-baseline.md) | lourde (mesure) |
| 03 | [Mesurer par paliers et chercher le genou](03-mesurer-par-paliers.md) | lourde (mesure) |
| 04 | [Authentification, sessions et isolation multi-tenant](04-auth-et-isolation.md) | lourde (mesure) |
| 05 | [Contrat, CI et déploiement vérifié](05-contrat-ci-deploiement.md) | lourde (mesure) |
| 06 | [La mesure conteneurisée : le trou refermé](06-mesure-conteneurisee.md) | lourde (Docker et mesure) |

## Après ce bloc

Tu termines par [`atlas-core`](../../atlas-core/README.md) : le code réel à
lancer et à mesurer. Ensuite, tu peux lire
[programme/PROGRAMME.md](../../programme/PROGRAMME.md) pour la suite des niveaux.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [Guide du projet 01](../projet-01/GUIDE.md) · **Étape suivante :** [01 — Fondations : le squelette d'`atlas-core`](01-fondations-nestjs.md)
<!-- parcours-nav-footer:end -->
