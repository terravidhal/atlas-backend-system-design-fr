import { CreateNoteDto } from './create-note.dto.js';

// Un remplacement (PUT) accepte les mêmes champs qu'une création,
// y compris la liste facultative d'étiquettes.
export class UpdateNoteDto extends CreateNoteDto {}
