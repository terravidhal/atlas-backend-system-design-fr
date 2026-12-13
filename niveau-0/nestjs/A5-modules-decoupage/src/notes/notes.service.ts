import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EtiquettesService } from '../etiquettes/etiquettes.service.js';
import { HorlogeService } from '../partage/horloge.service.js';
import { DEPOT_NOTES } from './depot-notes.js';
import type { DepotNotes } from './depot-notes.js';
import type { DonneesNote, Note } from './note.interface.js';

@Injectable()
export class NotesService {
  constructor(
    @Inject(DEPOT_NOTES) private readonly depot: DepotNotes,
    // Ces deux providers viennent d'autres modules.
    // NotesModule doit importer PartageModule et EtiquettesModule pour que
    // Nest puisse les résoudre.
    private readonly horloge: HorlogeService,
    private readonly etiquettes: EtiquettesService,
  ) {}

  lister(): Note[] {
    return this.depot.lister();
  }

  trouver(id: number): Note {
    const note = this.depot.trouver(id);

    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = this.horloge.maintenant();
    const etiquetteIds = this.verifierEtiquettes(donnees.etiquetteIds ?? []);

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      titre: donnees.titre,
      contenu: donnees.contenu,
      etiquetteIds,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  remplacer(id: number, donnees: DonneesNote): Note {
    const note = this.trouver(id);
    const maintenant = this.horloge.maintenant();
    const etiquetteIds = this.verifierEtiquettes(donnees.etiquetteIds ?? []);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.etiquetteIds = etiquetteIds;
    note.modifieLe = maintenant;

    return this.depot.enregistrer(note);
  }

  supprimer(id: number): void {
    const supprimee = this.depot.supprimer(id);

    if (!supprimee) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }
  }

  // Une note ne peut référencer qu'une étiquette qui existe.
  // La vérification passe par le service public d'EtiquettesModule :
  // le module des notes ne lit pas directement le dépôt des étiquettes.
  private verifierEtiquettes(ids: number[]): number[] {
    for (const id of ids) {
      this.etiquettes.trouver(id);
    }

    return [...ids];
  }
}
