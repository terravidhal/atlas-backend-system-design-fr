import type { INestApplication } from '@nestjs/common';
import { ClassSerializerInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { FiltreExceptionsHttp } from '../common/filtres/filtre-exceptions-http.js';
import { EnveloppeReponseInterceptor } from '../common/interception/enveloppe-reponse.interceptor.js';
import { TempsReponseInterceptor } from '../common/interception/temps-reponse.interceptor.js';
import { journaliserRequetes } from '../common/journalisation/journal-requetes.middleware.js';
import { creerPipeValidation } from './validation.js';

// Cette fonction est utilisée par l'application et par les tests e2e.
// La garder dans un seul fichier évite qu'un test voie un format de réponse
// différent de celui de l'application réelle.
export function configurerApplication(app: INestApplication): INestApplication {
  const reflector = app.get(Reflector);

  // Le journal d'accès est un middleware : il écoute `finish` et voit le statut
  // final, après les gardes et le filtre d'erreurs. Il est branché ici pour que
  // les tests e2e utilisent exactement le même câblage que l'application.
  app.use(journaliserRequetes());

  app.useGlobalPipes(creerPipeValidation());

  // L'ordre compte. Sur le chemin de la réponse, le dernier intercepteur
  // s'exécute en premier :
  //   1. ClassSerializerInterceptor sérialise le contrôleur et retire le hash ;
  //   2. EnveloppeReponseInterceptor met le résultat dans `donnees` ;
  //   3. TempsReponseInterceptor ajoute l'en-tête de durée.
  app.useGlobalInterceptors(
    new TempsReponseInterceptor(),
    new EnveloppeReponseInterceptor(),
    new ClassSerializerInterceptor(reflector),
  );

  // Le filtre s'applique à toutes les routes, y compris celles qui n'existent
  // pas encore : un 404 a lui aussi le format unique.
  app.useGlobalFilters(new FiltreExceptionsHttp());

  return app;
}
