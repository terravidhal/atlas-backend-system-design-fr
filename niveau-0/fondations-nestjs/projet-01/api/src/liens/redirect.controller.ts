import {
  Controller,
  Get,
  HttpCode,
  Param,
  Res,
} from '@nestjs/common';
import {
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ProblemResponseDto } from '../common/problem-response.dto.js';
import { LiensService } from './liens.service.js';

@ApiTags('Redirection')
@Controller()
export class RedirectController {
  constructor(private readonly service: LiensService) {}

  @Get(':code')
  @HttpCode(302)
  @ApiOperation({
    summary: 'Rediriger vers l’URL d’origine',
    description:
      'Renvoie une redirection temporaire 302, jamais 301, pour continuer à compter les clics et pouvoir expirer ou désactiver un lien. La réponse n’est pas mise en cache.',
    operationId: 'rediriger',
  })
  @ApiParam({
    name: 'code',
    description:
      'Code court, 4 à 12 caractères 0-9a-z, hors codes réservés.',
    schema: {
      type: 'string',
      pattern: '^[0-9a-z]{4,12}$',
      example: 'systeme1',
    },
  })
  @ApiResponse({
    status: 302,
    description: 'Redirection temporaire vers l’URL d’origine',
  })
  @ApiResponse({
    status: 404,
    description: 'Code inconnu',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 410,
    description: 'Lien expiré ou désactivé',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Base de données indisponible',
    type: ProblemResponseDto,
  })
  async rediriger(
    @Param('code') code: string,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<void> {
    const url = await this.service.rediriger(code);
    reponse.setHeader('Location', url);
    reponse.setHeader('Cache-Control', 'no-store');
    reponse.status(302);
  }
}
