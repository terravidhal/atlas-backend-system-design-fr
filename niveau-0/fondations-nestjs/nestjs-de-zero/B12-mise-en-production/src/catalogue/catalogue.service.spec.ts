import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import type { UtilisateurVue } from '../utilisateurs/domain/depot-utilisateur.js';
import { CatalogueService } from './catalogue.service.js';
import type { CreerMaterielDto } from './dto/creer-materiel.dto.js';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import type { ModifierMaterielDto } from './dto/modifier-materiel.dto.js';
import type {
  ChangementsMateriel,
  DepotMateriel,
  EtatMateriel,
  FiltresMateriels,
  MaterielGestion,
  MaterielVue,
  NouveauMateriel,
  PageMateriels,
  TriMateriel,
} from './domain/depot-materiel.js';

// Doublure de test : elle respecte le contrat du dépôt, sans base de données.
class DepotMaterielFake implements DepotMateriel {
  readonly appels: FiltresMateriels[] = [];

  constructor(private readonly donnees: MaterielVue[]) {}

  async listerVisibles(
    filtres: FiltresMateriels,
  ): Promise<PageMateriels> {
    this.appels.push(filtres);
    let filtrees = this.donnees;

    if (filtres.categorie) {
      filtrees = filtrees.filter((materiel) =>
        materiel.categories.some(
          (categorie) => categorie.slug === filtres.categorie,
        ),
      );
    }

    if (filtres.etat) {
      filtrees = filtrees.filter(
        (materiel) => materiel.etat === filtres.etat,
      );
    }

    if (filtres.q) {
      const recherche = filtres.q.toLowerCase();
      filtrees = filtrees.filter((materiel) =>
        `${materiel.nom} ${materiel.description ?? ''}`
          .toLowerCase()
          .includes(recherche),
      );
    }

    if (filtres.tri === 'nom') {
      filtrees = [...filtrees].sort((a, b) =>
        a.nom.toLowerCase().localeCompare(b.nom.toLowerCase()),
      );
    }

    const debut = (filtres.page - 1) * filtres.taille;

    return {
      elements: filtrees.slice(debut, debut + filtres.taille),
      total: filtrees.length,
    };
  }

  async trouverVisibleParId(id: number): Promise<MaterielVue | null> {
    return this.donnees.find((materiel) => materiel.id === id) ?? null;
  }

  async trouverPourGestion(id: number): Promise<MaterielGestion | null> {
    const materiel = this.donnees.find((ligne) => ligne.id === id);

    return materiel
      ? { id: materiel.id, proprietaireId: materiel.proprietaireId }
      : null;
  }

  async creer(donnees: NouveauMateriel): Promise<MaterielVue> {
    const id =
      Math.max(0, ...this.donnees.map((materiel) => materiel.id)) + 1;
    const vue: MaterielVue = {
      id,
      proprietaireId: donnees.proprietaireId,
      proprietaire: { id: donnees.proprietaireId, nom: 'Propriétaire' },
      nom: donnees.nom,
      etat: donnees.etat,
      description: donnees.description,
      categories: [],
      creeLe: new Date('2026-12-06T10:00:00Z'),
    };
    this.donnees.push(vue);

    return vue;
  }

  async modifier(
    id: number,
    changements: ChangementsMateriel,
  ): Promise<MaterielVue> {
    const index = this.donnees.findIndex((materiel) => materiel.id === id);
    const actuel = this.donnees[index];

    if (!actuel) {
      throw new Error(`Matériel ${id} absent de la doublure.`);
    }

    const modifie: MaterielVue = { ...actuel };

    if (changements.nom !== undefined) {
      modifie.nom = changements.nom;
    }

    if (changements.etat !== undefined) {
      modifie.etat = changements.etat;
    }

    if (changements.description !== undefined) {
      modifie.description = changements.description;
    }

    this.donnees[index] = modifie;

    return modifie;
  }

  async supprimer(id: number): Promise<void> {
    const index = this.donnees.findIndex((materiel) => materiel.id === id);

    if (index !== -1) {
      this.donnees.splice(index, 1);
    }
  }
}

const perceuse: MaterielVue = {
  id: 1,
  proprietaireId: 10,
  proprietaire: { id: 10, nom: 'Camille' },
  nom: 'Perceuse',
  etat: 'bon',
  description: 'Avec sa boîte.',
  categories: [{ id: 1, nom: 'Outillage', slug: 'outillage' }],
  creeLe: new Date('2026-12-04T10:00:00Z'),
};

const echelle: MaterielVue = {
  id: 2,
  proprietaireId: 10,
  proprietaire: { id: 10, nom: 'Camille' },
  nom: 'Échelle',
  etat: 'bon',
  description: null,
  categories: [
    { id: 1, nom: 'Outillage', slug: 'outillage' },
    { id: 3, nom: 'Jardin', slug: 'jardin' },
  ],
  creeLe: new Date('2026-12-04T11:00:00Z'),
};

const raclette: MaterielVue = {
  id: 3,
  proprietaireId: 11,
  proprietaire: { id: 11, nom: 'Alex' },
  nom: 'Machine à raclette',
  etat: 'neuf',
  description: null,
  categories: [{ id: 2, nom: 'Cuisine', slug: 'cuisine' }],
  creeLe: new Date('2026-12-04T12:00:00Z'),
};

function pagination(
  page = 1,
  taille = 10,
  categorie?: string,
  q?: string,
  etat?: EtatMateriel,
  tri: TriMateriel = 'recent',
): ListerMaterielsDto {
  return { page, taille, categorie, q, etat, tri } as ListerMaterielsDto;
}

describe('CatalogueService', () => {
  it('pagine les matériels fournis par le dépôt', async () => {
    const service = new CatalogueService(
      new DepotMaterielFake([perceuse, echelle, raclette]),
    );

    const resultat = await service.listerMateriels(pagination(1, 2));

    expect(resultat.elements).toHaveLength(2);
    expect(resultat.pagination).toEqual({
      page: 1,
      taille: 2,
      total: 3,
      nombre_pages: 2,
    });
  });

  it('renvoie la dernière page partielle', async () => {
    const service = new CatalogueService(
      new DepotMaterielFake([perceuse, echelle, raclette]),
    );

    const resultat = await service.listerMateriels(pagination(2, 2));

    expect(resultat.elements.map((m) => m.nom)).toEqual([
      'Machine à raclette',
    ]);
  });

  it('transmet la catégorie au dépôt', async () => {
    const depot = new DepotMaterielFake([perceuse, echelle, raclette]);
    const service = new CatalogueService(depot);

    const resultat = await service.listerMateriels(
      pagination(1, 10, 'outillage'),
    );

    expect(depot.appels).toEqual([
      {
        page: 1,
        taille: 10,
        categorie: 'outillage',
        q: undefined,
        etat: undefined,
        tri: 'recent',
      },
    ]);
    expect(resultat.elements.map((m) => m.nom)).toEqual([
      'Perceuse',
      'Échelle',
    ]);
    expect(resultat.pagination.total).toBe(2);
  });

  it('transmet la recherche, l’état et le tri au dépôt', async () => {
    const depot = new DepotMaterielFake([perceuse, echelle, raclette]);
    const service = new CatalogueService(depot);

    const resultat = await service.listerMateriels(
      pagination(1, 10, undefined, 'perceuse', 'bon', 'nom'),
    );

    expect(depot.appels[0]).toMatchObject({
      page: 1,
      taille: 10,
      q: 'perceuse',
      etat: 'bon',
      tri: 'nom',
    });
    expect(resultat.elements.map((m) => m.nom)).toEqual(['Perceuse']);
  });

  it('trie la page par nom quand le tri le demande', async () => {
    const scie: MaterielVue = { ...perceuse, id: 4, nom: 'Scie' };
    const machine: MaterielVue = {
      ...perceuse,
      id: 5,
      nom: 'Machine à raclette',
    };
    const depot = new DepotMaterielFake([scie, perceuse, machine]);
    const service = new CatalogueService(depot);

    const resultat = await service.listerMateriels(
      pagination(1, 10, undefined, undefined, undefined, 'nom'),
    );

    expect(resultat.elements.map((m) => m.nom)).toEqual([
      'Machine à raclette',
      'Perceuse',
      'Scie',
    ]);
  });

  it('renvoie un matériel visible par son identifiant', async () => {
    const service = new CatalogueService(new DepotMaterielFake([perceuse]));

    await expect(service.trouverMateriel(1)).resolves.toEqual(perceuse);
  });

  it('lève NotFoundException quand le matériel est absent', async () => {
    const service = new CatalogueService(new DepotMaterielFake([perceuse]));

    await expect(service.trouverMateriel(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('crée un matériel au nom de l’utilisateur connecté', async () => {
    const depot = new DepotMaterielFake([]);
    const service = new CatalogueService(depot);
    const dto: CreerMaterielDto = {
      nom: '  Scie  ',
      etat: 'bon',
      description: '  Une scie à main.  ',
    };

    const vue = await service.creerMateriel(
      utilisateur({ id: 42 }),
      dto,
    );

    expect(vue.proprietaireId).toBe(42);
    expect(vue.nom).toBe('Scie');
    expect(vue.description).toBe('Une scie à main.');
  });

  it('accepte une création sans description', async () => {
    const depot = new DepotMaterielFake([]);
    const service = new CatalogueService(depot);

    const vue = await service.creerMateriel(utilisateur({ id: 42 }), {
      nom: 'Scie',
      etat: 'bon',
    } as CreerMaterielDto);

    expect(vue.description).toBeNull();
  });

  it('laisse le propriétaire modifier son matériel', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    const vue = await service.modifierMateriel(
      perceuse.id,
      utilisateur({ id: perceuse.proprietaireId }),
      { nom: 'Perceuse sans fil' },
    );

    expect(vue.nom).toBe('Perceuse sans fil');
  });

  it('nettoie une description modifiée et accepte null', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);
    const proprietaire = utilisateur({ id: perceuse.proprietaireId });

    const avecEspaces = await service.modifierMateriel(
      perceuse.id,
      proprietaire,
      { description: '  Une description.  ' },
    );
    expect(avecEspaces.description).toBe('Une description.');

    const effacee = await service.modifierMateriel(
      perceuse.id,
      proprietaire,
      { description: null },
    );
    expect(effacee.description).toBeNull();
  });

  it('refuse avec 403 un utilisateur qui n’est pas propriétaire', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    const erreur = await service
      .modifierMateriel(perceuse.id, utilisateur({ id: 999 }), {
        nom: 'Volée',
      })
      .catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(ForbiddenException);
    expect((erreur as ForbiddenException).getResponse()).toMatchObject({
      type: 'https://exemple.test/problem/acces-refuse',
      title: 'Accès refusé',
      status: 403,
    });
  });

  it('autorise un administrateur à modifier le matériel d’un autre', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    const vue = await service.modifierMateriel(
      perceuse.id,
      utilisateur({ id: 999, role: 'admin' }),
      { etat: 'neuf' },
    );

    expect(vue.etat).toBe('neuf');
  });

  it('refuse une modification vide après avoir vérifié les droits', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    await expect(
      service.modifierMateriel(
        perceuse.id,
        utilisateur({ id: perceuse.proprietaireId }),
        {} as ModifierMaterielDto,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('laisse le propriétaire retirer son matériel', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    await service.supprimerMateriel(
      perceuse.id,
      utilisateur({ id: perceuse.proprietaireId }),
    );

    await expect(
      depot.trouverVisibleParId(perceuse.id),
    ).resolves.toBeNull();
  });

  it('refuse avec 403 le retrait par un autre utilisateur', async () => {
    const depot = new DepotMaterielFake([perceuse]);
    const service = new CatalogueService(depot);

    await expect(
      service.supprimerMateriel(perceuse.id, utilisateur({ id: 999 })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('renvoie 404 avant de parler de droits si le matériel est absent', async () => {
    const service = new CatalogueService(new DepotMaterielFake([]));

    await expect(
      service.supprimerMateriel(999, utilisateur({ id: 999 })),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

function utilisateur(champs: Partial<UtilisateurVue> = {}): UtilisateurVue {
  return {
    id: 10,
    email: 'camille@exemple.test',
    nom: 'Camille',
    role: 'utilisateur',
    statut: 'actif',
    creeLe: new Date('2026-12-05T10:00:00Z'),
    ...champs,
  };
}
