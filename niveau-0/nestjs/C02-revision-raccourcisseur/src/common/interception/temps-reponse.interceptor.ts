import type {
  CallHandler,
  ExecutionContext,
  NestInterceptor,
} from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

interface ReponseHttp {
  setHeader(nom: string, valeur: string): void;
}

@Injectable()
export class TempsReponseInterceptor implements NestInterceptor {
  intercept(
    contexte: ExecutionContext,
    suite: CallHandler,
  ): Observable<unknown> {
    // On mesure avec l'horloge monotone du système. Elle ne recule pas si
    // l'heure de la machine est ajustée pendant la requête.
    const debut = process.hrtime.bigint();
    const reponse = contexte.switchToHttp().getResponse<ReponseHttp>();

    return suite.handle().pipe(
      map((valeur) => {
        const dureeMs = Number(process.hrtime.bigint() - debut) / 1_000_000;

        // Un en-tête se lit dans les outils réseau et ne pollue pas le corps.
        // Le corps reste réservé aux données et à l'enveloppe.
        reponse.setHeader('X-Reponse-Temps', `${dureeMs.toFixed(1)} ms`);

        return valeur;
      }),
    );
  }
}
