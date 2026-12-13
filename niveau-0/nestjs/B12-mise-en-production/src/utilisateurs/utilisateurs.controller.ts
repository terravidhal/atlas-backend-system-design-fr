import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { GardeRoles } from '../auth/garde-roles.js';
import { GardeSession } from '../auth/garde-session.js';
import { UtilisateurReponse } from '../common/serialisation/utilisateur-reponse.js';
import type { UtilisateurDetail, UtilisateurVue } from './domain/depot-utilisateur.js';
import { CreerUtilisateurDto } from './dto/creer-utilisateur.dto.js';
import { ListerUtilisateursDto } from './dto/lister-utilisateurs.dto.js';
import { UtilisateursService } from './utilisateurs.service.js';

@Controller('utilisateurs')
export class UtilisateursController {
  constructor(private readonly utilisateurs: UtilisateursService) {}

  // POST /utilisateurs : créer un compte. Nest renvoie 201 par défaut pour
  // une création réussie.
  @Post()
  async creer(
    @Body() dto: CreerUtilisateurDto,
  ): Promise<UtilisateurReponse> {
    const vue = await this.utilisateurs.creer(dto);

    return versReponse(vue);
  }

  // GET /utilisateurs : réservé aux administrateurs. Deux gardes s'exécutent
  // dans l'ordre : `GardeSession` vérifie la session, puis `GardeRoles`
  // compare le rôle. Un utilisateur ordinaire reçoit un 403, pas un 401.
  @Get()
  @UseGuards(GardeSession, GardeRoles)
  @Roles('admin')
  async lister(
    @Query() pagination: ListerUtilisateursDto,
  ): Promise<{
    elements: UtilisateurReponse[];
    pagination: {
      page: number;
      taille: number;
      total: number;
      nombre_pages: number;
    };
  }> {
    const { elements, total } = await this.utilisateurs.lister(
      pagination.page,
      pagination.taille,
    );

    return {
      elements: elements.map(versReponse),
      pagination: {
        page: pagination.page,
        taille: pagination.taille,
        total,
        nombre_pages: Math.ceil(total / pagination.taille),
      },
    };
  }

  // GET /utilisateurs/:id : lire un compte. La vue interne contient le hash,
  // mais `UtilisateurReponse` ne l'expose pas : le champ est présent dans
  // l'objet et absent du JSON, c'est le test qui le prouve.
  @Get(':id')
  async lire(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<UtilisateurReponse> {
    const detail = await this.utilisateurs.trouverProfil(id);

    return versReponseDetail(detail);
  }
}

function champsPublics(vue: UtilisateurVue): Partial<UtilisateurReponse> {
  return {
    id: vue.id,
    email: vue.email,
    nom: vue.nom,
    role: vue.role,
    statut: vue.statut,
    creeLe: vue.creeLe.toISOString(),
  };
}

function versReponse(vue: UtilisateurVue): UtilisateurReponse {
  return new UtilisateurReponse(champsPublics(vue));
}

function versReponseDetail(detail: UtilisateurDetail): UtilisateurReponse {
  return new UtilisateurReponse({
    ...champsPublics(detail),
    // Cette ligne est volontaire : on met le hash dans l'objet pour vérifier
    // que la sérialisation le retire. En production, on éviterait même de le
    // charger, mais une barrière de plus ne coûte rien.
    motDePasseHash: detail.motDePasseHash,
  });
}
