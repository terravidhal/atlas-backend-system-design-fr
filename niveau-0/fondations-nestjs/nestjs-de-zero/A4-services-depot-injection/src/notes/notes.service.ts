import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { DEPOT_NOTES } from './depot-notes.js';
import type { DepotNotes } from './depot-notes.js';
import type { DonneesNote, Note } from './note.interface.js';

// Le service contient les règles du cas d'usage : créer une note avec un
// identifiant et des dates, refuser une note absente, etc.
// Il ne sait pas comment les notes sont stockées.
@Injectable()
export class NotesService {
  // @Inject(DEPOT_NOTES) demande à Nest de fournir le provider enregistré
  // sous ce jeton. Sans le décorateur, TypeScript ne peut pas deviner le
  // jeton d'une interface (une interface n'existe pas à l'exécution).
  constructor(
    @Inject(DEPOT_NOTES) private readonly depot: DepotNotes,
  ) {}

  lister(): Note[] {
    return this.depot.lister();
  }

  trouver(id: number): Note {
    const note = this.depot.trouver(id);

    // L'absence est une règle du service, pas du dépôt : le dépôt dit
    // simplement qu'il n'a rien trouvé.
    if (!note) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }

    return note;
  }

  creer(donnees: DonneesNote): Note {
    const maintenant = new Date().toISOString();

    return this.depot.ajouter({
      id: this.depot.prochainId(),
      titre: donnees.titre,
      contenu: donnees.contenu,
      creeLe: maintenant,
      modifieLe: maintenant,
    });
  }

  remplacer(id: number, donnees: DonneesNote): Note {
    // `trouver` lève déjà une NotFoundException si la note n'existe pas.
    const note = this.trouver(id);

    note.titre = donnees.titre;
    note.contenu = donnees.contenu;
    note.modifieLe = new Date().toISOString();

    return this.depot.enregistrer(note);
  }

  supprimer(id: number): void {
    const supprimee = this.depot.supprimer(id);

    if (!supprimee) {
      throw new NotFoundException(`La note ${id} est introuvable.`);
    }
  }
}
