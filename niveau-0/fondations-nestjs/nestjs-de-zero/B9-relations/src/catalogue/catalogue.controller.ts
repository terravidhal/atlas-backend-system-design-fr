import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { CatalogueService } from './catalogue.service.js';
import type {
  CategorieVue,
  MaterielVue,
  ProprietaireVue,
} from './domain/depot-materiel.js';
import type { ResultatPagine } from './domain/resultat-pagine.js';
import { ListerMaterielsDto } from './dto/lister-materiels.dto.js';

// Forme publique d'un matériel. On choisit les champs un par un, comme pour
// un utilisateur : une réponse n'est pas une ligne de base de données. B9
// ajoute le propriétaire résumé et les catégories, chargés explicitement par
// le dépôt.
export interface MaterielReponse {
  id: number;
  proprietaire_id: number;
  proprietaire: ProprietaireVue;
  nom: string;
  etat: string;
  description: string | null;
  categories: CategorieVue[];
  cree_le: string;
}

@Controller('materiels')
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  // GET /materiels?page=1&taille=10&categorie=outillage : lire une page de
  // matériels visibles. Le filtre par catégorie est facultatif.
  @Get()
  async lister(
    @Query() pagination: ListerMaterielsDto,
  ): Promise<ResultatPagine<MaterielReponse>> {
    const resultat = await this.catalogue.listerMateriels(pagination);

    return {
      elements: resultat.elements.map(versReponse),
      pagination: resultat.pagination,
    };
  }

  // GET /materiels/:id : lire une fiche précise.
  // ParseIntPipe refuse une valeur non entière avec un code 400.
  @Get(':id')
  async lire(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<MaterielReponse> {
    return versReponse(await this.catalogue.trouverMateriel(id));
  }
}

function versReponse(vue: MaterielVue): MaterielReponse {
  return {
    id: vue.id,
    proprietaire_id: vue.proprietaireId,
    proprietaire: vue.proprietaire,
    nom: vue.nom,
    etat: vue.etat,
    description: vue.description,
    categories: vue.categories,
    cree_le: vue.creeLe.toISOString(),
  };
}
