import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import { ProblemFilter } from './common/problem.filter.js';
import { creerValidationPipe } from './common/validation.js';
import { limiteCorpsRequete } from './config.js';

export function configurerApplication(app: INestApplication): void {
  app.use(json({ limit: limiteCorpsRequete() }));
  app.use(urlencoded({ extended: true, limit: limiteCorpsRequete() }));

  app.useGlobalPipes(creerValidationPipe());
  app.useGlobalFilters(new ProblemFilter());

  const configuration = new DocumentBuilder()
    .setTitle('Raccourcisseur d’URL')
    .setDescription(
      'API du projet 1 du parcours System Design Backend avec NestJS. Elle crée des liens courts, redirige les visiteurs et compte les clics. Les erreurs utilisent le format RFC 9457 (application/problem+json).',
    )
    .setVersion('0.1.0')
    .addServer('http://localhost:3000', 'Développement local')
    .addServer('https://sho.rt', 'Domaine d’exemple, non réservé')
    .addTag(
      'Liens',
      'Création, lecture, liste et désactivation des liens',
    )
    .addTag(
      'Redirection',
      'Résolution d’un code court vers l’URL d’origine',
    )
    .build();

  const document = SwaggerModule.createDocument(app, configuration);
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'docs-json',
    yamlDocumentUrl: 'docs-yaml',
    customSiteTitle: 'Raccourcisseur d’URL — API',
  });
}
