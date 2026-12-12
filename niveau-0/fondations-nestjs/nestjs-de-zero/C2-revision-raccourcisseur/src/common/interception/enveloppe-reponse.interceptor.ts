import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

// Toutes les réponses réussies ont la même forme. Un client n'a donc pas à
// deviner s'il reçoit un objet, une liste ou un texte : le contenu est toujours
// dans `donnees`, et les informations de transport dans `meta`.
export interface EnveloppeReponse<T> {
  donnees: T;
  meta: {
    chemin: string;
    methode: string;
    horodatage: string;
  };
}

interface RequeteHttp {
  originalUrl?: string;
  url: string;
  method: string;
}

interface ReponseHttp {
  statusCode: number;
}

@Injectable()
export class EnveloppeReponseInterceptor<T>
  implements NestInterceptor<T, EnveloppeReponse<T>>
{
  intercept(
    contexte: ExecutionContext,
    suite: CallHandler<T>,
  ): Observable<EnveloppeReponse<T>> {
    const requete = contexte.switchToHttp().getRequest<RequeteHttp>();
    const reponse = contexte.switchToHttp().getResponse<ReponseHttp>();

    // `map` transforme la valeur renvoyée par le contrôleur sans la modifier.
    // Le filtre d'exceptions, lui, s'occupe des réponses en erreur : elles ne
    // passent pas ici.
    return suite.handle().pipe(
      map((donnees) => {
        // Une redirection n'a pas de corps : l'enveloppe `donnees`/`meta`
        // n'aurait aucun sens et ferait écrire un JSON sur un 302.
        if (reponse.statusCode === 302) {
          return undefined as unknown as EnveloppeReponse<T>;
        }

        return {
          donnees,
          meta: {
            chemin: requete.originalUrl ?? requete.url,
            methode: requete.method,
            horodatage: new Date().toISOString(),
          },
        };
      }),
    );
  }
}
