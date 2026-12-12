// Sonde de disponibilité utilisée par Docker et par docker compose.
// Elle appelle la route `/sante/pret`, qui vérifie PostgreSQL côté serveur.
// Aucun outil externe (curl, wget) n'est nécessaire : Node 24 fournit `fetch`.
const port = process.env.PORT ?? '3000';
const url = `http://127.0.0.1:${port}/sante/pret`;

try {
  const reponse = await fetch(url, {
    // Une sonde ne doit pas rester bloquée si l'application ne répond plus.
    signal: AbortSignal.timeout(4000),
  });

  if (!reponse.ok) {
    console.error(`Sonde de disponibilité : HTTP ${reponse.status}`);
    process.exit(1);
  }

  const corps = await reponse.json();

  if (corps?.donnees?.statut !== 'ok') {
    console.error('Sonde de disponibilité : statut inattendu.');
    process.exit(1);
  }
} catch (erreur) {
  console.error(
    `Sonde de disponibilité injoignable : ${
      erreur instanceof Error ? erreur.message : String(erreur)
    }`,
  );
  process.exit(1);
}
