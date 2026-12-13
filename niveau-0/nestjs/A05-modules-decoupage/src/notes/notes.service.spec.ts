import { NotFoundException } from '@nestjs/common';
import { EtiquettesService } from '../etiquettes/etiquettes.service.js';
import type { DepotEtiquettes } from '../etiquettes/depot-etiquettes.js';
import type { Etiquette } from '../etiquettes/etiquette.interface.js';
import { HorlogeService } from '../partage/horloge.service.js';
import type { DepotNotes } from './depot-notes.js';
import type { Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

class HorlogeFixe extends HorlogeService {
  readonly instant = '2026-12-04T10:00:00.000Z';

  override maintenant(): string {
    return this.instant;
  }
}

class FauxDepotNotes implements DepotNotes {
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

class FauxDepotEtiquettes implements DepotEtiquettes {
  readonly etiquettes: Etiquette[] = [];
  prochainIdentifiant = 1;

  lister(): Etiquette[] {
    return [...this.etiquettes];
  }

  trouver(id: number): Etiquette | undefined {
    return this.etiquettes.find((etiquette) => etiquette.id === id);
  }

  prochainId(): number {
    return this.prochainIdentifiant;
  }

  ajouter(etiquette: Etiquette): Etiquette {
    this.etiquettes.push(etiquette);
    this.prochainIdentifiant += 1;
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

// Le service des notes dépend maintenant de trois collaborateurs :
// un dépôt de notes, une horloge et le service des étiquettes.
// Les tests les remplacent tous les trois par des doublures simples.
describe('NotesService et ses collaborateurs', () => {
  let depot: FauxDepotNotes;
  let depotEtiquettes: FauxDepotEtiquettes;
  let etiquettes: EtiquettesService;
  let service: NotesService;

  beforeEach(() => {
    const horloge = new HorlogeFixe();
    depot = new FauxDepotNotes();
    depotEtiquettes = new FauxDepotEtiquettes();
    etiquettes = new EtiquettesService(depotEtiquettes, horloge);
    service = new NotesService(depot, horloge, etiquettes);
  });

  it('crée une note sans étiquette quand la liste est absente', () => {
    const note = service.creer({ titre: 'Titre', contenu: 'Contenu' });

    expect(note.etiquetteIds).toEqual([]);
    expect(note.creeLe).toBe('2026-12-04T10:00:00.000Z');
  });

  it('accepte une étiquette qui existe', () => {
    const etiquette = etiquettes.creer({ nom: 'Travail' });

    const note = service.creer({
      titre: 'Titre',
      contenu: 'Contenu',
      etiquetteIds: [etiquette.id],
    });

    expect(note.etiquetteIds).toEqual([etiquette.id]);
  });

  it('refuse une étiquette inconnue', () => {
    expect(() =>
      service.creer({
        titre: 'Titre',
        contenu: 'Contenu',
        etiquetteIds: [999],
      }),
    ).toThrow(NotFoundException);
  });

  it('remplace les étiquettes lors d’un PUT', () => {
    const travail = etiquettes.creer({ nom: 'Travail' });
    const maison = etiquettes.creer({ nom: 'Maison' });
    const note = service.creer({
      titre: 'Titre',
      contenu: 'Contenu',
      etiquetteIds: [travail.id],
    });

    const remplacee = service.remplacer(note.id, {
      titre: 'Titre',
      contenu: 'Contenu',
      etiquetteIds: [maison.id],
    });

    expect(remplacee.etiquetteIds).toEqual([maison.id]);
  });

  it('lève une NotFoundException pour une note absente', () => {
    expect(() => service.trouver(42)).toThrow(NotFoundException);
  });

  it('lève une NotFoundException quand la suppression échoue', () => {
    expect(() => service.supprimer(999)).toThrow(NotFoundException);
  });
});
