import { Injectable } from '@nestjs/common';
import type { DepotEtiquettes } from './depot-etiquettes.js';
import type { Etiquette } from './etiquette.interface.js';

// Même principe que DepotNotesMemoire, mais pour les étiquettes.
// Chaque module possède son propre dépôt : les données ne sont pas
// mélangées dans un service global.
@Injectable()
export class DepotEtiquettesMemoire implements DepotEtiquettes {
  private readonly etiquettes: Etiquette[] = [];
  private prochain = 1;

  lister(): Etiquette[] {
    return [...this.etiquettes];
  }

  trouver(id: number): Etiquette | undefined {
    return this.etiquettes.find((etiquette) => etiquette.id === id);
  }

  prochainId(): number {
    return this.prochain;
  }

  ajouter(etiquette: Etiquette): Etiquette {
    this.etiquettes.push(etiquette);
    this.prochain += 1;
    return etiquette;
  }

  enregistrer(etiquette: Etiquette): Etiquette {
    return etiquette;
  }

  supprimer(id: number): boolean {
    const index = this.etiquettes.findIndex(
      (etiquette) => etiquette.id === id,
    );

    if (index === -1) {
      return false;
    }

    this.etiquettes.splice(index, 1);
    return true;
  }
}
