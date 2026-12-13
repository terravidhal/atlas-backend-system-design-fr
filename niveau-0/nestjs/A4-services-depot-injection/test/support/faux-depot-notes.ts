import type { DepotNotes } from '../../src/notes/depot-notes.js';
import type { Note } from '../../src/notes/note.interface.js';

// Faux dépôt partagé par les tests e2e du chapitre.
// Il permet de vérifier que l'application utilise bien le provider qu'on lui
// donne, sans dépendre du tableau privé du vrai dépôt mémoire.
export class FauxDepotNotes implements DepotNotes {
  readonly notes: Note[] = [];
  prochainIdentifiant = 1;

  lister(): Note[] {
    return [...this.notes];
  }

  trouver(id: number): Note | undefined {
    return this.notes.find((note) => note.id === id);
  }

  prochainId(): number {
    return this.prochainIdentifiant;
  }

  ajouter(note: Note): Note {
    this.notes.push(note);
    this.prochainIdentifiant += 1;
    return note;
  }

  enregistrer(note: Note): Note {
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
