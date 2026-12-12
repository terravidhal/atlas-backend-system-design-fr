// Exercice 1 — corrigé.
//
// Énoncé : compter les matériels par état, en n'acceptant que les états connus.
// Voir EXERCICES.md pour les contraintes.

import type { MaterielVue } from '../01-types-interfaces/exemple.js';
import {
  ETATS_MATERIEL,
  type EtatMateriel,
} from '../05-unions-narrowing/exemple.js';

export function estEtatMateriel(valeur: string): valeur is EtatMateriel {
  return (ETATS_MATERIEL as readonly string[]).includes(valeur);
}

export function compterParEtat(
  materiels: readonly MaterielVue[],
): Record<EtatMateriel, number> {
  const compteur: Record<EtatMateriel, number> = {
    neuf: 0,
    bon: 0,
    use: 0,
  };

  for (const materiel of materiels) {
    if (estEtatMateriel(materiel.etat)) {
      compteur[materiel.etat] += 1;
    }
  }

  return compteur;
}
