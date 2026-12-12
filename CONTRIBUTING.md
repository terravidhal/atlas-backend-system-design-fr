# Contribuer

Merci de vouloir améliorer Atlas. Le dépôt apprend à **mesurer** : une
correction qui ajoute une affirmation chiffrée doit dire sur quelle machine,
avec quelle charge et à quelle date elle a été obtenue.

## Proposer une correction

1. Ouvre une issue ou une proposition en décrivant le problème et le résultat
   attendu.
2. Si tu changes du code, lance au minimum :

   ```bash
   cd atlas-core
   npm ci
   npm run lint
   npm run typecheck
   npm test
   ```

3. Si tu changes un chiffre, joins la commande exacte qui le reproduit et les
   conditions de la mesure (machine, charge, versions).
4. Si tu ajoutes une page, garde le ton du dépôt : on tutoie le lecteur, on
   explique le **pourquoi** de chaque brique, et on distingue toujours
   **mesuré**, **documenté** et **hypothèse**.

## Règles de rédaction

- Pas de lien interne de type ancre (`#...`) : lie directement le fichier.
- Pas de secret, de jeton, d'adresse réelle ni de donnée personnelle.
- Les identifiants de test locaux vivent uniquement dans `.env.example`.
- Les journaux bruts de mesure ne sont pas publiés. Résume les chiffres :
  machine, charge, date, résultats, décision.
- Les messages de commit sont en anglais et décrivent le changement.

## Licence des contributions

En contribuant, tu acceptes que :

- le code soit publié sous licence MIT (`LICENSE`) ;
- les textes soient publiés sous licence CC BY 4.0 (`LICENSE-docs`).

## Conduite

Sois précis et bienveillant. On corrige les erreurs avec des faits et des
mesures, pas avec des impressions.
