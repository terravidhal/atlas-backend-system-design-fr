import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { instanceToPlain } from 'class-transformer';
import type { Response } from 'express';
import { UtilisateurReponse } from '../common/serialisation/utilisateur-reponse.js';
import { AuthService } from './auth.service.js';
import { ConnexionDto } from './dto/connexion.dto.js';
import type { RequeteAuthentifiee, SessionActive } from './domain/session.js';
import { GardeSession } from './garde-session.js';
import {
  NOM_COOKIE_SESSION,
  optionsCookieEffacement,
  optionsCookieSession,
} from './infrastructure/cookies.js';

// Forme de la réponse de connexion, alignée sur le contrat OpenAPI.
export interface SessionReponse {
  utilisateur_id: number;
  expire_le: string;
}

@Controller('sessions')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /sessions : vérifier email et mot de passe, puis ouvrir une session.
  // Le jeton part uniquement dans le cookie HttpOnly ; le corps ne contient
  // que l'identifiant et la date d'expiration.
  @Post()
  async connecter(
    @Body() dto: ConnexionDto,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<SessionReponse> {
    const resultat = await this.auth.connecter(dto);

    reponse.cookie(
      NOM_COOKIE_SESSION,
      resultat.jeton,
      optionsCookieSession(resultat.expireLe),
    );

    return {
      utilisateur_id: resultat.utilisateur.id,
      expire_le: resultat.expireLe.toISOString(),
    };
  }

  // GET /sessions/moi : route protégée. Elle prouve que la garde remplit la
  // requête et que le mot de passe n'est jamais renvoyé.
  @Get('moi')
  @UseGuards(GardeSession)
  sessionCourante(@Req() requete: RequeteAuthentifiee): {
    utilisateur: Record<string, unknown>;
    expire_le: string;
  } {
    const session = sessionDe(requete);
    const utilisateur = instanceToPlain(
      new UtilisateurReponse({
        id: session.utilisateur.id,
        email: session.utilisateur.email,
        nom: session.utilisateur.nom,
        role: session.utilisateur.role,
        statut: session.utilisateur.statut,
        creeLe: session.utilisateur.creeLe.toISOString(),
      }),
    );

    return {
      utilisateur,
      expire_le: session.expireLe.toISOString(),
    };
  }

  // DELETE /sessions : fermer la session côté serveur, puis effacer le cookie.
  // Supprimer la ligne en base rend le jeton inutilisable même si quelqu'un
  // l'a copié avant la déconnexion.
  @Delete()
  @UseGuards(GardeSession)
  @HttpCode(HttpStatus.NO_CONTENT)
  async deconnecter(
    @Req() requete: RequeteAuthentifiee,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<void> {
    const session = sessionDe(requete);

    await this.auth.deconnecter(session.jeton);
    reponse.clearCookie(NOM_COOKIE_SESSION, optionsCookieEffacement());
  }
}

// La garde garantit que le champ existe. Ce petit contrôle évite d'écrire un
// `!` partout et donne une erreur claire si le câblage change un jour.
function sessionDe(requete: RequeteAuthentifiee): SessionActive {
  if (!requete.sessionActive) {
    throw new Error(
      'La garde GardeSession aurait dû remplir requete.sessionActive.',
    );
  }

  return requete.sessionActive;
}
