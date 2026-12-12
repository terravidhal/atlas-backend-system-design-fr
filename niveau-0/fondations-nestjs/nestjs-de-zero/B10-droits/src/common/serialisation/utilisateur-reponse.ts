import { Exclude, Expose } from 'class-transformer';

// Forme d'un utilisateur dans une réponse HTTP.
//
// Le décorateur posé sur la classe exclut tous les champs par défaut. Seuls
// ceux marqués `@Expose()` sont écrits dans le JSON. Cette règle est plus sûre
// qu'une liste d'exclusions : un champ ajouté plus tard ne sort pas par
// accident.
@Exclude()
export class UtilisateurReponse {
  @Expose()
  id!: number;

  @Expose()
  email!: string;

  @Expose()
  nom!: string;

  @Expose()
  role!: string;

  @Expose()
  statut!: string;

  // `name` change le nom du champ dans le JSON, sans renommer la propriété
  // TypeScript. Le contrat OpenAPI utilise le snake_case `cree_le`.
  @Expose({ name: 'cree_le' })
  creeLe!: string;

  // Ce champ peut exister dans l'objet reçu, par exemple quand il vient d'une
  // entité complète. Comme il n'est pas `@Expose()`, il n'est jamais écrit
  // dans la réponse. C'est la dernière barrière avant l'envoi.
  motDePasseHash?: string;

  constructor(partiel: Partial<UtilisateurReponse> = {}) {
    Object.assign(this, partiel);
  }
}
