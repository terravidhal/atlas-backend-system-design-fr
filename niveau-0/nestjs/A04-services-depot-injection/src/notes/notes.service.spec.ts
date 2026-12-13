import { NotFoundException } from '@nestjs/common';
import type { DepotNotes } from './depot-notes.js';
import type { Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

// Faux dépôt : une doublure de test qui garde les notes en mémoire et
// enregistre les appels reçus. Il respecte l'interface DepotNotes comme le
// vrai dépôt, mais il est plus simple à observer.
class FauxDepotNotes implements DepotNotes {
  readonly notes: Note[] = [];
  readonly idsDemandes: number[] = [];
  readonly notesEnregistrees: Note[] = [];
  prochainIdentifiant = 1;

  lister(): Note[] {
    return [...this.notes];
  }

  trouver(id: number): Note | undefined {
    this.idsDemandes.push(id);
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
    this.notesEnregistrees.push(note);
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

// Tests unitaires du service : on ne démarre ni Nest ni HTTP.
// On construit le service avec un faux dépôt pour contrôler les entrées et
// observer les sorties. C'est possible parce que le service dépend d'une
// interface, pas d'une classe concrète.
describe('NotesService avec un faux dépôt', () => {
  let depot: FauxDepotNotes;
  let service: NotesService;

  beforeEach(() => {
    depot = new FauxDepotNotes();
    service = new NotesService(depot);
  });

  it('demande le prochain identifiant au dépôt lors de la création', () => {
    depot.prochainIdentifiant = 42;

    const note = service.creer({ titre: 'Courses', contenu: 'Du pain' });

    expect(note.id).toBe(42);
    expect(depot.notes).toEqual([note]);
  });

  it('remplit les dates de création et de modification', () => {
    const note = service.creer({ titre: 'Titre', contenu: 'Contenu' });

    expect(Number.isNaN(Date.parse(note.creeLe))).toBe(false);
    expect(note.modifieLe).toBe(note.creeLe);
  });

  it('lève une NotFoundException quand le dépôt ne trouve rien', () => {
    expect(() => service.trouver(7)).toThrow(NotFoundException);
    expect(depot.idsDemandes).toContain(7);
  });

  it('met à jour la note et demande au dépôt de l’enregistrer', () => {
    const creee = service.creer({ titre: 'Avant', contenu: 'Ancien' });

    const remplacee = service.remplacer(creee.id, {
      titre: 'Après',
      contenu: 'Nouveau',
    });

    expect(remplacee.titre).toBe('Après');
    expect(remplacee.contenu).toBe('Nouveau');
    expect(depot.notesEnregistrees).toContain(remplacee);
  });

  it('lève une NotFoundException quand la suppression échoue', () => {
    expect(() => service.supprimer(999)).toThrow(NotFoundException);
  });

  it('supprime une note existante sans lever d’erreur', () => {
    const creee = service.creer({ titre: 'À supprimer', contenu: '...' });

    expect(() => service.supprimer(creee.id)).not.toThrow();
    expect(service.lister()).toEqual([]);
  });
});
