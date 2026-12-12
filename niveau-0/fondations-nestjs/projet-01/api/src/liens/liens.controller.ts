import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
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
import { urlPubliqueDeBase } from '../config.js';
import { CreateLienDto } from './dto/create-lien.dto.js';
import {
  LienPageResponseDto,
  LienResponseDto,
} from './dto/lien-response.dto.js';
import { ListLiensQueryDto } from './dto/list-liens-query.dto.js';
import { LiensService } from './liens.service.js';

@ApiTags('Liens')
@Controller('liens')
export class LiensController {
  constructor(private readonly service: LiensService) {}

  @Get()
  @ApiOperation({
    summary: 'Lister les liens',
    description: 'Liste paginée, triée par date de création par défaut.',
    operationId: 'listerLiens',
  })
  @ApiResponse({ status: 200, type: LienPageResponseDto })
  @ApiResponse({
    status: 400,
    description: 'Paramètres de requête invalides',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Base de données indisponible',
    type: ProblemResponseDto,
  })
  lister(@Query() query: ListLiensQueryDto): Promise<LienPageResponseDto> {
    return this.service.lister(query);
  }

  @Post()
  @ApiOperation({
    summary: 'Créer un lien court',
    description:
      'Si le code est absent, le serveur génère 8 caractères Base36. Le champ Location contient l’URL de la ressource créée.',
    operationId: 'creerLien',
  })
  @ApiResponse({
    status: 201,
    description: 'Lien créé',
    type: LienResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Données invalides',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 409,
    description: 'Code déjà utilisé',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 413,
    description: 'Corps de requête trop volumineux',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Base de données indisponible',
    type: ProblemResponseDto,
  })
  async creer(
    @Body() input: CreateLienDto,
    @Res({ passthrough: true }) reponse: Response,
  ): Promise<LienResponseDto> {
    const lien = await this.service.creer(input);
    reponse.setHeader(
      'Location',
      `${urlPubliqueDeBase()}/liens/${lien.id}`,
    );
    return lien;
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Lire les statistiques d’un lien',
    description:
      'Renvoie le lien, son statut calculé et ses compteurs de clics.',
    operationId: 'lireLien',
  })
  @ApiParam({
    name: 'id',
    description: 'Identifiant UUID du lien.',
    format: 'uuid',
  })
  @ApiResponse({ status: 200, type: LienResponseDto })
  @ApiResponse({
    status: 404,
    description: 'Lien absent',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Base de données indisponible',
    type: ProblemResponseDto,
  })
  lire(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<LienResponseDto> {
    return this.service.lire(id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Désactiver un lien',
    description:
      'Suppression logique : supprime_le est rempli, les clics sont conservés et le code court renvoie ensuite 410 Gone.',
    operationId: 'desactiverLien',
  })
  @ApiParam({
    name: 'id',
    description: 'Identifiant UUID du lien.',
    format: 'uuid',
  })
  @ApiResponse({ status: 204, description: 'Lien désactivé' })
  @ApiResponse({
    status: 404,
    description: 'Lien absent',
    type: ProblemResponseDto,
  })
  @ApiResponse({
    status: 503,
    description: 'Base de données indisponible',
    type: ProblemResponseDto,
  })
  async desactiver(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    await this.service.desactiver(id);
  }
}
