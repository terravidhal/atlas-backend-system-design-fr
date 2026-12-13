import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { accesRefuse } from '../common/erreurs/acces-refuse.js';
import type { UtilisateurVue } from '../utilisateurs/domain/depot-utilisateur.js';
import type { CreerMaterielDto } from './dto/creer-materiel.dto.js';
import type { ListerMaterielsDto } from './dto/lister-materiels.dto.js';
import type { ModifierMaterielDto } from './dto/modifier-materiel.dto.js';
import {
  DEPOT_MATERIEL,
  type ChangementsMateriel,
  type DepotMateriel,
  type MaterielVue,
} from './domain/depot-materiel.js';
import type { ResultatPagine } from './domain/resultat-pagine.js';

@Injectable()
export class CatalogueService {
  constructor(
    @Inject(DEPOT_MATERIEL)
    private readonly depot: DepotMateriel,
  ) {}

  async listerMateriels(
    pagination: ListerMaterielsDto,
  ): Promise<ResultatPagine<MaterielVue>> {
    const { elements, total } = await this.depot.listerVisibles(
      pagination.page,
      pagination.taille,
      pagination.categorie,
    );

    // Le nombre de pages est arrondi au-dessus : 5 éléments par page de 2
    // donnent 3 pages, pas 2.
    return {
      elements,
      pagination: {
        page: pagination.page,
        taille: pagination.taille,
        total,
        nombre_pages: Math.ceil(total / pagination.taille),
      },
    };
  }

  async trouverMateriel(id: number): Promise<MaterielVue> {
    const materiel = await this.depot.trouverVisibleParId(id);

    if (!materiel) {
      throw new NotFoundException(`Aucun matériel visible avec l'identifiant ${id}.`);
    }

    return materiel;
  }

  // Création : le propriétaire est toujours l'utilisateur de la session.
  async creerMateriel(
    utilisateur: UtilisateurVue,
    dto: CreerMaterielDto,
  ): Promise<MaterielVue> {
    return this.depot.creer({
      proprietaireId: utilisateur.id,
      nom: dto.nom.trim(),
      etat: dto.etat,
      description: dto.description?.trim() || null,
    });
  }

  // Modification : le propriétaire ou un administrateur seulement.
  async modifierMateriel(
    id: number,
    utilisateur: UtilisateurVue,
    dto: ModifierMaterielDto,
  ): Promise<MaterielVue> {
    // On vérifie d'abord les droits, puis la forme. Un utilisateur sans droit
    // n'apprend pas si la ressource existe ou non.
    await this.verifierProprietaire(id, utilisateur);

    if (
      dto.nom === undefined &&
      dto.etat === undefined &&
      dto.description === undefined
    ) {
      throw new BadRequestException({
        type: 'https://exemple.test/problem/modification-vide',
        title: 'Requête invalide',
        status: 400,
        detail: 'Au moins un champ nom, etat ou description est requis.',
      });
    }

    const changements: ChangementsMateriel = {};

    if (dto.nom !== undefined) {
      changements.nom = dto.nom.trim();
    }

    if (dto.etat !== undefined) {
      changements.etat = dto.etat;
    }

    if (dto.description !== undefined) {
      changements.description = dto.description?.trim() || null;
    }

    return this.depot.modifier(id, changements);
  }

  // Retrait du catalogue : le propriétaire ou un administrateur seulement.
  async supprimerMateriel(
    id: number,
    utilisateur: UtilisateurVue,
  ): Promise<void> {
    await this.verifierProprietaire(id, utilisateur);
    await this.depot.supprimer(id);
  }

  private async verifierProprietaire(
    id: number,
    utilisateur: UtilisateurVue,
  ): Promise<void> {
    const materiel = await this.depot.trouverPourGestion(id);

    if (!materiel) {
      throw new NotFoundException(
        `Aucun matériel avec l'identifiant ${id}.`,
      );
    }

    // Un administrateur agit sur toutes les ressources. Un utilisateur
    // ordinaire ne peut agir que sur ce qu'il possède.
    if (
      utilisateur.role !== 'admin' &&
      materiel.proprietaireId !== utilisateur.id
    ) {
      throw accesRefuse(
        'Seul le propriétaire de ce matériel ou un administrateur peut effectuer cette action.',
      );
    }
  }
}
