import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from '@nestjs/common';
import { CreateEtiquetteDto } from './dto/create-etiquette.dto.js';
import { UpdateEtiquetteDto } from './dto/update-etiquette.dto.js';
import type { Etiquette } from './etiquette.interface.js';
import { EtiquettesService } from './etiquettes.service.js';

// Contrôleur du second domaine : les étiquettes.
// Le chemin /etiquettes est indépendant de /notes : chaque module expose
// ses propres routes.
@Controller('etiquettes')
export class EtiquettesController {
  constructor(private readonly etiquettesService: EtiquettesService) {}

  @Get()
  lister(): Etiquette[] {
    return this.etiquettesService.lister();
  }

  @Get(':id')
  trouver(@Param('id', ParseIntPipe) id: number): Etiquette {
    return this.etiquettesService.trouver(id);
  }

  @Post()
  creer(@Body() donnees: CreateEtiquetteDto): Etiquette {
    return this.etiquettesService.creer(donnees);
  }

  @Put(':id')
  remplacer(
    @Param('id', ParseIntPipe) id: number,
    @Body() donnees: UpdateEtiquetteDto,
  ): Etiquette {
    return this.etiquettesService.remplacer(id, donnees);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  supprimer(@Param('id', ParseIntPipe) id: number): void {
    this.etiquettesService.supprimer(id);
  }
}
