import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { expectTypeOf } from 'vitest';
import {
  DEPOT_NOTES,
  type DepotNotes,
  DepotNotesMemoire,
  type Note,
  NotesModule,
  NotesService,
} from './exemple.js';

describe('classes et injection', () => {
  it('le module fournit un service qui crée et lit une note', async () => {
    const module = await Test.createTestingModule({
      imports: [NotesModule],
    }).compile();

    const service = module.get(NotesService);

    const creee = service.creer({ titre: 'Acheter du pain', contenu: 'Demain' });

    expect(creee.id).toBe(1);
    expect(service.lister()).toHaveLength(1);
    expect(service.trouver(creee.id).titre).toBe('Acheter du pain');
  });

  it('remplace le dépôt par une doublure de test', async () => {
    const note: Note = {
      id: 42,
      titre: 'Doublure',
      contenu: 'Aucune base',
      creeLe: '2026-12-06T10:00:00.000Z',
      modifieLe: '2026-12-06T10:00:00.000Z',
    };
    const fauxDepot: DepotNotes = {
      lister: () => [note],
      trouver: (id) => (id === 42 ? note : undefined),
      prochainId: () => 42,
      ajouter: (valeur) => valeur,
      enregistrer: (valeur) => valeur,
      supprimer: () => true,
    };

    const module = await Test.createTestingModule({
      providers: [
        NotesService,
        { provide: DEPOT_NOTES, useValue: fauxDepot },
      ],
    }).compile();

    const service = module.get(NotesService);

    expect(service.lister()).toEqual([note]);
    expect(service.trouver(42)).toBe(note);
  });

  it('remplace puis supprime une note', async () => {
    const module = await Test.createTestingModule({
      imports: [NotesModule],
    }).compile();

    const service = module.get(NotesService);
    const creee = service.creer({ titre: 'Titre', contenu: 'Contenu' });

    const remplacee = service.remplacer(creee.id, {
      titre: 'Nouveau titre',
      contenu: 'Nouveau contenu',
    });

    expect(remplacee.titre).toBe('Nouveau titre');
    expect(remplacee.contenu).toBe('Nouveau contenu');

    service.supprimer(creee.id);

    expect(() => service.trouver(creee.id)).toThrow(NotFoundException);
  });

  it('lève une exception Nest quand la note manque', async () => {
    const module = await Test.createTestingModule({
      imports: [NotesModule],
    }).compile();

    const service = module.get(NotesService);

    expect(() => service.trouver(999)).toThrow(NotFoundException);
  });

  it('une classe concrète respecte l’interface de dépôt', () => {
    expectTypeOf<DepotNotesMemoire>().toExtend<DepotNotes>();
    expectTypeOf(DEPOT_NOTES).toBeSymbol();
  });
});
