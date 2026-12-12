import { BadRequestException } from '@nestjs/common';

// Une règle du domaine peut refuser une valeur que le DTO n'a pas su
// vérifier seule : schéma d'URL, date dans le futur, code réservé. On renvoie
// un 400 au format RFC 9457. Le champ fautif est indiqué dans `erreurs`, avec
// un pointeur JSON, pour que le client sache quoi corriger.
export function erreurDeChamp(
  detail: string,
  champ?: string,
): BadRequestException {
  return new BadRequestException({
    type: 'https://exemple.test/problem/donnees-invalides',
    title: 'Requête invalide',
    status: 400,
    detail,
    ...(champ ? { message: [`${champ} : ${detail}`] } : {}),
  });
}
