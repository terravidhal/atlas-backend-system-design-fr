import { CreateEtiquetteDto } from './create-etiquette.dto.js';

// Un remplacement (PUT) accepte les mêmes champs qu'une création.
// On garde une classe distincte pour pouvoir faire évoluer les deux contrats
// séparément plus tard.
export class UpdateEtiquetteDto extends CreateEtiquetteDto {}
