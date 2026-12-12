import { CreateNoteDto } from './create-note.dto.js';

// Pour l'instant, un remplacement (PUT) accepte exactement les mêmes champs
// qu'une création. On garde une classe séparée pour pouvoir faire diverger
// les deux contrats plus tard sans toucher au DTO de création.
//
// class-validator lit aussi les décorateurs hérités : les règles de
// CreateNoteDto s'appliquent donc à UpdateNoteDto.
export class UpdateNoteDto extends CreateNoteDto {}
