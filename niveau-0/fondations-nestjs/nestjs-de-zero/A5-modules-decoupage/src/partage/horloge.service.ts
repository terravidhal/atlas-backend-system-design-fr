import { Injectable } from '@nestjs/common';

// Service partagé par plusieurs modules.
// Il centralise la lecture de l'heure pour que les tests puissent la
// remplacer par une horloge fixe, sans attendre une vraie seconde.
@Injectable()
export class HorlogeService {
  maintenant(): string {
    return new Date().toISOString();
  }
}
