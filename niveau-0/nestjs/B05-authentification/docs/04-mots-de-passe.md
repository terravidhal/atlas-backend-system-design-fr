# Mots de passe — hachage et choix d'Argon2id

> **Date** : 5 décembre 2026.
> **But** : expliquer pourquoi et comment un mot de passe est transformé avant
> d'être stocké, et justifier le choix d'Argon2id pour le projet B.

## 1. Le problème

Un mot de passe est un secret partagé entre la personne et le service. Si la
base de données est copiée par un attaquant, un mot de passe stocké en clair est
immédiatement utilisable. Il permet aussi d'essayer le même mot de passe sur
d'autres services, car beaucoup de gens le réutilisent.

La règle du projet est simple : **le mot de passe en clair n'est jamais écrit
dans la base, ni dans un journal, ni dans une réponse HTTP**.

## 2. Hacher n'est pas chiffrer

| Opération | Ce qu'elle fait | Réversible ? | Usage |
|---|---|---|---|
| Chiffrement | transforme un message avec une clé | oui, avec la clé | protéger une donnée que l'on doit relire |
| Hachage | transforme un message en empreinte de taille fixe | non, en pratique | vérifier un mot de passe |

Pour vérifier un mot de passe, on ne « déchiffre » pas le hash. On recalcule le
hash du mot de passe fourni, avec le même sel et les mêmes paramètres, puis on
compare les deux empreintes.

```mermaid
flowchart LR
    A["Mot de passe en clair"] --> B["Argon2id<br/>+ sel aléatoire"]
    B --> C["Hash stocké en base"]
    D["Mot de passe saisi<br/>plus tard"] --> E["Argon2id<br/>+ même sel"]
    E --> F["Hash recalculé"]
    C --> G{"Les deux hash<br/>sont-ils égaux ?"}
    F --> G
    G -->|oui| H["Accès autorisé"]
    G -->|non| I["Accès refusé"]
```

En B03, on apprend à produire le hash. En B05, on apprend à le vérifier avec
`argon2.verify`, puis à ouvrir une session. On vérifie aussi un hash factice
quand l'email est inconnu, pour que la durée de réponse ne révèle pas
l'existence d'un compte.

## 3. Pourquoi un sel

Un sel est une valeur aléatoire ajoutée au mot de passe avant le hachage. Il est
stocké à côté du hash, souvent dans la même chaîne. Son but n'est pas d'être
secret : il empêche deux personnes ayant le même mot de passe d'obtenir le même
hash.

Sans sel, un attaquant peut précalculer les hash des mots de passe les plus
courants dans une grande table (une « rainbow table ») et les comparer à toute
la base en une fois. Avec un sel différent par compte, ce précalcul devient
inutilisable.

Argon2 génère lui-même un sel aléatoire à chaque appel. C'est pourquoi hacher
deux fois la même chaîne donne deux hash différents.

## 4. Pourquoi Argon2id plutôt que bcrypt

Les deux sont de bons algorithmes. Le choix dépend de contraintes vérifiables,
pas de la mode.

| Critère | Argon2id | bcrypt |
|---|---|---|
| Recommandation OWASP | premier choix | acceptable, après Argon2id et scrypt |
| Coût mémoire réglable | oui | non |
| Résistance aux attaques par GPU | forte grâce à la mémoire | moyenne |
| Résistance aux attaques par canal auxiliaire | conçue pour | partielle |
| Limite de longueur | pas de limite pratique | 72 octets, tronqués au-delà |
| Sortie standard | `$argon2id$...` | `$2b$...` |
| Bibliothèque retenue | `argon2@0.45.2` | — |

Deux raisons ont décidé le projet :

1. **La mémoire est un levier de sécurité.** Argon2id permet d'exiger une
   quantité de mémoire par tentative. Un attaquant qui teste des milliards de
   mots de passe doit donc payer cette mémoire pour chaque essai, ce qui réduit
   fortement l'intérêt d'une ferme de GPU.
2. **La limite de 72 octets de bcrypt.** Elle n'est pas bloquante pour des mots
   de passe ordinaires, mais elle oblige à expliquer une troncature silencieuse.
   Argon2id évite cette subtilité dans un cours pour débutants.

bcrypt reste un choix défendable. Si une équipe impose bcrypt, on utilise un
facteur de travail d'au moins 10 et on documente la limite de 72 octets. On ne
mélange pas plusieurs algorithmes sans raison.

## 5. Les paramètres retenus

L'OWASP Password Storage Cheat Sheet recommande Argon2id avec, au minimum,
l'une de ces configurations :

- 19 Mio de mémoire, 2 passages, 1 fil ; ou
- 46 Mio de mémoire, 1 passage, 1 fil.

Le projet retient la première, plus légère en mémoire pour une petite machine :

```ts
{
  type: argon2.argon2id,
  memoryCost: 19456, // 19 Mio
  timeCost: 2,       // deux passages
  parallelism: 1,    // un fil
}
```

Ces valeurs sont écrites dans le code, pas laissées aux valeurs par défaut du
paquet. Un changement de paramètre devient ainsi une décision visible, à
documenter et à tester.

Le hash produit ressemble à ceci :

```text
$argon2id$v=19$m=19456,t=2,p=1$<sel>$<empreinte>
```

- `v=19` : version d'Argon2 ;
- `m`, `t`, `p` : mémoire, passages et parallélisme ;
- le sel et l'empreinte suivent, encodés en base64.

Le sel n'est pas secret. Les paramètres non plus. Le mot de passe, lui, ne doit
jamais apparaître.

## 6. Règles de mot de passe

Le projet applique des règles simples et compatibles avec les recommandations
du NIST SP 800-63B-4 :

- longueur minimale de **12 caractères** (le NIST impose au moins 8 et
  recommande davantage ; 12 est un choix de ce cours) ;
- longueur maximale de **200 caractères**, pour éviter un déni de service sur
  une entrée absurde ;
- pas de règle de composition imposée (majuscule, chiffre, symbole) : elles
  poussent souvent à des mots de passe prévisibles ;
- pas de troncature du mot de passe ;
- comparaison et hachage côté serveur uniquement.

En production, on ajoute aussi une liste de mots de passe compromis ou trop
courants. La limitation du nombre de tentatives, elle, est traitée en B05 :
cinq échecs par email et par fenêtre de quinze minutes, puis une réponse `429`.
La liste de mots de passe compromis reste un sujet ultérieur.

## 7. Ce que le code fait et ne fait pas

**Ce qu'il fait :**

- valide le DTO avant d'appeler le service ;
- normalise l'email, pas le mot de passe ;
- hache le mot de passe avec Argon2id à l'inscription ;
- vérifie un mot de passe à la connexion avec `argon2.verify` ;
- vérifie un hash factice quand l'email est inconnu ;
- transmet seulement le hash au dépôt ;
- ne renvoie jamais le hash dans la réponse HTTP.

**Ce qu'il ne fait pas encore :**

- réinitialiser un mot de passe oublié ;
- vérifier le mot de passe contre une liste de fuites connues (production) ;
- imposer un second facteur (MFA).

## 8. Erreurs à éviter

| Erreur | Pourquoi c'est dangereux |
|---|---|
| stocker le mot de passe en clair | une copie de la base donne tous les comptes |
| utiliser MD5 ou SHA-1 | trop rapides, cassés pour les mots de passe |
| hacher sans sel | les rainbow tables redeviennent utiles |
| utiliser un sel fixe pour tous | le précalcul redevient partagé |
| baisser les paramètres « pour aller plus vite » | le coût de l'attaque baisse aussi |
| journaliser le corps de la requête | le mot de passe se retrouve dans les logs |
| renvoyer le hash dans l'API | il devient une cible à part entière |

## 9. Sources

Consultées le 5 décembre 2026.

- OWASP — Password Storage Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- OWASP — Authentication Cheat Sheet :
  <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
- OWASP ASVS 5.0.0 : <https://asvs.owasp.org/>
- NIST SP 800-63B-4 — Digital Identity Guidelines :
  <https://csrc.nist.gov/pubs/sp/800/63/B/4/final>
- RFC 9106 — Argon2 Memory-Hard Function :
  <https://www.rfc-editor.org/rfc/rfc9106.html>
- Argon2 — dépôt de référence :
  <https://github.com/P-H-C/phc-winner-argon2>
- `argon2` — paquet npm : <https://www.npmjs.com/package/argon2>
- Node.js — `crypto.scrypt` :
  <https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback>
