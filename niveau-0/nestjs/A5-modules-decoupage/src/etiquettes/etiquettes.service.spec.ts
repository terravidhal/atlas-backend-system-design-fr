import { NotFoundException } from '@nestjs/common';
import { HorlogeService } from '../partage/horloge.service.js';
import type { DepotEtiquettes } from './depot-etiquettes.js';
import type { Etiquette } from './etiquette.interface.js';
import { EtiquettesService } from './etiquettes.service.js';

class HorlogeFixe extends HorlogeService {
  override maintenant(): string {
    return '2026-12-04T10:00:00.000Z';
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

describe('EtiquettesService', () => {
  let depot: FauxDepotEtiquettes;
  let service: EtiquettesService;

  beforeEach(() => {
    depot = new FauxDepotEtiquettes();
    service = new EtiquettesService(depot, new HorlogeFixe());
  });

  it('crée une étiquette avec la couleur par défaut', () => {
    const etiquette = service.creer({ nom: 'Travail' });

    expect(etiquette).toMatchObject({
      id: 1,
      nom: 'Travail',
      couleur: '#6b7280',
      creeLe: '2026-12-04T10:00:00.000Z',
    });
  });

  it('nettoie les espaces autour du nom', () => {
    const etiquette = service.creer({ nom: '  Maison  ' });

    expect(etiquette.nom).toBe('Maison');
  });

  it('conserve la couleur fournie', () => {
    const etiquette = service.creer({
      nom: 'Urgent',
      couleur: '#ff0000',
    });

    expect(etiquette.couleur).toBe('#ff0000');
  });

  it('lève une NotFoundException pour une étiquette absente', () => {
    expect(() => service.trouver(42)).toThrow(NotFoundException);
  });

  it('remplace le nom et met à jour la date de modification', () => {
    const creee = service.creer({ nom: 'Avant' });
    const remplacee = service.remplacer(creee.id, { nom: 'Après' });

    expect(remplacee.nom).toBe('Après');
    expect(remplacee.creeLe).toBe(creee.creeLe);
  });

  it('supprime une étiquette existante', () => {
    const creee = service.creer({ nom: 'À supprimer' });

    service.supprimer(creee.id);

    expect(service.lister()).toEqual([]);
  });
});
