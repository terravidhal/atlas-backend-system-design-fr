// Exercice 3 — corrigé.
//
// Énoncé : recréer le décorateur `@Roles` de B10/B12 et une fonction qui lit
// la règle d'une méthode. Voir EXERCICES.md.

import 'reflect-metadata';
import { SetMetadata } from '@nestjs/common';
import type { Role } from '../05-unions-narrowing/exemple.js';

export const ROLES_KEY = 'roles';

export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export function rolesDeMethode(
  prototype: object,
  nomMethode: string,
): Role[] {
  const methode = (prototype as Record<string, unknown>)[nomMethode];

  if (typeof methode !== 'function') {
    return [];
  }

  const roles = Reflect.getMetadata(ROLES_KEY, methode);

  return Array.isArray(roles) ? (roles as Role[]) : [];
}

export function rolesDeClasse(classe: object): Role[] {
  const roles = Reflect.getMetadata(ROLES_KEY, classe);

  return Array.isArray(roles) ? (roles as Role[]) : [];
}
