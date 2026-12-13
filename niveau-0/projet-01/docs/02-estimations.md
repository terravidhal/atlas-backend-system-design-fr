# Estimations — Raccourcisseur d'URL

## 1. Hypothèses

| Donnée | Valeur | Source / hypothèse |
|---|---|---|
| Créations de liens par jour | 5 000 | hypothèse de travail, ordre de grandeur d'un petit service |
| Redirections par jour | 100 000 | 20 fois plus de lectures que d'écritures |
| Lectures de statistiques par jour | 1 000 | 1 pour 100 redirections |
| Facteur de pic | 10 | un pic de trafic peut multiplier la moyenne par 10 |
| Taille moyenne de `url_originale` | 200 octets | hypothèse ; maximum accepté 2 048 octets |
| Taille d'une réponse de redirection | 0,5 Ko | en-têtes HTTP + `Location`, sans corps |
| Taille d'une réponse de création ou de statistiques | 2 Ko | JSON avec le lien et ses compteurs |
| Taille d'une ligne `liens` | 400 octets | UUID, code, URL, dates, en-tête de ligne et marge |
| Taille d'une ligne `clics` | 80 octets | identifiant, clé étrangère, date, en-tête et marge |
| Facteur d'index et de remplissage | ×2 pour `liens`, ×1,5 pour `clics` | index, bloat et pages partiellement remplies |
| Durée de conservation des liens | indéfinie | suppression logique |
| Durée de conservation des clics | 24 mois | proposition à valider |

## 2. Débit

Total des requêtes par jour : 5 000 + 100 000 + 1 000 = **106 000**.

- **Moyenne** : 106 000 ÷ 86 400 ≈ **1,23 req/s**.
- **Pic global** : 1,23 × 10 ≈ **12,3 req/s**, arrondi à **13 req/s**.
- **Pic des redirections** : 100 000 ÷ 86 400 × 10 ≈ **11,6 req/s**.
- **Pic des créations** : 5 000 ÷ 86 400 × 10 ≈ **0,58 req/s**.

Bande passante :

- trafic quotidien ≈ (100 000 × 0,5 Ko) + (5 000 × 2 Ko) + (1 000 × 2 Ko) ≈ **62 Mo par jour** ;
- bande passante moyenne ≈ 62 Mo ÷ 86 400 ≈ **0,7 Ko/s** ;
- bande passante au pic ≈ 13 requêtes/s × 1 Ko ≈ **13 Ko/s**.

C'est très peu. Le réseau n'est pas un facteur limitant.

## 3. Stockage

| Donnée | Taille par ligne | Lignes par an | Total par an (avec index) |
|---|---|---|---|
| `liens` | 400 octets | 5 000 × 365 = 1 825 000 | 1,825 M × 400 o × 2 ≈ **1,46 Go** |
| `clics` | 80 octets | 100 000 × 365 = 36 500 000 | 36,5 M × 80 o × 1,5 ≈ **4,38 Go** |
| **Total** | | | **≈ 5,8 Go par an** |

Sur 24 mois : environ **12 Go**, index compris. Une base PostgreSQL de 20 Go laisse une marge confortable.

Le volume de `clics` est le poste principal. C'est pour cela que la table est en ajout seul, indexée par lien et par date, et que la purge ou l'agrégation des clics est prévue plus tard.

## 4. Calcul

### CPU

- Une redirection fait une lecture par index unique (`code`) puis une insertion dans `clics`.
- Une création fait une insertion et, pour un alias personnalisé, une vérification d'unicité.
- À 13 req/s, une seule instance Node.js et une seule instance PostgreSQL sont très loin de leur limite.
- Estimation : **0,25 vCPU utile** en moyenne, **moins de 1 vCPU** au pic.

### Mémoire

- API NestJS : environ 150 à 300 Mo avec Node.js.
- PostgreSQL : 256 Mo de `shared_buffers` suffisent pour une base de quelques gigaoctets.
- Recommandation : **1 Go de RAM pour l'API**, **2 Go pour PostgreSQL** si les deux tournent sur des machines séparées.

### Connexions à la base

Connexions simultanées ≈ débit × latence :

- redirections : 11,6 × 0,100 s ≈ 1,2 connexion ;
- créations : 0,58 × 0,200 s ≈ 0,12 connexion ;
- statistiques : 0,01 × 0,150 s ≈ 0,002 connexion.

Total : **moins de 2 connexions simultanées**. Un pool de 10 connexions suffit largement, avec de la marge.

### Point chaud

Un lien viral peut recevoir beaucoup de clics. En v1, chaque clic est une insertion, sans verrou sur la ligne du lien : il n'y a donc pas de contention sur `liens`. En revanche, le `COUNT(*)` des statistiques peut devenir lent pour un lien à plusieurs millions de lignes. L'index `(lien_id, clique_le)` permet un parcours d'index, mais la réponse reste à surveiller. Une agrégation ou un cache viendra au niveau 1, étape 2, si la mesure le justifie.

## 5. Conclusion

- Le système doit tenir : **13 req/s au pic**, **environ 6 Go par an**, **moins de 2 connexions base simultanées**, **p95 < 100 ms** pour la redirection.
- Architecture suffisante : **une API NestJS sans état + une base PostgreSQL**. Pas de cache, pas de file, pas de broker, pas de microservice.
- Marge de sécurité : le test de charge visera **20 à 50 req/s**, soit 1,5 à 4 fois le pic estimé.
- Ce qui peut attendre :
  - un cache Redis pour les redirections très chaudes ;
  - une file pour le comptage asynchrone des clics ;
  - une agrégation quotidienne des clics ;
  - des réplicas de lecture.
- Coût cible : **moins de 25 USD par mois** pour une petite machine et un PostgreSQL géré ou local.
