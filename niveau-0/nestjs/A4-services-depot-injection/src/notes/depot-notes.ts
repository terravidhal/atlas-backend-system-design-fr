import type { Note } from './note.interface.js';

// Un jeton d'injection est une valeur unique qui sert de nom au provider.
// On utilise un Symbol plutôt qu'une chaîne pour éviter les collisions :
// deux modules peuvent déclarer « depot-notes » sans se marcher dessus.
export const DEPOT_NOTES = Symbol('DEPOT_NOTES');

// Le dépôt décrit seulement ce dont le service a besoin pour stocker et
// retrouver des notes. Il ne dit pas si les données vivent en mémoire, dans
// PostgreSQL ou ailleurs : c'est le rôle de l'implémentation.
//
// Le service dépend de cette interface, jamais de la classe concrète.
// On peut donc remplacer le stockage par un faux dépôt dans les tests.
export interface DepotNotes {
  lister(): Note[];
  trouver(id: number): Note | undefined;
  prochainId(): number;
  ajouter(note: Note): Note;
  enregistrer(note: Note): Note;
  supprimer(id: number): boolean;
}
