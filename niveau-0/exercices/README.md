# Exercices de conception — backend

> **Statut** : parcours proposé, à relire par toi.
> **Public** : débutant qui a fini le projet A « Carnet » et les modules 01 à 10.
> **But** : s'entraîner à concevoir un backend complet en 45 minutes, puis comparer
> sa réponse à un corrigé.
> **Dossier** : `exercices/`, un fichier par exercice.

---

## 1. Ce que tu vas apprendre

Chaque exercice reprend la méthode du dossier [`../../conception/`](../conception/) :

1. comprendre le besoin (01) ;
2. écrire un petit cahier des charges (02) ;
3. estimer l'échelle avec des hypothèses explicites ;
4. dessiner l'API et le modèle de données (03, 06) ;
5. proposer une architecture (04, 08) ;
6. justifier les choix et les compromis ;
7. traiter la sécurité dès la conception (07) ;
8. relier l'exercice à notre code quand il existe.

Le but n'est pas de trouver « la » bonne réponse. Le but est de produire une
réponse **cohérente**, avec des hypothèses visibles et des décisions justifiées.

---

## 2. Le parcours

Les dix exercices sont écrits. On les fait dans l'ordre, un par semaine, en
parallèle du projet B.

| N° | Exercice | Niveau | Thème principal | État |
|---|---|---|---|---|
| 01 | [Raccourcisseur d'URL](01-raccourcisseur-url.md) | facile | lecture massive, cache, redirection | écrit |
| 02 | [Limiteur de requêtes](02-limiteur-requetes.md) | facile | compteur distribué, atomicité | écrit |
| 03 | [Cache distribué](03-cache-distribue.md) | moyen | cohérence, invalidation, montée en charge | écrit |
| 04 | [Système de connexion](04-systeme-connexion.md) | moyen | sessions, mots de passe, abus | écrit |
| 05 | [Service de notifications](05-service-notifications.md) | moyen | file durable, reprise, idempotence | écrit |
| 06 | [File de tâches planifiées](06-file-taches-planifiees.md) | moyen | planification, bail, reprise | écrit |
| 07 | [Paiement](07-paiement.md) | moyen | transactions, idempotence, webhooks | écrit |
| 08 | [Recherche et autocomplétion](08-recherche-autocompletion.md) | difficile | index inversé, classement, fraîcheur | écrit |
| 09 | [Fil d'actualité](09-fil-actualite.md) | difficile | fan-out, cache, suppression | écrit |
| 10 | [Réservation et billetterie](10-reservation-billetterie.md) | difficile | forte concurrence, stock, paiement | écrit |

L'ordre est progressif. Les exercices 01 à 03 se font sans base de données
distribuée obligatoire : PostgreSQL et Redis suffisent pour réfléchir. Les
exercices 04 à 07 ajoutent les comptes, les files durables, la planification et
l'argent. Les exercices difficiles ajoutent trois problèmes distincts :
l'indexation et le classement (08), le fan-out et le cache de fil (09), et la
très forte concurrence sur le stock (10).

**Le raccourcisseur d'URL revient trois fois.** L'exercice 01 est une réponse
de conception chronométrée, sans code. [`projet-01`](../projet-01/README.md)
est la première livraison, en SQL direct. C02 est la révision avancée avec
TypeORM, auth, droits et Docker. Ce sont trois moments différents du parcours,
pas trois copies du même travail.

### Pourquoi ces trois exercices difficiles

La liste source contient plus de trois cas difficiles. On a gardé les trois plus
utiles pour toi, en couvrant **trois problèmes différents** plutôt que trois
variantes du même :

- **08, recherche et autocomplétion** : c'est le sujet le plus réutilisé d'un
  produit à l'autre, il relie le capstone « recherche » et l'e-commerce de
  l'atlas, et il montre le passage de PostgreSQL à un moteur dédié. C'est aussi
  l'exercice où un faux lien de la liste source (« Autocomplete » vers un autre
  sujet) aurait piégé une reprise naïve : on vérifie donc les sources.
- **09, fil d'actualité** : il relie le capstone « fil », il enseigne le fan-out,
  le compromis écriture/lecture et le cache borné, et il fait réfléchir aux
  comptes très suivis.
- **10, réservation et billetterie** : il relie le capstone « billetterie », il
  pousse la concurrence et les transactions à leur maximum, et il réutilise
  directement la règle de non-chevauchement qui sera écrite dans B02.

Le chat temps réel n'a pas été retenu comme exercice séparé : la livraison et la
reprise sont déjà travaillées dans l'exercice 05, et le transport temps réel
(WebSocket, WebRTC) est traité par les chapitres « chat » et « visio » de
l'atlas. Les trois cas retenus couvrent mieux tes besoins produit.

La réservation et la billetterie restent un exercice difficile, pas un
capstone : l'atlas garde les capstones complets, avec leurs mesures réelles.

---

## 3. Comment s'entraîner : 45 minutes seul, puis le corrigé

Le protocole est toujours le même. Chronomètre en main.

### Avant de commencer

- Ouvre seulement le fichier de l'exercice. Ne lis pas le corrigé.
- Prends une feuille ou un fichier vide.
- Écris la date et le numéro de l'exercice.

### Les 45 minutes

| Temps | Étape | Ce que tu écris |
|---:|---|---|
| 3 min | Lire l'énoncé | Acteurs, besoin, ce qui est hors périmètre |
| 7 min | 01 et 02 | Problème, cas d'usage, règles, contraintes, critères d'acceptation |
| 10 min | Échelle | Hypothèses numérotées, calculs posés, résultats |
| 10 min | API et données | Routes, codes HTTP, tables, clés, index |
| 10 min | Architecture | Un schéma, les flux, les composants |
| 5 min | Choix, compromis, sécurité | Décisions, alternatives refusées, menaces |

Si tu bloques, n'arrête pas : écris « hypothèse à vérifier » et continue. Une
hypothèse explicite vaut mieux qu'un chiffre inventé.

### Après les 45 minutes

1. Lis le corrigé en entier.
2. Compare avec ta réponse, point par point, avec la grille ci-dessous.
3. Note trois écarts : un oubli, une erreur de calcul, une décision non justifiée.
4. Le lendemain, refais l'exercice en 20 minutes, sans regarder le corrigé.

### Grille d'auto-évaluation

| Point | Question | Oui / Non |
|---|---|---|
| Besoin | Le problème est écrit sans nommer une technologie | |
| Acteurs | Chaque acteur a des droits et des interdits | |
| Périmètre | Ce qui est inclus et exclu est clair | |
| Hypothèses | Chaque chiffre est marqué comme hypothèse | |
| Calculs | Les divisions et multiplications sont posées | |
| Pic | Le facteur de pic est écrit et justifié | |
| API | Les routes et les codes HTTP sont cohérents | |
| Données | Les clés, index et contraintes sont nommés | |
| Schéma | Le schéma montre les flux et les composants | |
| Compromis | Chaque choix a une alternative refusée | |
| Sécurité | Au moins cinq menaces ont une réponse | |
| Code | Le lien avec notre code est exact ou absent | |
| Entretien | Je peux répondre aux trois questions sans lire | |

---

## 4. Les règles du dossier

- **Français simple.** Une idée par phrase. On définit un mot avant de l'utiliser.
- **Aucun chiffre inventé présenté comme réel.** Tout nombre est une hypothèse de
  travail, ou le résultat d'un calcul à partir d'une hypothèse.
- **Sources vérifiées.** Chaque lien cité a été ouvert, son statut HTTP et son
  sujet ont été contrôlés. Voir la section 6.
- **Aucun texte recopié.** La liste
  [ashishps1/awesome-system-design-resources](https://github.com/ashishps1/awesome-system-design-resources)
  est sous licence GPL-3.0. On peut citer ses liens, jamais recopier son texte.
  Un lien n'est repris que si son sujet correspond vraiment.
- **Aucun nom de ville ni de pays** dans les exemples.
- **Aucun secret** dans un document.
- **Les décisions sont proposées**, pas présentées comme prises par toi.

---

## 5. À quoi ressemble une bonne réponse

Une bonne réponse n'est pas la plus longue. Elle :

- dit clairement ce qu'elle **ne** fait pas ;
- écrit ses **hypothèses** avant ses calculs ;
- propose une **petite** architecture, puis explique quand ajouter une brique ;
- nomme le **goulot** et la **mesure** qui permettra de le confirmer ;
- traite la **sécurité** en négatif : qui ne doit pas pouvoir faire quoi ;
- reste **stable** : si une hypothèse change, on sait quelle décision change aussi.

---

## 6. Vérification des sources

Les liens de ce dossier ont été ouverts le **5 décembre 2026**. Pour chacun, le
statut HTTP final a été lu et le titre de la page a été vérifié. Un lien qui
redirige vers une page sans rapport avec le sujet n'est pas retenu.

Cette vérification compte : une liste de liens peut contenir des erreurs. Par
exemple, un lien annoncé comme « autocomplétion » peut pointer vers une page qui
n'a rien à voir. On ne reprend donc jamais un lien de confiance : on l'ouvre.

Les sources communes aux exercices :

| Source | Lien | Sert à |
|---|---|---|
| Awesome System Design Resources | <https://github.com/ashishps1/awesome-system-design-resources> | index d'idées, sans recopie |
| System Design Primer | <https://github.com/donnemartin/system-design-primer> | vocabulaire, estimations |
| System Design 101 | <https://github.com/ByteByteGoHq/system-design-101> | schémas mentaux |
| System Design (cours) | <https://github.com/karanpratapsingh/system-design> | parcours ordonné |
| InterviewReady Resources | <https://github.com/InterviewReady/system-design-resources> | sujets avancés |
| RFC 9110 — HTTP Semantics | <https://www.rfc-editor.org/rfc/rfc9110.html> | méthodes, codes, redirections |
| RFC 9111 — HTTP Caching | <https://www.rfc-editor.org/rfc/rfc9111.html> | cache HTTP |
| RFC 6585 — Additional HTTP Status Codes | <https://www.rfc-editor.org/rfc/rfc6585.html> | code 429 |
| RFC 9457 — Problem Details | <https://www.rfc-editor.org/rfc/rfc9457.html> | format d'erreur |
| OWASP Top 10 API Security 2023 | <https://api-security.owasp.org/editions/2023/en/0x11-t10/> | risques d'API |
| OWASP ASVS | <https://asvs.owasp.org/> | vérification de sécurité |
| OpenAPI 3.1.0 | <https://spec.openapis.org/oas/v3.1.0.html> | contrat d'API |

Chaque exercice ajoute ses propres lectures, également vérifiées.

---

## 7. Lien avec notre code

Le dossier relie les exercices au code existant quand c'est honnête. Il ne
prétend pas qu'un composant existe s'il n'existe pas.

| Exercice | Code existant | Ce qu'on réutilise | Ce qui manque |
|---|---|---|---|
| 01 | `niveau-0/nestjs` B04 et B05 | erreurs RFC 9457, authentification, limiteur | aucun raccourcisseur |
| 02 | `niveau-0/nestjs` B05 | limiteur d'essais de connexion | compteur atomique distribué |
| 03 | `niveau-0/nestjs` B05 | lecture de session à chaque requête | aucun cache distribué |
| 04 | `niveau-0/nestjs` B05 | sessions serveur, cookie, Argon2id, limiteur | réinitialisation, MFA, cache de session |
| 05 | `certifstudio` | envoi d'e-mails par lots avec statut | file durable et reprise automatique |
| 06 | `certifstudio` | cron protégé par un secret, lots bornés | file durable, bail, file morte |
| 07 | aucun code de paiement | — | tout le système de paiement |
| 08 | `certifstudio` + `niveau-0/nestjs` B04 | recherche `%mot%`, pagination `skip`/`take` | index de recherche, outbox, cache de suggestions |
| 09 | `niveau-0/nestjs` B02, B04, B05 | index chronologique, pagination, identité | abonnements, outbox de diffusion, fil Redis |
| 10 | `niveau-0/nestjs` B02, B04, B05 | contrainte `EXCLUDE`, pagination, identité | stock atomique, salle d'attente, commandes |

Chemins utiles pour l'exercice 02 :

- `../nestjs/B05-authentification/src/auth/auth.service.ts:36` — fenêtre
  de 15 minutes et seuil de 5 essais ;
- `../nestjs/B05-authentification/src/auth/auth.service.ts:67` — comptage
  avant de vérifier le mot de passe ;
- `../nestjs/B05-authentification/src/auth/auth.service.ts:180` — calcul
  du `Retry-After` ;
- `../nestjs/B05-authentification/src/base-de-donnees/entites/tentative-connexion.entity.ts:8`
  — une ligne par échec, avec une empreinte d'e-mail ;
- `../nestjs/B05-authentification/docs/06-authentification.md:218` —
  explication de la limite et de ses manques.

Chemins utiles pour l'exercice 03 :

- `../nestjs/B05-authentification/src/auth/auth.service.ts:117` —
  `validerSession` lit la base à chaque requête ;
- `../nestjs/B05-authentification/src/auth/infrastructure/depot-session.typeorm.ts:30`
  — lecture de la session.

Chemins utiles pour l'exercice 04 :

- `../nestjs/B05-authentification/src/utilisateurs/infrastructure/hacheur-argon2.ts:15`
  — Argon2id et ses paramètres ;
- `../nestjs/B05-authentification/src/auth/auth.service.ts:33` — durée
  de session de 8 heures ;
- `../nestjs/B05-authentification/src/auth/auth.service.ts:117` —
  validation de la session ;
- `../nestjs/B05-authentification/src/auth/infrastructure/cookies.ts:54`
  — attributs du cookie ;
- `../nestjs/B05-authentification/src/auth/infrastructure/generateur-jeton.ts:6`
  — jeton de 32 octets.

Pour l'exercice 05, le code existe dans un autre dépôt (`certifstudio`) :
`lib/certs/send.ts:28` envoie les certificats par petits lots et enregistre
`emailedAt` (`:73`) ou `emailError` (`:40`) ; `lib/certs/send-limits.ts:2` fixe
la taille du lot à 5. C'est un début de file, pas encore une file durable.

Pour l'exercice 06, le même dépôt montre un cron protégé par `CRON_SECRET` :
`app/api/cron/rattrapage/route.ts:9` et `vercel.json:3`. Il n'y a pas encore de
file de tâches datées.

L'exercice 07 n'a aucun code correspondant dans nos dépôts. On ne relie que
l'authentification de B05 et, pour le rapprochement, la tâche planifiée de
l'exercice 06.

Chemins utiles pour l'exercice 08 :

- `certifstudio/lib/certs/registry-export.ts:15` — `PAGE_SIZE = 50` ;
- `certifstudio/lib/certs/registry-export.ts:29` — requête tronquée à 100
  caractères ;
- `certifstudio/lib/certs/registry-export.ts:48` à `:52` — recherche
  `ilike '%q%'` sur quatre colonnes ;
- `certifstudio/lib/certs/registry-export.ts:82` à `:84` — tri et pagination
  par `offset` ;
- `../nestjs/B04-reponses-serialisation/src/catalogue/infrastructure/depot-materiel.typeorm.ts:24`
  à `:28` — `findAndCount` avec `skip` et `take`.

Le chemin de `certifstudio` peut varier selon la machine : le dépôt est ailleurs
que `system-design`. Les chemins ci-dessus sont donc relatifs au dépôt
`certifstudio`, pas à ce dossier.

Chemins utiles pour l'exercice 09 :

- `../nestjs/B04-reponses-serialisation/src/catalogue/infrastructure/depot-materiel.typeorm.ts:24`
  à `:28` — pagination par décalage, à remplacer par un curseur ;
- `../nestjs/B02-base-de-donnees-orm/migrations/1764850100000-AjouterContraintesEtIndex.ts:29`
  — index `materiel_cree_le_idx`, utile pour un tri chronologique ;
- `certifstudio/lib/certs/registry-export.ts:82` à `:84` — `orderBy` et
  `offset` sur un registre stable.

Chemins utiles pour l'exercice 10 :

- `../nestjs/B02-base-de-donnees-orm/migrations/1764850100000-AjouterContraintesEtIndex.ts:17`
  à `:22` — contrainte `pas_de_chevauchement` (`EXCLUDE USING gist`) ;
- `../nestjs/B02-base-de-donnees-orm/docs/00-modele-de-donnees.md:109`
  à `:114` — la même règle expliquée ;
- l'expiration des réservations reprend l'[exercice 06](06-file-taches-planifiees.md) ;
- l'idempotence du paiement reprend l'[exercice 07](07-paiement.md).

---

## 8. Prochaine étape

Ouvre [`01-raccourcisseur-url.md`](01-raccourcisseur-url.md). Lance un
chronomètre de 45 minutes. Écris ta réponse. Ensuite seulement, lis le corrigé.
