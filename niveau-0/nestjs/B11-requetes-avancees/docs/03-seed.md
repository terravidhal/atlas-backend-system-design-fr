# Données de démonstration — le seed

> **Date** : 5 décembre 2026.
> **But** : partir d'une base vide et obtenir assez de données pour tester les
> routes et les contraintes, sans les inventer à la main à chaque fois.

## 1. Commande

Avec une base locale démarrée et un fichier `.env` :

```bash
npm run migration:run
npm run seed
```

Le script :

1. ouvre la connexion avec le même `DataSource` que la CLI ;
2. cherche chaque donnée avant de l'insérer ;
3. n'insère que ce qui manque ;
4. affiche un compte ;
5. referme la connexion.

## 2. Données créées

| Table | Données |
|---|---|
| `utilisateur` | Camille et Alex (`utilisateur`), Morgan (`admin`) |
| `categorie` | Outillage, Cuisine, Jardin |
| `materiel` | Perceuse (Outillage), Échelle (Outillage, Jardin), Machine à raclette (Cuisine), Appareil à fondue (Cuisine, masqué) |
| `emprunt` | une demande `en_attente` d'Alex sur la Perceuse, du 10 au 17 décembre 2026 |

Depuis B09, le seed crée aussi les catégories et les liaisons
`materiel_categorie`. Depuis B10, Morgan est administrateur : il sert à tester
les routes réservées aux admins et la gestion des matériels d'autres comptes.
Le seed reste idempotent : une deuxième exécution complète les liaisons
manquantes sans créer de doublon.

Aucun nom de ville ni de pays n'est utilisé. Depuis B03, le seed ne stocke plus
une chaîne factice : il hache un mot de passe de démonstration avec Argon2id
avant l'insertion. Ce mot de passe n'est pas un secret réel ; il ne sert qu'à
une base locale. Depuis B05, on peut s'en servir pour se connecter :

```bash
curl -s -c cookies.txt -X POST http://localhost:3000/sessions \
  -H 'Content-Type: application/json' \
  -d '{"email":"camille@exemple.test","mot_de_passe":"demonstration-locale-2026"}'
```

Le cookie de session est écrit dans `cookies.txt`. Ne commit jamais ce fichier :
il contient un jeton de démonstration.

## 3. Pourquoi le seed est idempotent

Le seed ne fait pas `DELETE` puis `INSERT`. Il cherche par une clé stable
(email pour un utilisateur, propriétaire et nom pour un matériel, matériel,
emprunteur et date de début pour un emprunt). Deux exécutions donnent donc le
même résultat, sans doublon et sans effacer les données existantes.

C'est testé en e2e :

```ts
await seedDonneesDeDemonstration(base.dataSource);
await expect(depot.count()).resolves.toBe(avant);
```

## 4. Ce que le seed n'est pas

- Ce n'est pas une migration : les données de démonstration ne doivent pas être
  appliquées en production.
- Ce n'est pas une sauvegarde : supprimer `.pgdata/` ou le volume Docker efface
  tout.
- Ce n'est pas un jeu de données de test complet : les tests e2e utilisent les
  mêmes fonctions, mais dans une base jetable créée pour l'occasion.

## 5. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| `relation "utilisateur" does not exist` | les migrations n'ont pas été lancées | `npm run migration:run` |
| `duplicate key value violates unique constraint "utilisateur_email_cle"` | la fonction de recherche a été contournée | vérifier `assurerUtilisateur` |
| `DATABASE_URL est obligatoire` | `.env` absent | `cp .env.example .env` |
| `password authentication failed` | mot de passe différent de la base | aligner `.env` et le conteneur ou `embedded-postgres` |
| le seed affiche toujours 0 | tu regardes une autre base | vérifier le port et le nom de base dans `DATABASE_URL` |

## 6. Sources

Consultées le 4 décembre 2026.

- TypeORM — `Repository` et `EntityManager` :
  <https://typeorm.io/docs/working-with-entity-manager/working-with-entity-manager>.
- TypeORM — DataSource :
  <https://typeorm.io/docs/data-source/data-source>.
- PostgreSQL 18 — `INSERT` :
  <https://www.postgresql.org/docs/18/sql-insert.html>.
- The Twelve-Factor App — Config : <https://12factor.net/config>.
