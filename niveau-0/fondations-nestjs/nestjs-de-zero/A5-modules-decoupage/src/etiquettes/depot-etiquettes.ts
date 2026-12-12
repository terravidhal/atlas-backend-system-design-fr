import type { Etiquette } from './etiquette.interface.js';

// Jeton d'injection du dépôt des étiquettes.
// Il est distinct de DEPOT_NOTES : chaque dépôt a son propre contrat.
export const DEPOT_ETIQUETTES = Symbol('DEPOT_ETIQUETTES');

export interface DepotEtiquettes {
  lister(): Etiquette[];
  trouver(id: number): Etiquette | undefined;
  prochainId(): number;
  ajouter(etiquette: Etiquette): Etiquette;
  enregistrer(etiquette: Etiquette): Etiquette;
  supprimer(id: number): boolean;
}
