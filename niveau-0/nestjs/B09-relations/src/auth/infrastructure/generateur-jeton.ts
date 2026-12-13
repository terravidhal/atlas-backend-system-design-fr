import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';

// Le jeton de session est une valeur aléatoire de 256 bits. Il est remis au
// client tel quel, mais la base ne garde que son empreinte SHA-256.
export const OCTETS_JETON = 32;

@Injectable()
export class GenerateurJeton {
  // `base64url` produit une chaîne sûre dans un cookie ou une URL, sans
  // caractères à échapper.
  creerJeton(): string {
    return randomBytes(OCTETS_JETON).toString('base64url');
  }

  // SHA-256 suffit ici : le jeton est déjà aléatoire et de haute entropie.
  // Contrairement à un mot de passe, il n'a pas besoin d'un hachage lent.
  hacherJeton(jeton: string): string {
    return createHash('sha256').update(jeton).digest('hex');
  }

  // Empreinte utilisée comme clé de comptage des essais de connexion.
  // On ne stocke pas l'email en clair pour les tentatives ratées.
  empreinteEmail(email: string): string {
    return createHash('sha256').update(email).digest('hex');
  }
}
