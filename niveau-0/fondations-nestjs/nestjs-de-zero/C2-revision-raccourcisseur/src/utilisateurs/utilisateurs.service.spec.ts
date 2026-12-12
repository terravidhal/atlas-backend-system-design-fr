import { ConflictException, NotFoundException } from '@nestjs/common';
import type { CreerUtilisateurDto } from './dto/creer-utilisateur.dto.js';
import type {
  DepotUtilisateur,
  NouvelUtilisateur,
  UtilisateurDetail,
  UtilisateurVue,
} from './domain/depot-utilisateur.js';
import type { HacheurMotDePasse } from './domain/hacheur-mot-de-passe.js';
import { UtilisateursService } from './utilisateurs.service.js';

class DepotUtilisateurFake implements DepotUtilisateur {
  readonly creations: NouvelUtilisateur[] = [];
  readonly utilisateurs: UtilisateurVue[] = [];
  readonly hashes: string[] = [];

  async trouverParEmail(email: string): Promise<UtilisateurVue | null> {
    return this.utilisateurs.find((u) => u.email === email) ?? null;
  }

  async trouverDetailParEmail(
    email: string,
  ): Promise<UtilisateurDetail | null> {
    const vue = this.utilisateurs.find((u) => u.email === email);

    if (!vue) {
      return null;
    }

    return {
      ...vue,
      motDePasseHash: this.hashes[vue.id - 1] ?? 'hash-inconnu',
    };
  }

  async trouverParId(id: number): Promise<UtilisateurDetail | null> {
    const vue = this.utilisateurs.find((u) => u.id === id);

    if (!vue) {
      return null;
    }

    return {
      ...vue,
      motDePasseHash: this.hashes[id - 1] ?? 'hash-inconnu',
    };
  }

  async trouverVueParId(id: number): Promise<UtilisateurVue | null> {
    return this.utilisateurs.find((u) => u.id === id) ?? null;
  }

  async lister(
    page: number,
    taille: number,
  ): Promise<{ elements: UtilisateurVue[]; total: number }> {
    const debut = (page - 1) * taille;

    return {
      elements: this.utilisateurs.slice(debut, debut + taille),
      total: this.utilisateurs.length,
    };
  }

  async creer(donnees: NouvelUtilisateur): Promise<UtilisateurVue> {
    this.creations.push(donnees);

    const vue: UtilisateurVue = {
      id: this.utilisateurs.length + 1,
      email: donnees.email,
      nom: donnees.nom,
      role: 'utilisateur',
      statut: 'actif',
      creeLe: new Date('2026-12-05T10:00:00Z'),
    };
    this.utilisateurs.push(vue);
    this.hashes.push(donnees.motDePasseHash);

    return vue;
  }
}

class HacheurFactice implements HacheurMotDePasse {
  readonly appels: string[] = [];

  async hacher(motDePasse: string): Promise<string> {
    this.appels.push(motDePasse);
    return `hash-argon2-factice:${motDePasse}`;
  }

  async verifier(empreinte: string, motDePasse: string): Promise<boolean> {
    return empreinte === `hash-argon2-factice:${motDePasse}`;
  }

  async verifierFactice(): Promise<void> {
    return undefined;
  }
}

function dtoValide(
  champs: Partial<CreerUtilisateurDto> = {},
): CreerUtilisateurDto {
  return {
    email: 'camille@exemple.test',
    nom: 'Camille',
    mot_de_passe: 'un-mot-de-passe-de-12-caracteres',
    ...champs,
  } as CreerUtilisateurDto;
}

describe('UtilisateursService', () => {
  it('normalise l’email et le nom avant de créer le compte', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    const vue = await service.creer(
      dtoValide({ email: '  Camille@Exemple.Test ', nom: '  Camille  ' }),
    );

    expect(vue.email).toBe('camille@exemple.test');
    expect(vue.nom).toBe('Camille');
    expect(depot.creations[0]?.email).toBe('camille@exemple.test');
  });

  it('ne stocke jamais le mot de passe en clair', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);
    const motDePasse = 'un-mot-de-passe-de-12-caracteres';

    await service.creer(dtoValide({ mot_de_passe: motDePasse }));

    expect(hacheur.appels).toEqual([motDePasse]);
    expect(depot.creations[0]?.motDePasseHash).not.toBe(motDePasse);
    expect(depot.creations[0]?.motDePasseHash).toBe(
      `hash-argon2-factice:${motDePasse}`,
    );
  });

  it('refuse un email déjà utilisé avec un conflit clair', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    await service.creer(dtoValide());
    const erreur = await service
      .creer(dtoValide({ email: '  CAMILLE@exemple.test  ' }))
      .catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(ConflictException);
    expect((erreur as ConflictException).getResponse()).toMatchObject({
      status: 409,
      title: 'Email déjà utilisé',
    });
    // Le doublon est détecté avant le calcul du hash.
    expect(hacheur.appels).toHaveLength(1);
  });

  it('traduit une violation UNIQUE de PostgreSQL en conflit', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    // On simule la course entre deux requêtes : la recherche ne voit rien,
    // mais l'insertion échoue sur l'index unique.
    depot.creer = async () => {
      throw { code: '23505', constraint: 'utilisateur_email_normalise_cle' };
    };

    await expect(service.creer(dtoValide())).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('laisse remonter les autres erreurs de base', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);
    const panne = new Error('base indisponible');

    depot.creer = async () => {
      throw panne;
    };

    await expect(service.creer(dtoValide())).rejects.toBe(panne);
  });

  it('renvoie le détail interne, hash compris', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    await service.creer(dtoValide());

    await expect(service.trouverProfil(1)).resolves.toMatchObject({
      email: 'camille@exemple.test',
      motDePasseHash: 'hash-argon2-factice:un-mot-de-passe-de-12-caracteres',
    });
  });

  it('lève NotFoundException pour un profil inconnu', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    await expect(service.trouverProfil(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('ne transforme pas une erreur textuelle en conflit', async () => {
    // Arrange : une panne qui n'a rien d'une erreur SQL.
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);
    const panne = 'panne-textuelle';
    depot.creer = async () => {
      throw panne;
    };

    // Act
    const resultat = await service.creer(dtoValide()).catch((e: unknown) => e);

    // Assert
    expect(resultat).toBe(panne);
  });

  it('ne transforme pas une erreur nulle en conflit', async () => {
    // Arrange : `typeof null` vaut `object`, il faut donc un test dédié.
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);
    depot.creer = async () => {
      throw null;
    };

    // Act
    const resultat = await service.creer(dtoValide()).catch((e: unknown) => e);

    // Assert
    expect(resultat).toBeNull();
  });

  it('liste des vues publiques paginées', async () => {
    const depot = new DepotUtilisateurFake();
    const hacheur = new HacheurFactice();
    const service = new UtilisateursService(depot, hacheur);

    await service.creer(dtoValide());
    const page = await service.lister(1, 10);

    expect(page.total).toBe(1);
    expect(page.elements[0]).toMatchObject({
      email: 'camille@exemple.test',
      role: 'utilisateur',
    });
    expect(page.elements[0]).not.toHaveProperty('motDePasseHash');
  });
});
