import { Body, Controller, Post } from '@nestjs/common';
import type { UtilisateurVue } from './domain/depot-utilisateur.js';
import { CreerUtilisateurDto } from './dto/creer-utilisateur.dto.js';
import { UtilisateursService } from './utilisateurs.service.js';

// Forme exacte prévue par le contrat OpenAPI. Le chapitre B4 généralisera
// cette mise en forme ; ici, on la garde visible dans le contrôleur.
interface UtilisateurReponse {
  id: number;
  email: string;
  nom: string;
  role: string;
  statut: string;
  cree_le: string;
}

@Controller('utilisateurs')
export class UtilisateursController {
  constructor(private readonly utilisateurs: UtilisateursService) {}

  // POST /utilisateurs : créer un compte. Nest renvoie 201 par défaut pour
  // une création réussie.
  @Post()
  async creer(@Body() dto: CreerUtilisateurDto): Promise<UtilisateurReponse> {
    const vue = await this.utilisateurs.creer(dto);

    return versReponse(vue);
  }
}

function versReponse(vue: UtilisateurVue): UtilisateurReponse {
  return {
    id: vue.id,
    email: vue.email,
    nom: vue.nom,
    role: vue.role,
    statut: vue.statut,
    cree_le: vue.creeLe.toISOString(),
  };
}
