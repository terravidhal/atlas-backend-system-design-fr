import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  sessionDe,
  type RequeteAuthentifiee,
} from '../auth/domain/session.js';
import { GardeSession } from '../auth/garde-session.js';
import { CatalogueService } from './catalogue.service.js';
import { CreerMaterielDto } from './dto/creer-materiel.dto.js';
import { ModifierMaterielDto } from './dto/modifier-materiel.dto.js';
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

  // POST /materiels : publier un objet. La garde exige une session ; le
  // propriétaire est pris dans la session, jamais dans le corps.
  @Post()
  @UseGuards(GardeSession)
  async creer(
    @Body() dto: CreerMaterielDto,
    @Req() requete: RequeteAuthentifiee,
  ): Promise<MaterielReponse> {
    const session = sessionDe(requete);

    return versReponse(
      await this.catalogue.creerMateriel(session.utilisateur, dto),
    );
  }

  // GET /materiels/:id : lire une fiche précise.
  // ParseIntPipe refuse une valeur non entière avec un code 400.
  @Get(':id')
  async lire(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<MaterielReponse> {
    return versReponse(await this.catalogue.trouverMateriel(id));
  }

  // PATCH /materiels/:id : modifier. Le service vérifie que l'utilisateur est
  // le propriétaire ou un administrateur ; sinon la réponse est un 403.
  @Patch(':id')
  @UseGuards(GardeSession)
  async modifier(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ModifierMaterielDto,
    @Req() requete: RequeteAuthentifiee,
  ): Promise<MaterielReponse> {
    const session = sessionDe(requete);

    return versReponse(
      await this.catalogue.modifierMateriel(id, session.utilisateur, dto),
    );
  }

  // DELETE /materiels/:id : retirer du catalogue. Même règle de propriété.
  @Delete(':id')
  @UseGuards(GardeSession)
  @HttpCode(HttpStatus.NO_CONTENT)
  async supprimer(
    @Param('id', ParseIntPipe) id: number,
    @Req() requete: RequeteAuthentifiee,
  ): Promise<void> {
    const session = sessionDe(requete);

    await this.catalogue.supprimerMateriel(id, session.utilisateur);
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
