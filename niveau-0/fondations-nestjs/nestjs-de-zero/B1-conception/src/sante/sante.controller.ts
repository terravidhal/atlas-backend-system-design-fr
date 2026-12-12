import { Controller, Get } from '@nestjs/common';

// Un contrôleur traduit une requête HTTP en appel de code.
// Cette route de santé ne contient aucune règle métier : elle sert
// uniquement à vérifier que le serveur démarre et répond.
@Controller('sante')
export class SanteController {
  // GET /sante : le chemin vient de @Controller, la méthode vient de @Get.
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }
}
