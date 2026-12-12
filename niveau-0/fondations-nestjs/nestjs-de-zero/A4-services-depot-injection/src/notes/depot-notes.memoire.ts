import { Injectable } from '@nestjs/common';
import type { DepotNotes } from './depot-notes.js';
import type { Note } from './note.interface.js';

// Implémentation du dépôt en mémoire.
// Elle respecte l'interface DepotNotes, donc le service ne sait pas que les
// données sont dans un tableau. Au chapitre B2, on écrira une autre
// implémentation avec une vraie base, sans changer le service.
@Injectable()
export class DepotNotesMemoire implements DepotNotes {
  private readonly notes: Note[] = [];
  private prochain = 1;

  lister(): Note[] {
    // On renvoie une copie pour que l'appelant ne modifie pas la liste interne.
    return [...this.notes];
  }

  trouver(id: number): Note | undefined {
    return this.notes.find((note) => note.id === id);
  }

  prochainId(): number {
    return this.prochain;
  }

  ajouter(note: Note): Note {
    this.notes.push(note);
    this.prochain += 1;
    return note;
  }

  enregistrer(note: Note): Note {
    // En mémoire, l'objet est déjà dans le tableau : il n'y a rien à recopier.
    // Une implémentation SQL ferait ici un UPDATE.
    return note;
  }

  supprimer(id: number): boolean {
    const index = this.notes.findIndex((note) => note.id === id);

    if (index === -1) {
      return false;
    }

    this.notes.splice(index, 1);
    return true;
  }
}
