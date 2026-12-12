import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { HacheurMotDePasse } from '../domain/hacheur-mot-de-passe.js';

// Argon2id est le premier choix recommandé par l'OWASP Password Storage Cheat
// Sheet : il résiste à la fois aux attaques par GPU et aux attaques par canal
// auxiliaire.
//
// Les paramètres explicites suivent l'un des profils recommandés par l'OWASP :
// 19 Mio de mémoire, deux passages, un seul fil. Ils sont volontairement
// écrits ici pour qu'une future mise à jour soit une décision visible, pas un
// changement silencieux des valeurs par défaut du paquet.
const OPTIONS_ARGON2 = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
} as const;

// Fonction réutilisable hors de Nest, notamment par le seed.
// Le sel est généré aléatoirement par Argon2 pour chaque appel : deux comptes
// avec le même mot de passe n'ont donc pas le même hash.
export function hacherMotDePasse(motDePasse: string): Promise<string> {
  return argon2.hash(motDePasse, OPTIONS_ARGON2);
}

// Empreinte factice, calculée une seule fois par processus. Elle ne protège
// aucun compte : elle sert uniquement à dépenser le même temps de calcul quand
// l'email fourni n'existe pas.
let empreinteFactice: Promise<string> | undefined;

function obtenirEmpreinteFactice(): Promise<string> {
  empreinteFactice ??= hacherMotDePasse(
    randomBytes(32).toString('base64url'),
  );

  return empreinteFactice;
}

@Injectable()
export class HacheurArgon2 implements HacheurMotDePasse {
  hacher(motDePasse: string): Promise<string> {
    return hacherMotDePasse(motDePasse);
  }

  async verifier(empreinte: string, motDePasse: string): Promise<boolean> {
    try {
      return await argon2.verify(empreinte, motDePasse);
    } catch {
      // Une empreinte corrompue ou mal formée ne doit pas produire une erreur
      // 500 : elle vaut simplement « mot de passe incorrect ».
      return false;
    }
  }

  async verifierFactice(motDePasse: string): Promise<void> {
    await this.verifier(await obtenirEmpreinteFactice(), motDePasse);
  }
}
