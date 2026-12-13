# Exercices de C01

> Quatre exercices courts, chacun sur une notion du chapitre. Les corrections
> sont dans `src/exercices/` et leurs tests passent avec `npm test`.
> Essaie d'abord sans ouvrir le fichier de correction.

## Exercice 1 — compter les matériels par état

**Énoncé.** Écris `compterParEtat(materiels: readonly MaterielVue[]):
Record<EtatMateriel, number>`. La fonction compte les matériels visibles par
état (`neuf`, `bon`, `use`) et ignore un état inconnu au lieu de planter.

**Contraintes.**

- [ ] utiliser `EtatMateriel` et `ETATS_MATERIEL` de la notion 5 ;
- [ ] ne pas écrire `any` ;
- [ ] renvoyer les trois clés, même quand le total vaut zéro ;
- [ ] ajouter un prédicat de type `estEtatMateriel`.

**Indice.** Un `Record<EtatMateriel, number>` se construit avec les trois clés
initialisées à `0`. Un prédicat de type ressemble à `valeur is EtatMateriel`.

**Corrigé.** [`src/exercices/01-compter-par-etat.ts`](src/exercices/01-compter-par-etat.ts)

**Vérification.**

```bash
npx vitest run src/exercices/01-compter-par-etat.spec.ts
```

## Exercice 2 — une page générique

**Énoncé.** Écris `pageDe<T>(elements, page, taille, total)` qui renvoie un
`ResultatPagine<T>`. Le nombre de pages est arrondi au-dessus et les valeurs
invalides lèvent une erreur claire.

**Contraintes.**

- [ ] réutiliser `ResultatPagine<T>` et `Pagination` de la notion 2 ;
- [ ] refuser `page < 1` et `taille < 1` ;
- [ ] le type des éléments doit être conservé : `pageDe<string>` renvoie
      `ResultatPagine<string>` ;
- [ ] aucun `any`.

**Indice.** `Math.ceil(total / taille)` donne le nombre de pages. Le tableau
d'éléments n'est pas modifié.

**Corrigé.** [`src/exercices/02-page-generique.ts`](src/exercices/02-page-generique.ts)

**Vérification.**

```bash
npx vitest run src/exercices/02-page-generique.spec.ts
```

## Exercice 3 — rôles et métadonnées

**Énoncé.** Recrée le décorateur `@Roles` de B10/B12 et deux fonctions
`rolesDeMethode(prototype, nom)` et `rolesDeClasse(classe)` qui lisent la
métadonnée. Sans règle, elles renvoient un tableau vide.

**Contraintes.**

- [ ] utiliser `SetMetadata` de `@nestjs/common` ;
- [ ] la clé `ROLES_KEY` est exportée ;
- [ ] importer `reflect-metadata` avant les décorateurs ;
- [ ] une méthode inconnue renvoie `[]` sans planter.

**Indice.** `Reflect.getMetadata(ROLES_KEY, cible)` renvoie la valeur posée par
`SetMetadata`. Vérifie que la valeur est bien un tableau avant de la typer.

**Corrigé.** [`src/exercices/03-roles-metadonnees.ts`](src/exercices/03-roles-metadonnees.ts)

**Vérification.**

```bash
npx vitest run src/exercices/03-roles-metadonnees.spec.ts
```

## Exercice 4 — le DTO de recherche

**Énoncé.** Écris `RechercheMaterielsDto`, qui étend `PaginationDto` et ajoute
`q` (facultatif, 2 à 80 caractères), `etat` (facultatif, `neuf`, `bon` ou `use`)
et `tri` (`recent` par défaut, ou `nom`).

**Contraintes.**

- [ ] normaliser `q`, `etat` et `tri` en minuscules sans espaces ;
- [ ] utiliser `@IsOptional`, `@IsString`, `@MinLength`, `@MaxLength`,
      `@IsIn` et `@Transform` ;
- [ ] les valeurs autorisées viennent de `ETATS_MATERIEL` et `TRIS_MATERIEL` ;
- [ ] un état ou un tri inconnu produit un message en français.

**Indice.** `ListerMaterielsDto` de B11/B12 fait exactement cela. Ici, tu
l'écris depuis les constantes de la notion 5.

**Corrigé.** [`src/exercices/04-dto-recherche.ts`](src/exercices/04-dto-recherche.ts)

**Vérification.**

```bash
npx vitest run src/exercices/04-dto-recherche.spec.ts
```

## Vérifier les quatre exercices d'un coup

```bash
npm test
```

Résultat réel du dossier : **12 fichiers, 56 tests**.

## Ce que les exercices apprennent

1. Un type littéral et un prédicat de type rendent un compteur sûr.
2. Un générique évite de dupliquer une forme de page.
3. Un décorateur pose une donnée, une garde la relit : les deux sont séparés.
4. Un DTO est une classe : ses décorateurs survivent à la compilation et
   protègent réellement l'API.
