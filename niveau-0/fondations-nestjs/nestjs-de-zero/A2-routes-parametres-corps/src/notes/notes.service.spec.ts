import { NotFoundException } from '@nestjs/common';
import { NotesService } from './notes.service.js';

// Tests unitaires du service : on l'instancie directement, sans Nest et sans
// HTTP. Ils prouvent les règles de stockage, pas le branchement des routes.
describe('NotesService', () => {
  let service: NotesService;

  beforeEach(() => {
    service = new NotesService();
  });

  it('crée une note avec un identifiant et des dates ISO', () => {
    const note = service.creer({
      titre: 'Courses',
      contenu: 'Acheter du pain et du café',
    });

    expect(note.id).toBe(1);
    expect(note.titre).toBe('Courses');
    expect(note.contenu).toBe('Acheter du pain et du café');
    expect(note.creeLe).toBe(note.modifieLe);
    expect(Number.isNaN(Date.parse(note.creeLe))).toBe(false);
  });

  it('liste les notes dans leur ordre de création', () => {
    service.creer({ titre: 'Première', contenu: 'Un' });
    service.creer({ titre: 'Deuxième', contenu: 'Deux' });

    expect(service.lister().map((note) => note.id)).toEqual([1, 2]);
  });

  it('trouve une note par son identifiant', () => {
    const creee = service.creer({ titre: 'Titre', contenu: 'Contenu' });

    expect(service.trouver(creee.id)).toEqual(creee);
  });

  it('lève une NotFoundException pour une note absente', () => {
    expect(() => service.trouver(42)).toThrow(NotFoundException);
  });

  it('remplace le titre et le contenu puis met à jour la date', () => {
    const creee = service.creer({ titre: 'Avant', contenu: 'Ancien' });

    const remplacee = service.remplacer(creee.id, {
      titre: 'Après',
      contenu: 'Nouveau',
    });

    expect(remplacee.titre).toBe('Après');
    expect(remplacee.contenu).toBe('Nouveau');
    expect(remplacee.creeLe).toBe(creee.creeLe);
    expect(Date.parse(remplacee.modifieLe)).toBeGreaterThanOrEqual(
      Date.parse(creee.creeLe),
    );
  });

  it('supprime une note existante', () => {
    const creee = service.creer({ titre: 'À supprimer', contenu: '...' });

    service.supprimer(creee.id);

    expect(service.lister()).toEqual([]);
  });

  it('lève une NotFoundException quand on supprime une note absente', () => {
    expect(() => service.supprimer(999)).toThrow(NotFoundException);
  });
});
