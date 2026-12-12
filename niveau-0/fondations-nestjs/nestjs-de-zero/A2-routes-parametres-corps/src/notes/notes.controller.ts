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
import type { DonneesNote, Note } from './note.interface.js';
import { NotesService } from './notes.service.js';

// Le contrôleur ne fait que traduire HTTP en appels de service.
// Toute la logique de stockage reste dans NotesService.
@Controller('notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  // GET /notes : renvoie la liste complète.
  @Get()
  lister(): Note[] {
    return this.notesService.lister();
  }

  // GET /notes/:id : `:id` est un paramètre de chemin.
  // ParseIntPipe convertit le texte reçu en nombre et répond 400 si ce
  // n'est pas un entier. Sans lui, `id` serait la chaîne "1" et non 1.
  @Get(':id')
  trouver(@Param('id', ParseIntPipe) id: number): Note {
    return this.notesService.trouver(id);
  }

  // POST /notes : le corps JSON est automatiquement lu et placé dans `donnees`.
  // NestJS répond 201 Created par défaut pour une création.
  @Post()
  creer(@Body() donnees: DonneesNote): Note {
    return this.notesService.creer(donnees);
  }

  // PUT /notes/:id : remplace la note entière.
  @Put(':id')
  remplacer(
    @Param('id', ParseIntPipe) id: number,
    @Body() donnees: DonneesNote,
  ): Note {
    return this.notesService.remplacer(id, donnees);
  }

  // DELETE /notes/:id : une suppression réussie n'a pas de corps,
  // donc on force le code 204 No Content.
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  supprimer(@Param('id', ParseIntPipe) id: number): void {
    this.notesService.supprimer(id);
  }
}
