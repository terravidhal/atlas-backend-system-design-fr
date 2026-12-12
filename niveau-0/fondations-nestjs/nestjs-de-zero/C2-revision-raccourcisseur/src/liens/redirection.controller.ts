import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { LiensService } from './liens.service.js';

// La redirection est un contrôleur séparé : elle répond sur `/` et capture un
// seul segment. Les contrôleurs `/sante`, `/utilisateurs`, `/sessions` et
// `/liens` sont déclarés avant dans l'application, donc leurs routes gardent
// la priorité.
@Controller()
export class RedirectionController {
  constructor(private readonly liens: LiensService) {}

  @Get(':code')
  async rediriger(
    @Param('code') code: string,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<void> {
    const url = await this.liens.rediriger(code);

    // 302 et non 301 : un navigateur ne doit pas mémoriser la redirection,
    // sinon les clics suivants ne passent plus par l'API et ne sont plus
    // comptés. `no-store` interdit aussi le cache des intermédiaires.
    reponse.setHeader('Cache-Control', 'no-store');
    reponse.setHeader('Location', url);
    reponse.status(302);
  }
}
