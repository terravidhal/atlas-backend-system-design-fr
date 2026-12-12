import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

// Exemple fourni par `nest new`. Il montre le chemin minimal :
// une route GET / dont la réponse vient d'un service injecté.
// Nous le gardons comme repère, puis nous ajouterons notre propre contrôleur.
@Controller()
export class AppController {
  // Nest crée AppService et le passe au constructeur.
  // L'injection de dépendances sera expliquée en détail au chapitre A4.
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
