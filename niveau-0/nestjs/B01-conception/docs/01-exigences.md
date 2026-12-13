# Exigences — Prêt de matériel entre voisins

> **Statut** : proposition, à valider par le décideur.
> **Date** : 4 décembre 2026.
> **Règle** : une exigence sans cible mesurable est un souhait. Les cibles qui
> ne sont pas encore mesurées sont marquées « à définir après baseline ».

## 1. Contexte

- **Problème** : les prêts entre voisins se décident par messages ; les dates se
  perdent, deux personnes peuvent croire avoir le même objet, et personne ne
  garde l'historique.
- **Utilisateurs** : des voisins qui prêtent ou empruntent du matériel, un
  modérateur et un administrateur.
- **Périmètre inclus** : comptes, catalogue, demandes, acceptation, retour,
  modération de base.
- **Hors périmètre** : paiement, assurance, livraison, application mobile
  native, messagerie temps réel.
- **Contraintes** : petite équipe, budget limité, une seule machine au début,
  données personnelles à minimiser.

## 2. Acteurs et droits

| Acteur | Cas d'usage | Droits | Interdits |
|---|---|---|---|
| Visiteur | découvrir | consulter le catalogue public, créer un compte | publier, emprunter |
| Utilisateur | prêter | publier, modifier ou retirer son matériel, accepter ou refuser une demande | modifier le matériel d'un autre |
| Utilisateur | emprunter | demander un prêt, l'annuler, déclarer le retour | emprunter son propre matériel |
| Modérateur | arbitrer | suspendre un compte, masquer une annonce, consulter le journal | modifier un emprunt |
| Administrateur | exploiter | gérer les rôles et la configuration | lire les données sans motif tracé |

Un même utilisateur peut être prêteur et emprunteur. Le rôle est une propriété du
compte, pas une personne différente.

## 3. Exigences fonctionnelles

| ID | Exigence | Acteur | Règle liée | Priorité |
|---|---|---|---|---|
| F-01 | créer un compte | visiteur | RG-01, RG-10 | Must |
| F-02 | se connecter et se déconnecter | utilisateur | RG-06 | Must |
| F-03 | consulter et filtrer le catalogue | tous | RG-11 | Must |
| F-04 | publier un matériel | utilisateur | RG-01, RG-06 | Must |
| F-05 | lire la fiche d'un matériel | tous | RG-11 | Must |
| F-06 | demander un prêt sur des dates | utilisateur | RG-02, RG-03, RG-04, RG-06 | Must |
| F-07 | accepter ou refuser une demande | prêteur | RG-05, RG-07 | Must |
| F-08 | déclarer le retour | emprunteur | RG-05, RG-08 | Must |
| F-09 | consulter ses propres emprunts | utilisateur | RG-12 | Must |
| F-10 | suspendre un compte | modérateur | RG-06, RG-09 | Should |
| F-11 | signaler une annonce ou un compte | utilisateur | RG-09 | Should |
| F-12 | consulter le journal d'audit | modérateur | RG-09 | Could |

## 4. Règles de gestion

| ID | Règle | Pourquoi | Protection prévue |
|---|---|---|---|
| RG-01 | un matériel appartient à un seul utilisateur | éviter les conflits de propriété | clé étrangère `NOT NULL` |
| RG-02 | un utilisateur ne peut pas emprunter son propre matériel | la règle n'a pas de sens métier | contrôle applicatif + test |
| RG-03 | deux emprunts actifs ne peuvent pas se chevaucher sur le même matériel | éviter le double prêt | contrainte d'exclusion PostgreSQL |
| RG-04 | la date de retour prévue est postérieure à la date de début | éviter les dates impossibles | `CHECK` |
| RG-05 | un emprunt suit des transitions d'état définies | garder un historique fiable | machine à états + test |
| RG-06 | un compte suspendu ne peut ni publier ni emprunter | appliquer la modération | contrôle applicatif + test |
| RG-07 | seul le propriétaire accepte ou refuse une demande | garder le contrôle | autorisation + test |
| RG-08 | seul l'emprunteur d'un prêt en cours peut déclarer le retour | éviter les clôtures abusives | autorisation + test |
| RG-09 | une action de modération est journalisée | pouvoir expliquer une décision | écriture dans `journal_audit` |
| RG-10 | l'email est unique et le mot de passe n'est jamais stocké en clair | identifier un compte, protéger les accès | `UNIQUE` + hachage Argon2id |
| RG-11 | un matériel masqué n'apparaît pas dans le catalogue public | respecter la modération | filtre applicatif + test |
| RG-12 | un utilisateur ne lit que ses propres emprunts | protéger la vie privée | autorisation objet par objet + test |

Les règles RG-01, RG-03, RG-04 et RG-10 peuvent être protégées par la base.
RG-02, RG-05, RG-06, RG-07, RG-08, RG-11 et RG-12 dépendent d'une autre table ou
d'un rôle : elles demandent un contrôle applicatif **et** un test.

## 5. Cas d'erreur attendus

| ID | Situation | Réponse attendue |
|---|---|---|
| E-01 | corps de requête invalide | `400` + `application/problem+json` |
| E-02 | ressource absente | `404` + `application/problem+json` |
| E-03 | email déjà utilisé | `409` + `application/problem+json` |
| E-04 | dates incohérentes | `400` + `application/problem+json` |
| E-05 | chevauchement d'emprunts | `409` + `application/problem+json` |
| E-06 | action non autorisée | `403` + `application/problem+json` |
| E-07 | session absente ou expirée | `401` + `application/problem+json` |
| E-08 | compte suspendu | `403` + `application/problem+json` |
| E-09 | trop de tentatives de connexion | `429` + `application/problem+json` |
| E-10 | transition d'état interdite | `409` + `application/problem+json` |

## 6. Exigences non fonctionnelles

| ID | Exigence | Cible | Mesure | Priorité |
|---|---|---|---|---|
| NF-01 | latence des lectures | à définir après baseline | k6, p95 | Must |
| NF-02 | débit au pic | à définir après baseline | k6, req/s | Must |
| NF-03 | disponibilité | à définir avec le porteur | supervision | Should |
| NF-04 | sécurité | ASVS niveau 2 visé | revue + tests | Must |
| NF-05 | confidentialité | minimisation, accès objet par objet | revue + tests | Must |
| NF-06 | sauvegarde | quotidienne, restauration testée | test de restauration | Must |
| NF-07 | maintenabilité | modules aux frontières explicites | revue | Should |
| NF-08 | coût | à chiffrer | facture mensuelle | Could |

**Aucune cible numérique n'est inventée.** Les valeurs NF-01, NF-02, NF-03 et
NF-08 seront fixées après la première mesure et validées par le décideur.

## 7. Hypothèses

| ID | Hypothèse | Impact si elle est fausse |
|---|---|---|
| H-01 | quelques dizaines à quelques centaines d'utilisateurs | dimensionnement trop grand ou trop petit |
| H-02 | pics d'usage le week-end | cible de charge mal placée |
| H-03 | photos de taille modérée | coût de stockage sous-estimé |
| H-04 | modération bénévole disponible | abus non traités |

## 8. Questions ouvertes

| ID | Question | À qui | Échéance |
|---|---|---|---|
| Q-01 | durée de conservation des emprunts ? | porteur + conseil | avant mise en service |
| Q-02 | durée de conservation des journaux ? | porteur + conseil | avant mise en service |
| Q-03 | quel niveau de disponibilité ? | porteur | avant choix d'hébergement |
| Q-04 | faut-il vérifier l'identité des utilisateurs ? | porteur | après le POC |
| Q-05 | au bout de combien de temps une demande en attente expire-t-elle ? | porteur | avant mise en service |
| Q-06 | le passage à « en cours » est-il automatique à la date de début ? | équipe | avant B05 |
| Q-07 | quelle durée maximale pour un emprunt ? | porteur | avant B05 |

## 9. Sources

- ISO/IEC/IEEE 29148:2018 — ingénierie des exigences :
  <https://www.iso.org/standard/72089.html>.
- ISO/IEC 25010:2023 — modèle de qualité du produit :
  <https://www.iso.org/standard/78176.html>.
- RFC 9457 — Problem Details for HTTP APIs :
  <https://www.rfc-editor.org/rfc/rfc9457.html>.
- RFC 9110 — HTTP Semantics : <https://www.rfc-editor.org/rfc/rfc9110.html>.
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>.
- OWASP Top 10:2025 : <https://owasp.org/Top10/>.
