# Fil rouge — chaque notion vient d'un vrai fichier de A01 à B12

> Ce fichier relie chaque notion de C01 à un fichier réel des chapitres
> précédents. Les chemins sont relatifs à la racine de `niveau-0/nestjs/`.
> C01 ne lit pas ces fichiers à l'exécution : il en reprend les extraits utiles
> dans `src/`, pour rester un dossier autonome.

## 1. Tableau des notions

| Notion | Fichier d'origine | Chapitre | Ce que l'on regarde |
|---|---|---|---|
| Types et interfaces | `A04-services-depot-injection/src/notes/note.interface.ts` | A04 | `Note`, `DonneesNote` |
| Types et interfaces | `B12-mise-en-production/src/utilisateurs/domain/depot-utilisateur.ts` | B12 | `UtilisateurVue`, `UtilisateurDetail` |
| Types et interfaces | `B12-mise-en-production/src/catalogue/domain/depot-materiel.ts` | B12 | `MaterielVue`, `FiltresMateriels` |
| Types et interfaces | `B12-mise-en-production/src/catalogue/catalogue.controller.ts` | B12 | `MaterielReponse` |
| Types et interfaces | `B12-mise-en-production/src/common/filtres/filtre-exceptions-http.ts` | B12 | `Probleme` |
| Génériques | `B12-mise-en-production/src/catalogue/domain/resultat-pagine.ts` | B12 | `ResultatPagine<T>` |
| Génériques | `B12-mise-en-production/src/common/interception/enveloppe-reponse.interceptor.ts` | B12 | `EnveloppeReponse<T>` |
| Génériques | `B12-mise-en-production/src/catalogue/infrastructure/depot-materiel.typeorm.ts` | B02, B12 | `Repository<Materiel>` |
| Décorateurs et métadonnées | `A01-premier-controleur/src/sante/sante.controller.ts` | A01 | `@Controller`, `@Get` |
| Décorateurs et métadonnées | `A04-services-depot-injection/src/notes/notes.service.ts` | A04 | `@Injectable`, `@Inject` |
| Décorateurs et métadonnées | `B12-mise-en-production/src/auth/decorators/roles.decorator.ts` | B10, B12 | `SetMetadata`, `@Roles` |
| Décorateurs et métadonnées | `B12-mise-en-production/src/auth/garde-roles.ts` | B10, B12 | `Reflector.getAllAndOverride` |
| Classes et injection | `A04-services-depot-injection/src/notes/depot-notes.ts` | A04 | jeton `Symbol`, interface de dépôt |
| Classes et injection | `A04-services-depot-injection/src/notes/notes.module.ts` | A04 | `provide`, `useClass` |
| Classes et injection | `B12-mise-en-production/src/utilisateurs/utilisateurs.module.ts` | B12 | `forwardRef`, providers |
| Classes et injection | `B12-mise-en-production/src/auth/auth.service.ts` | B12 | injection de quatre contrats |
| Unions et narrowing | `B12-mise-en-production/src/utilisateurs/domain/role.ts` | B10, B12 | `as const`, `Role`, `estRole` |
| Unions et narrowing | `B12-mise-en-production/src/catalogue/domain/depot-materiel.ts` | B11, B12 | `EtatMateriel`, `TriMateriel` |
| Unions et narrowing | `B12-mise-en-production/src/utilisateurs/utilisateurs.service.ts` | B03, B12 | `estDoublonEmail(erreur: unknown)` |
| Unions et narrowing | `B12-mise-en-production/src/auth/domain/session.ts` | B05, B12 | `RequeteAuthentifiee`, `sessionDe` |
| Types utilitaires | `B12-mise-en-production/src/utilisateurs/utilisateurs.controller.ts` | B12 | `Partial<UtilisateurReponse>` |
| Types utilitaires | `B12-mise-en-production/src/common/serialisation/utilisateur-reponse.ts` | B04, B12 | `Partial` dans le constructeur |
| Types utilitaires | `B12-mise-en-production/src/common/filtres/filtre-exceptions-http.ts` | B04, B12 | `Record<number, string>` |
| Types utilitaires | `B12-mise-en-production/src/catalogue/domain/depot-materiel.ts` | B12 | `ChangementsMateriel` |
| Strict | `B12-mise-en-production/tsconfig.json` | B12 | `strict: true`, `strictPropertyInitialization: false` |
| Strict | `B12-mise-en-production/src/utilisateurs/utilisateurs.service.ts` | B03, B12 | `unknown`, vérification de forme |
| Strict | `B12-mise-en-production/src/auth/domain/session.ts` | B05, B12 | champ facultatif puis garantie |
| DTO et class-validator | `B12-mise-en-production/src/utilisateurs/dto/creer-utilisateur.dto.ts` | B03, B12 | `@Transform`, `@IsEmail`, `@Length` |
| DTO et class-validator | `B12-mise-en-production/src/catalogue/dto/creer-materiel.dto.ts` | B09, B12 | `@IsOptional`, `@IsIn` |
| DTO et class-validator | `B12-mise-en-production/src/catalogue/dto/pagination.dto.ts` | B04, B12 | `@Type`, `@IsInt`, `@Min`, `@Max` |

## 2. Ce que C01 ajoute, sans le recopier

C01 reprend les extraits dans `src/`, avec des commentaires qui indiquent le
fichier et le chapitre d'origine. Il ajoute trois choses absentes des chapitres
précédents :

1. des tests de **types** avec `expectTypeOf`, qui prouvent une signature à la
   compilation ;
2. un atelier minimal qui se lance sans PostgreSQL et sans Docker ;
3. quatre exercices dont les corrections sont testées.

## 3. Ce que C01 ne fait pas

- Il ne remplace pas la lecture de A01 à B12 : il les relit avec une loupe
  TypeScript.
- Il ne modifie aucune décision de conception : Argon2id, session de 8 heures,
  cookie `HttpOnly`/`SameSite=Lax`, 5 essais par 15 minutes, RFC 9457,
  TypeORM `1.1.4`, TypeScript `6.0.3`, `synchronize: false`.
- Il n'ajoute aucune dépendance npm : il réutilise les versions de B12.
