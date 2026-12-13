import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { HorlogeService } from '../partage/horloge.service.js';
import { DEPOT_ETIQUETTES } from './depot-etiquettes.js';
import type { DepotEtiquettes } from './depot-etiquettes.js';
import type { DonneesEtiquette, Etiquette } from './etiquette.interface.js';

// La couleur par défaut est appliquée par le service, pas par le DTO.
// Le DTO décrit ce que le client a le droit d'envoyer ; le service décide
// de la valeur utilisée quand le client ne l'envoie pas.
const COULEUR_PAR_DEFAUT = '#6b7280';

@Injectable()
export class EtiquettesService {
  constructor(
    @Inject(DEPOT_ETIQUETTES)
    private readonly depot: DepotEtiquettes,
    // HorlogeService vient de PartageModule. Pour l'injecter, EtiquettesModule
    // doit importer PartageModule : le module est la frontière de visibilité.
    private readonly horloge: HorlogeService,
  ) {}

  lister(): Etiquette[] {
    return this.depot.lister();
  }

  trouver(id: number): Etiquette {
    const etiquette = this.depot.trouver(id);

    if (!etiquette) {
      throw new NotFoundException(`L'étiquette ${id} est introuvable.`);
    }

    return etiquette;
  }

  creer(donnees: DonneesEtiquette): Etiquette {
    const maintenant = this.horloge.maintenant();

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      nom: donnees.nom.trim(),
      couleur: donnees.couleur ?? COULEUR_PAR_DEFAUT,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  remplacer(id: number, donnees: DonneesEtiquette): Etiquette {
    const etiquette = this.trouver(id);
    const maintenant = this.horloge.maintenant();

    etiquette.nom = donnees.nom.trim();
    etiquette.couleur = donnees.couleur ?? etiquette.couleur;
    etiquette.modifieLe = maintenant;

    return this.depot.enregistrer(etiquette);
  }

  supprimer(id: number): void {
    const supprimee = this.depot.supprimer(id);

    if (!supprimee) {
      throw new NotFoundException(`L'étiquette ${id} est introuvable.`);
    }
  }
}
