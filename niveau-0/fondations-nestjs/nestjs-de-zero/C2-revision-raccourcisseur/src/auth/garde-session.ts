import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import type { RequeteAuthentifiee } from './domain/session.js';
import {
  lireCookie,
  NOM_COOKIE_SESSION,
} from './infrastructure/cookies.js';

// Une garde NestJS décide si une route peut s'exécuter. Celle-ci lit le cookie
// de session, vérifie le jeton en base, puis pose l'utilisateur sur la requête.
// Si le cookie manque ou si la session est invalide, la route n'est jamais
// appelée : Nest renvoie un 401.
@Injectable()
export class GardeSession implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(contexte: ExecutionContext): Promise<boolean> {
    const requete = contexte.switchToHttp().getRequest<RequeteAuthentifiee>();
    const jeton = lireCookie(requete.headers.cookie, NOM_COOKIE_SESSION);

    if (!jeton) {
      throw nonAuthentifie();
    }

    const session = await this.auth.validerSession(jeton);

    if (!session) {
      throw nonAuthentifie();
    }

    requete.sessionActive = session;
    return true;
  }
}

// Message volontairement neutre : il ne dit pas si le compte existe ou non,
// seulement que la session n'est pas utilisable.
function nonAuthentifie(): UnauthorizedException {
  return new UnauthorizedException({
    title: 'Authentification requise',
    detail: 'Session absente ou expirée.',
    status: 401,
  });
}
