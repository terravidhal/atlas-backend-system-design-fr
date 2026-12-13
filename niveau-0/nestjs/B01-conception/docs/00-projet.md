# Projet — Prêt de matériel entre voisins

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Palier** : 1 (monolithe modulaire, une base PostgreSQL, pas de cache au
> démarrage).

## 1. But

Permettre à des voisins de publier, réserver et suivre le prêt de matériel
(outils, matériel de bricolage, de cuisine, de jardin), sans passer par des
messages dispersés et sans double réservation.

## 2. Périmètre

### Inclus dans le projet B

- créer un compte et se connecter ;
- publier un matériel et le consulter ;
- demander un prêt sur des dates ;
- accepter ou refuser une demande ;
- déclarer le retour ;
- suspendre un compte (modération de base).

### Hors périmètre au démarrage

- paiement et caution ;
- assurance ;
- livraison ;
- application mobile native ;
- messagerie temps réel ;
- recherche avancée et recommandation.

## 3. Critères de réussite

- un utilisateur peut créer un compte et se connecter ;
- un utilisateur peut publier un matériel et le retrouver ;
- un emprunteur peut demander des dates sans double réservation ;
- un prêteur peut accepter ou refuser une demande ;
- un retour clôture le prêt et libère le matériel ;
- un modérateur peut suspendre un compte ;
- chaque route a un cas heureux et un cas d'erreur au format
  `application/problem+json` (RFC 9457).

## 4. Étapes de la méthode à approfondir

| Étape | Ce que B01 produit | Suite |
|---|---|---|
| 1. Exigences | `docs/01-exigences.md` | complété en B03 à B10 |
| 2. Estimations | hypothèses, cibles à mesurer | baseline en atlas N0 |
| 3. Contrat d'API | `docs/03-routes-api.md` et `openapi.yaml` | implémenté progressivement |
| 4. Modèle de données | `docs/02-modele-donnees.md` | migrations en B02 |
| 5. Diagrammes | cas d'usage, séquence, états dans le guide | maintenus au fil du code |
| 6. ADR | `docs/adr/` | complétés à chaque décision |
| 7. Implémentation | squelette NestJS + santé | modules en B03 à B10 |
| 8. Tests | test de santé unitaire et e2e | tests métier en B06 et B07 |
| 9. Observabilité | intentions dans `docs/04-choix-techniques.md` | branchée plus tard |
| 10. Montée en charge | refus et conditions de réévaluation | mesurée dans l'atlas |

## 5. Risques connus

| ID | Risque | Impact | Réponse proposée |
|---|---|---|---|
| R-01 | double réservation | deux personnes croient avoir le même matériel | contrainte d'exclusion PostgreSQL + test |
| R-02 | données personnelles exposées | perte de confiance, obligation légale | minimisation, autorisation objet par objet |
| R-03 | compte suspendu qui continue d'agir | modération inutile | contrôle applicatif + test |
| R-04 | photos malveillantes ou trop lourdes | stockage abîmé, image dangereuse | validation type et taille, stockage objet |
| R-05 | modération absente ou trop lente | abus non traités | procédure écrite et journal d'audit |

## 6. Hypothèses de départ

- H-01 : le groupe compte quelques dizaines à quelques centaines de membres.
- H-02 : l'usage est plus fort le week-end.
- H-03 : les photos restent de taille modérée.
- H-04 : une modération bénévole est disponible.

Ces hypothèses sont à vérifier. Aucune cible de charge n'est inventée : elle sera
fixée après la première mesure (baseline).

## 7. Décisions à valider

Toutes les décisions structurantes de ce chapitre sont écrites avec le statut
**« proposé, à valider par le décideur »**. Une décision non validée ne doit pas être
présentée comme acquise.
