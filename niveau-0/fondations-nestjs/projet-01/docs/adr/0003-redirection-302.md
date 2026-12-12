# ADR-0003 — Redirection temporaire 302 plutôt que permanente 301

- **Statut** : accepté
- **Date** : 2026-11-29
- **Décideurs** : toi
- **Remplacé par** : —

## Contexte

Chaque ouverture d'un lien court doit passer par l'API pour trois raisons : compter le clic, vérifier l'expiration et vérifier la désactivation. Une redirection permanente (`301` ou `308`) est mise en cache par le navigateur et par les proxys. Une fois en cache, elle peut contourner le serveur pendant des semaines, et le clic n'est plus compté.

Le projet doit aussi pouvoir renvoyer `410 Gone` après expiration ou suppression. Une redirection permanente ne le permet pas sans invalidation de cache.

## Décision

Utiliser **`302 Found`** pour la redirection, avec l'en-tête **`Cache-Control: no-store`**. La réponse contient `Location: url_originale` et aucun corps.

## Alternatives considérées

1. **`301 Moved Permanently`** — refusé : cache navigateur et proxy, comptage perdu, expiration et suppression non fiables.
2. **`308 Permanent Redirect`** — refusé : même problème de permanence, avec la méthode préservée en plus, ce dont on n'a pas besoin pour un `GET`.
3. **`307 Temporary Redirect`** — possible, mais `302` est le comportement attendu par les clients et les navigateurs pour un `GET`. `307` serait utile si la méthode devait être préservée sur un `POST`, ce qui n'est pas le cas ici.
4. **Page HTML avec `meta refresh`** — refusé : moins bon pour les clients API, plus difficile à tester, et pas de sémantique HTTP claire.

## Conséquences

- **Positives** :
  - chaque clic atteint l'API et peut être compté ;
  - l'expiration et la désactivation prennent effet immédiatement ;
  - le contrat est simple et testable avec `curl -i`.
- **Négatives** :
  - le serveur porte tout le trafic de redirection ;
  - un futur CDN devrait s'appuyer sur ses logs de bord, pas sur un cache HTTP classique ;
  - `302` n'indique pas aux moteurs de recherche que le lien d'origine a définitivement changé, ce qui est acceptable pour un raccourcisseur.
- **Actions** :
  - vérifier `Cache-Control: no-store` dans les tests e2e ;
  - ne jamais remplacer `302` par `301` sans revoir le comptage ;
  - mesurer le débit de redirection avant d'envisager un cache.
