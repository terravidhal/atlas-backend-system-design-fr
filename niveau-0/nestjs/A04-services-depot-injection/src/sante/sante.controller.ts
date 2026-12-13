import { Controller, Get } from '@nestjs/common';

// Un contrôleur traduit une requête HTTP en appel de code.
// Il ne contient pas de règle métier : ici, la règle est volontairement triviale.
@Controller('sante')
export class SanteController {
  // GET /sante : le chemin vient de @Controller, la méthode vient de @Get.
  @Get()
  verifier(): { statut: string } {
    return { statut: 'ok' };
  }
}
