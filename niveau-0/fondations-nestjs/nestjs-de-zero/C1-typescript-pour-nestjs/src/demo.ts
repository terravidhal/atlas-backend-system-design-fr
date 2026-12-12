// Petite démonstration exécutable après `npm run build` puis `npm start`.
// Elle ne démarre pas de serveur : elle montre que le code des notions est du
// TypeScript ordinaire, compilé en JavaScript et exécutable par Node.

import { envelopper, paginer } from './02-generiques/exemple.js';
import { libelleEtat, normaliserEmail } from './05-unions-narrowing/exemple.js';
import { titreHttp } from './06-types-utilitaires/exemple.js';
import { CreerMaterielDto } from './08-dto-validation/exemple.js';
import { compterParEtat } from './exercices/01-compter-par-etat.js';

const page = paginer(['neuf', 'bon', 'use'], 1, 2, 3);

console.log('Page :', JSON.stringify(page.pagination));
console.log('Enveloppe :', JSON.stringify(envelopper({ statut: 'ok' }, '/sante', 'GET')));
console.log('Email normalisé :', normaliserEmail('  Camille@Exemple.TEST '));
console.log('État :', libelleEtat('bon'));
console.log('Titre HTTP 503 :', titreHttp(503));
console.log('DTO :', Object.keys(new CreerMaterielDto()).length, 'champ(s) initialisé(s)');
console.log(
  'Compteur :',
  JSON.stringify(
    compterParEtat([
      {
        id: 1,
        proprietaireId: 1,
        proprietaire: { id: 1, nom: 'toi' },
        nom: 'Perceuse',
        etat: 'bon',
        description: null,
        categories: [],
        creeLe: new Date('2026-12-06T10:00:00.000Z'),
      },
    ]),
  ),
);
