# 07 — Sécurité dès la conception : STRIDE, OWASP Top 10, ASVS, données personnelles, secrets

<!-- parcours-nav:start -->
> **Tu es ici : étape 12 sur 47 du parcours.** Bloc : Conception, fiche 07.
> **Difficulté : légère** — Node seul ou lecture seule.
<!-- parcours-nav:end -->

> **Durée** : 4 h · **Prérequis** : 01, 02, 04, 05 · **Livrable** : un modèle de
> menaces et une liste d'exigences de sécurité, copiés depuis
> `modeles/07-securite-des-la-conception.md`.
>
> **Statut** : module écrit ; les décisions de conception sont proposées, à valider par le décideur.

---

## 1. Objectif

À la fin de ce module, tu sais :

- [ ] expliquer pourquoi la sécurité se décide **avant** le code ;
- [ ] poser les **quatre questions** d'un modèle de menaces ;
- [ ] dessiner un flux de données avec ses **frontières de confiance** ;
- [ ] utiliser **STRIDE** pour trouver des menaces concrètes ;
- [ ] lire l'**OWASP Top 10:2025** sans le confondre avec une méthode d'audit ;
- [ ] transformer l'**ASVS 5.0** en exigences vérifiables ;
- [ ] appliquer les principes du **RGPD** : finalité, minimisation, durée,
      sécurité, droits des personnes ;
- [ ] gérer les **secrets** sans les mettre dans Git ;
- [ ] écrire des **exigences de sécurité** avec une cible et un test ;
- [ ] reconnaître les erreurs de conception qui coûtent cher plus tard.

**Pourquoi ce module existe.** Une faille corrigée après la mise en production
coûte plus cher qu'une faille évitée sur un diagramme. La sécurité n'est pas une
couche que l'on ajoute à la fin : c'est une propriété du **besoin**, du **modèle
de données**, des **frontières** et des **décisions**. Ce module apprend à poser
les bonnes questions au bon moment, puis à écrire des exigences que l'on peut
tester.

**Ce que l'on ne fait pas encore.** On ne fait pas d'audit complet, on ne fait
pas de test d'intrusion, et on ne choisit pas encore l'hébergement (08). On
produit un **modèle de menaces proportionné** et une **liste d'exigences**. Le
code et les tests de sécurité viendront avec le projet B et l'atlas.

---

## 2. Vocabulaire

| Mot | Définition simple |
|---|---|
| **Actif** | Ce que l'on protège : données, comptes, service, réputation, secrets. |
| **Menace** | Ce qui peut nuire à un actif : vol, modification, blocage, usurpation. |
| **Vulnérabilité** | Une faiblesse qui permet à une menace de se réaliser. |
| **Risque** | La combinaison d'une probabilité et d'un impact sur un actif. |
| **Surface d'attaque** | Tout point par lequel un attaquant peut entrer ou agir. |
| **Frontière de confiance** | Une limite où le niveau de confiance change (Internet → API, API → base). |
| **Modèle de menaces** | Un document qui décrit le système, les menaces et les réponses. |
| **STRIDE** | Six familles de menaces : usurpation, altération, répudiation, divulgation, déni de service, élévation de privilèges. |
| **OWASP** | Organisation qui publie des référentiels de sécurité applicative gratuits. |
| **Top 10** | Liste de sensibilisation des dix grandes familles de risques web. |
| **ASVS** | *Application Security Verification Standard* : exigences de sécurité vérifiables. |
| **Niveau ASVS** | L1, L2 ou L3 : profondeur de vérification, du plus simple au plus exigeant. |
| **Donnée personnelle** | Toute information qui permet d'identifier une personne physique. |
| **Minimisation** | Ne collecter que ce qui est nécessaire à la finalité. |
| **Finalité** | Le but précis et légitime pour lequel une donnée est collectée. |
| **Durée de conservation** | Le temps pendant lequel la donnée est gardée, puis effacée ou anonymisée. |
| **Pseudonymisation** | Remplacer un identifiant direct par un autre, sans rendre la donnée anonyme. |
| **Anonymisation** | Rendre la réidentification raisonnablement impossible. |
| **Secret** | Une valeur qui donne un accès : mot de passe, clé, jeton, certificat. |
| **Rotation** | Remplacer régulièrement un secret par un nouveau. |
| **Moindre privilège** | Donner uniquement les droits nécessaires, pour le temps nécessaire. |
| **Défense en profondeur** | Plusieurs barrières indépendantes, pour qu'une seule erreur ne suffise pas. |
| **Échec sûr** | En cas d'erreur, refuser l'accès plutôt que l'accorder. |
| **IDOR** | *Insecure Direct Object Reference* : accéder à l'objet d'un autre en changeant son identifiant. |

---

## 3. Pourquoi la sécurité se conçoit

```mermaid
flowchart LR
    A["Besoin"] --> B["Données<br/>et actifs"]
    B --> C["Frontières<br/>de confiance"]
    C --> D["Menaces<br/>STRIDE"]
    D --> E["Exigences<br/>de sécurité"]
    E --> F["Architecture<br/>et code"]
    F --> G["Tests<br/>et revue"]
    G -.->|"incident,<br/>nouvelle menace"| D
```

La sécurité suit le même cycle que le reste de la conception. On part du besoin,
on identifie ce qui a de la valeur, on regarde qui peut y toucher, on imagine ce
qui peut mal tourner, puis on écrit des réponses vérifiables.

**Trois règles.**

1. **Proportionner.** Une association de quartier et une banque n'ont pas le même
   modèle de menaces. On protège plus ce qui a plus de valeur.
2. **Écrire les refus.** « Nous n'acceptons pas de paiement » ou « nous ne
   stockons pas de numéro de carte » sont des décisions de sécurité.
3. **Vérifier.** Une exigence de sécurité sans test est une intention. On écrit
   comment on prouvera qu'elle est tenue.

---

## 4. Le modèle de menaces

### 4.1 Les quatre questions

Le *Threat Modeling Manifesto*, repris par l'OWASP, propose quatre questions
simples :

1. **Sur quoi travaillons-nous ?** Le système, ses acteurs, ses données, ses
   flux.
2. **Que peut-il arriver de mal ?** Les menaces, classées par famille.
3. **Que fait-on ?** Réduire, transférer, éviter ou accepter chaque risque.
4. **Avons-nous bien travaillé ?** Relire, vérifier, mettre à jour.

```mermaid
flowchart TD
    Q1["1. Sur quoi<br/>travaillons-nous ?"] --> Q2["2. Que peut-il<br/>arriver de mal ?"]
    Q2 --> Q3["3. Que fait-on ?"]
    Q3 --> Q4["4. Avons-nous<br/>bien travaillé ?"]
    Q4 -.->|"le système change"| Q1
```

### 4.2 Le diagramme de flux de données

On dessine les **acteurs**, les **processus**, les **stockages** et les **flux**.
On ajoute les **frontières de confiance** : les endroits où une donnée passe
d'un zone moins sûre à une zone plus sûre.

```mermaid
flowchart LR
    U["Utilisateur<br/>(navigateur)"] -->|"HTTPS"| API["API NestJS"]
    API -->|"SQL"| DB[("PostgreSQL")]
    API -->|"stockage objet"| OBJ[("Photos")]
    API -->|"email"| MAIL["Service d'email"]
    ADM["Administrateur"] -->|"HTTPS + MFA"| API

    subgraph Z1["Zone non fiable"]
        U
    end
    subgraph Z2["Zone applicative"]
        API
    end
    subgraph Z3["Zone de données"]
        DB
        OBJ
    end

    Z1 -.->|"frontière 1"| Z2
    Z2 -.->|"frontière 2"| Z3
```

**Règle.** Chaque flèche qui traverse une frontière est un point à examiner.
Chaque stockage qui contient une donnée personnelle est un actif à protéger.

### 4.3 STRIDE

STRIDE classe les menaces en six familles. Pour chaque élément du diagramme, on
se demande quelles familles s'appliquent.

| Lettre | Menace | Propriété visée | Question à poser |
|---|---|---|---|
| **S** | Spoofing (usurpation) | Authentification | Peut-on se faire passer pour quelqu'un d'autre ? |
| **T** | Tampering (altération) | Intégrité | Peut-on modifier une donnée ou un message ? |
| **R** | Repudiation (répudiation) | Non-répudiation | Peut-on nier une action sans preuve ? |
| **I** | Information disclosure (divulgation) | Confidentialité | Peut-on lire ce qui ne nous est pas destiné ? |
| **D** | Denial of service (déni de service) | Disponibilité | Peut-on bloquer le service ou l'épuiser ? |
| **E** | Elevation of privilege (élévation) | Autorisation | Peut-on obtenir plus de droits que prévu ? |

**Origine.** STRIDE vient de Microsoft (travaux de Loren Kohnfelder et Praerit
Garg, 1999). La documentation Microsoft et le *Threat Modeling Cheat Sheet* de
l'OWASP en donnent une description comparable.

**Piège.** STRIDE n'est pas une checklist à cocher une fois. C'est une grille de
questions à appliquer aux **composants** et aux **flux** qui comptent.

### 4.4 Exemple appliqué au fil rouge

**Acteurs.** Visiteur, membre, modérateur, administrateur.

**Actifs.**

- comptes et mots de passe ;
- nom, adresse, téléphone, email des membres ;
- photos et descriptions du matériel ;
- historique des emprunts ;
- messages entre membres ;
- journaux d'audit ;
- secrets de l'application (clé de session, accès base, accès email).

**Frontières.**

1. Internet → API publique.
2. API → base de données.
3. API → stockage des photos.
4. API → service d'email.
5. Espace membre → espace modérateur.

**Menaces STRIDE (extrait).**

| Élément | S | T | R | I | D | E |
|---|---|---|---|---|---|---|
| Connexion | vol de mot de passe, bourrage d'identifiants | modification du formulaire | « ce n'est pas moi qui ai emprunté » | message d'erreur trop bavard | tentatives massives | compte membre utilisé comme modérateur |
| Emprunt | faux membre | modification des dates | retour contesté | lecture des emprunts d'un autre | réservation abusive | modifier le propriétaire d'un matériel |
| Photos | téléversement anonyme | image remplacée | — | accès à une photo privée | fichier géant | exécution de code via un fichier |
| Administration | vol de session admin | changement de rôle | action admin non tracée | export massif | saturation | accès à toutes les données |

**Réponses possibles.**

- authentification solide, mots de passe hachés, MFA pour les administrateurs ;
- contrôle d'accès **objet par objet** sur chaque emprunt et chaque photo ;
- journal d'audit horodaté pour les actions sensibles ;
- validation de la taille et du type des fichiers, stockage hors du dossier de
  code, noms de fichiers non contrôlés par l'utilisateur ;
- limitation de débit sur la connexion et les créations ;
- messages d'erreur génériques côté client, détail dans les logs internes ;
- sessions qui expirent, rotation après connexion, cookie `HttpOnly`, `Secure`,
  `SameSite`.

**Statut.** Ces réponses sont **proposées, à valider par le décideur**. Elles seront
précisées dans le projet B.

---

## 5. OWASP Top 10:2025

### 5.1 Ce que c'est, et ce que ce n'est pas

L'OWASP Top 10 est un **document de sensibilisation**. Il classe les grandes
familles de risques des applications web. Ce n'est ni une méthode d'audit
complète, ni une garantie de sécurité, ni un standard certifiable.

La version en vigueur est **OWASP Top 10:2025**. Elle remplace la version 2021.
Deux catégories sont nouvelles et une a été consolidée : la chaîne
d'approvisionnement logicielle devient une catégorie à part entière, et la
mauvaise gestion des conditions exceptionnelles apparaît comme une catégorie
distincte.

### 5.2 La liste 2025

| ID | Catégorie | Ce que cela veut dire | Premier réflexe |
|---|---|---|---|
| **A01** | Broken Access Control | On accède à une ressource sans en avoir le droit. | Vérifier les droits à chaque requête, objet par objet. |
| **A02** | Security Misconfiguration | Mauvaise configuration : droits trop larges, debug ouvert, en-têtes absents. | Configurer par défaut de façon sûre, revoir la production. |
| **A03** | Software Supply Chain Failures | Dépendance, outil de build ou artefact compromis. | Verrouiller les versions, scanner les dépendances, vérifier l'origine. |
| **A04** | Cryptographic Failures | Chiffrement absent, faible ou mal utilisé. | TLS partout, algorithmes reconnus, clés gérées. |
| **A05** | Injection | Une donnée non fiable devient du code ou une requête. | Requêtes paramétrées, validation, encodage de sortie. |
| **A06** | Insecure Design | Le défaut est dans la conception, pas dans la ligne de code. | Modèle de menaces, exigences, scénarios d'abus. |
| **A07** | Authentication Failures | Connexion, session ou récupération de compte fragiles. | Hachage lent, MFA, limitation des tentatives. |
| **A08** | Software or Data Integrity Failures | On fait confiance à un artefact ou à une donnée non vérifiée. | Signatures, sommes de contrôle, provenance, mises à jour vérifiées. |
| **A09** | Security Logging and Alerting Failures | On ne voit pas l'attaque, ou on ne l'alerte pas. | Journaliser les événements de sécurité, alerter sur les signaux utiles. |
| **A10** | Mishandling of Exceptional Conditions | Une erreur laisse le système dans un état incohérent ou ouvert. | Échouer proprement, ne pas révéler de détail, tester les erreurs. |

**À retenir.** A06 « Insecure Design » justifie ce module : certains défauts ne
se corrigent pas avec un filtre, ils se corrigent dans la conception.

### 5.3 Du Top 10 aux exigences

Le Top 10 sert à **prioriser la discussion**. Pour écrire des exigences
vérifiables, on utilise l'ASVS, qui est plus précis.

| Risque Top 10 | Exigence de sécurité typique |
|---|---|
| A01 | Chaque lecture ou modification vérifie que l'acteur possède le droit sur **cet objet**. |
| A02 | Aucun mode debug en production ; en-têtes de sécurité ; comptes par défaut désactivés. |
| A03 | Dépendances verrouillées et analysées ; build reproductible ; provenance vérifiée. |
| A04 | TLS obligatoire ; mots de passe hachés avec un algorithme lent ; clés hors du code. |
| A05 | Requêtes paramétrées ; validation stricte ; encodage adapté au contexte de sortie. |
| A06 | Modèle de menaces écrit ; scénarios d'abus ; limites métier explicites. |
| A07 | Longueur minimale selon NIST ; blocage des mots de passe compromis ; MFA admin. |
| A08 | Artefacts signés ou vérifiés ; mises à jour authentifiées ; intégrité des données. |
| A09 | Événements de sécurité journalisés ; alerte sur échecs de connexion anormaux. |
| A10 | Erreurs sans fuite d'information ; transaction annulée ; état cohérent garanti. |

---

## 6. ASVS 5.0 : des exigences vérifiables

### 6.1 Ce que c'est

L'**OWASP ASVS 5.0.0** (publiée le 30 mai 2025) est un référentiel d'exigences
de sécurité pour les applications et les services web. Chaque exigence a un
identifiant du type `v5.0.0-1.2.5`, qui permet de la citer, de la tester et de
suivre sa couverture.

L'ASVS définit **trois niveaux** :

| Niveau | À quoi il sert | Pour quel projet |
|---|---|---|
| **L1** | Première couche de défense, accessible à toute équipe. | Tout projet qui expose des données. |
| **L2** | Applications qui manipulent des données sensibles ou de l'argent. | Projet B, dès qu'il y a des comptes et des données personnelles. |
| **L3** | Applications critiques, menaces élevées, exigences fortes. | À justifier par le risque, pas par la mode. |

**Règle.** On ne vise pas L3 par défaut. On choisit le niveau en fonction des
actifs, des menaces et des obligations. On écrit ce choix dans un ADR.

### 6.2 Comment s'en servir

1. Choisir le niveau (L1, L2 ou L3).
2. Parcourir les chapitres qui concernent le projet.
3. Copier les exigences applicables dans le cahier des charges.
4. Pour chacune, écrire **comment on la vérifie** (test, revue, configuration).
5. Marquer celles qui ne s'appliquent pas, avec une justification.

```mermaid
flowchart TD
    A["Choisir le niveau<br/>L1, L2 ou L3"] --> B["Parcourir les<br/>chapitres ASVS"]
    B --> C["Retenir les exigences<br/>applicables"]
    C --> D["Écrire la preuve<br/>attendue"]
    D --> E["Tester ou<br/>faire relire"]
    E --> F["Marquer conforme<br/>ou écart accepté"]
```

**Exemples de familles couvertes.** Validation et logique métier, encodage et
assainissement, authentification, gestion de session, autorisation,
cryptographie, communication sécurisée, configuration, protection des données,
journalisation et gestion des erreurs, fichiers, API, dépendances et build.

**Piège.** L'ASVS n'est pas une liste à recopier intégralement. Une exigence
hors périmètre se documente comme telle, sinon le document devient faux.

---

## 7. Données personnelles

### 7.1 Les principes du RGPD

Le règlement européen sur la protection des données (RGPD, règlement
2016/679) s'applique dès qu'on traite des données de personnes. Ses principes
sont simples à retenir :

| Principe | Question | Exemple pour le fil rouge |
|---|---|---|
| **Licéité, loyauté, transparence** | Pourquoi et comment on collecte ? | Expliquer l'usage de l'email à l'inscription. |
| **Limitation des finalités** | À quoi sert la donnée ? | L'email sert à la connexion, pas à la publicité. |
| **Minimisation** | Est-ce vraiment nécessaire ? | Ne pas demander la date de naissance si elle ne sert pas. |
| **Exactitude** | La donnée est-elle à jour ? | Permettre de corriger son adresse. |
| **Limitation de la conservation** | Combien de temps ? | Supprimer les comptes inactifs selon une règle écrite. |
| **Intégrité et confidentialité** | Est-elle protégée ? | TLS, droits d'accès, sauvegardes chiffrées. |
| **Responsabilité** | Peut-on le prouver ? | Registre des traitements, preuves de tests. |

Deux articles sont particulièrement utiles à la conception :

- **Article 25** : protection des données **dès la conception** et **par défaut**.
  La configuration la plus protectrice doit être celle qui s'applique sans
  action de l'utilisateur.
- **Article 35** : analyse d'impact (AIPD) quand un traitement présente un
  risque élevé pour les droits et libertés.

**Conseil pratique.** La CNIL publie une explication des six grands principes et
des durées de conservation. Ces pages sont plus faciles à lire que le texte
juridique, et elles renvoient aux articles.

### 7.2 Tableau de traitement

Pour chaque donnée personnelle, écris :

| Donnée | Finalité | Base légale | Qui y accède | Durée | Suppression |
|---|---|---|---|---|---|
| Email | connexion, notifications | contrat / consentement selon le cas | membre, administrateur | tant que le compte existe | effacement à la clôture |
| Téléphone | coordination d'un emprunt | contrat | membre concerné, autre partie | durée de l'emprunt | effacement après la période |
| Adresse | remise du matériel | contrat | membre concerné, autre partie | durée de l'emprunt | effacement après la période |
| Photo de profil | identification | consentement | membres | tant que le compte existe | effacement à la clôture |
| Logs de connexion | sécurité | intérêt légitime | administrateur | durée courte et écrite | purge automatique |

**Règle.** Une donnée sans finalité écrite ne doit pas être collectée. Une durée
sans mécanisme de purge n'est pas une durée : c'est un souhait.

### 7.3 Droits des personnes

Le RGPD donne des droits : accès, rectification, effacement, limitation,
opposition, portabilité. Un backend doit prévoir :

- une procédure pour retrouver toutes les données d'une personne ;
- une procédure pour les corriger ;
- une procédure pour les supprimer ou les anonymiser ;
- une trace des demandes et des réponses.

**Piège.** Supprimer une ligne dans la table `utilisateur` ne suffit pas si des
copies existent dans les logs, les sauvegardes, les emails ou un index de
recherche. Il faut une **carte des données** et une politique de rétention.

### 7.4 Violation de données

Prévois dès la conception :

- qui détecte et qui décide ;
- ce qui est journalisé sans contenir de données sensibles ;
- comment prévenir les personnes si nécessaire ;
- comment corriger et apprendre de l'incident.

**Ne stocke pas ce que tu n'as pas besoin de stocker.** Une donnée absente ne
peut pas fuir.

---

## 8. Secrets : ne jamais les mettre dans Git

### 8.1 Ce qu'est un secret

Un secret est une valeur qui donne un accès :

- mot de passe de base de données ;
- clé d'API d'un service d'email ou de paiement ;
- clé de signature de session ;
- certificat et clé privée ;
- jeton d'accès à un stockage objet ;
- identifiants d'administration.

### 8.2 Les règles

1. **Jamais dans le code.** Pas de mot de passe en dur, pas de clé dans un
   fichier versionné.
2. **Jamais dans Git.** Un secret poussé est compromis, même si le commit est
   supprimé ensuite : l'historique et les copies existent.
3. **Un fichier d'exemple seulement.** `.env.example` montre les noms de
   variables, jamais les valeurs réelles.
4. **Un gestionnaire de secrets** pour la production : coffre, service cloud,
   variables injectées par la plateforme.
5. **Le moindre privilège.** Un service n'obtient que les secrets dont il a
   besoin.
6. **La rotation.** On sait remplacer un secret sans redéployer tout le système.
7. **La séparation des environnements.** Les secrets de développement ne sont
   pas ceux de production.
8. **Pas de secret dans les logs.** Ni dans une URL, ni dans un message
   d'erreur, ni dans une trace.

```mermaid
flowchart LR
    DEV["Développement"] -->|".env local<br/>non versionné"| APP["Application"]
    CI["CI/CD"] -->|"identité courte durée"| APP
    VAULT["Gestionnaire<br/>de secrets"] -->|"injection au démarrage"| APP
    APP -->|"logs"| LOG["Logs<br/>sans secret"]
```

### 8.3 Que faire si un secret a fuité

1. **Révoquer** le secret immédiatement.
2. **Créer** un nouveau secret.
3. **Chercher** où il a été utilisé et ce qui a été exposé.
4. **Corriger** la cause (fichier versionné, log, mauvaise permission).
5. **Documenter** l'incident et la leçon.
6. **Vérifier** que l'ancien secret ne fonctionne plus.

**Ne pas se contenter de supprimer le commit.** Ce n'est pas une remédiation.

---

## 9. Authentification et autorisation

### 9.1 Authentification : prouver qui on est

**Mots de passe.**

Le NIST SP 800-63B-4 (juillet 2025) donne des règles utiles :

- mot de passe seul : **au moins 15 caractères** ;
- mot de passe utilisé comme **un facteur parmi plusieurs** : au moins 8
  caractères ;
- ne pas imposer de règles de composition (majuscule, chiffre, symbole) ;
- ne pas imposer de changement périodique ;
- comparer le mot de passe à une liste de mots de passe compromis ou courants ;
- autoriser les gestionnaires de mots de passe et le collage ;
- stocker les mots de passe **hachés et salés**, jamais en clair ni chiffrés de
  façon réversible.

**Hachage.** L'OWASP recommande Argon2id en premier choix, avec un réglage
minimal de 19 MiB de mémoire, 2 itérations et 1 degré de parallélisme. scrypt
est le repli, bcrypt reste pour les systèmes anciens, PBKDF2 pour les contextes
qui l'exigent. Un algorithme rapide comme SHA-256 n'est pas adapté aux mots de
passe.

**MFA.** L'authentification multifacteur est fortement recommandée, et
**obligatoire pour les comptes d'administration** dans la plupart des projets
sérieux.

**Sessions.**

- cookie `HttpOnly`, `Secure`, `SameSite` adapté ;
- expiration et révocation ;
- rotation de l'identifiant après connexion ;
- stockage côté serveur ou jeton court avec mécanisme de révocation ;
- pas de donnée sensible dans un jeton lisible par le client.

### 9.2 Autorisation : vérifier ce qu'on a le droit de faire

**Règles.**

1. **Refus par défaut.** Tout est interdit sauf ce qui est explicitement permis.
2. **Vérification à chaque requête.** On ne fait pas confiance à un état caché
   dans le client.
3. **Contrôle au niveau de l'objet.** Un membre ne doit pas pouvoir lire
   l'emprunt d'un autre en changeant l'identifiant (IDOR).
4. **Rôles simples, droits explicites.** `membre`, `moderateur`, `admin`, avec
   une matrice de droits écrite.
5. **Journalisation des décisions sensibles.** Qui a fait quoi, quand, sur quel
   objet.
6. **Tests négatifs.** On teste ce qui doit être refusé, pas seulement ce qui
   doit réussir.

```mermaid
flowchart TD
    R["Requête"] --> A{"Authentifié ?"}
    A -- non --> X["401"]
    A -- oui --> B{"Droit sur<br/>cet objet ?"}
    B -- non --> Y["403"]
    B -- oui --> C{"Règle métier<br/>respectée ?"}
    C -- non --> Z["409 ou 422"]
    C -- oui --> OK["Action autorisée"]
```

**Piège classique.** Un contrôleur vérifie « l'utilisateur est connecté », mais
pas « l'utilisateur possède cet emprunt ». C'est une faille d'autorisation, pas
d'authentification.

---

## 10. Principes de conception sûre

Ces principes viennent de la littérature classique (Saltzer et Schroeder, 1975)
et restent valables.

| Principe | Sens | Exemple |
|---|---|---|
| **Moindre privilège** | Donner le minimum de droits. | Le service d'email n'a pas accès à la base. |
| **Défense en profondeur** | Plusieurs barrières. | Validation + requête paramétrée + droits base. |
| **Échec sûr** | En cas de doute, refuser. | Erreur de vérification = accès refusé. |
| **Médiation complète** | Vérifier à chaque accès. | Contrôle d'objet sur chaque route. |
| **Économie de mécanisme** | Rester simple. | Un seul mécanisme d'autorisation, pas trois. |
| **Surface d'attaque minimale** | Exposer le moins possible. | Désactiver les routes et comptes inutiles. |
| **Séparation des privilèges** | Ne pas concentrer tous les droits. | Administrateur et modérateur distincts. |
| **Ouverture du design** | La sécurité ne repose pas sur le secret du mécanisme. | Algorithmes publics, clés secrètes. |
| **Valeurs par défaut sûres** | La configuration initiale protège. | Inscriptions fermées par défaut, debug off. |
| **Moindre surprise** | Le comportement est prévisible. | Une route ne fait pas d'action cachée. |

**Règle.** Un principe sans test n'est qu'un slogan. Pour chaque principe
important, écris au moins une vérification.

---

## 11. Exigences de sécurité pour le cahier des charges

Ajoute cette section au document 02. Les identifiants sont des exemples.

| ID | Exigence | Cible | Vérification | Priorité |
|---|---|---|---|---|
| SEC-01 | Connexion par email et mot de passe | comptes membres | test e2e | Must |
| SEC-02 | Mot de passe haché avec Argon2id | aucun mot de passe en clair | revue + test | Must |
| SEC-03 | MFA pour les administrateurs | comptes admin | test manuel + revue | Should |
| SEC-04 | Autorisation objet par objet | aucun accès croisé | tests négatifs | Must |
| SEC-05 | Validation stricte des entrées | rejet des corps invalides | tests e2e | Must |
| SEC-06 | Requêtes SQL paramétrées | aucune concaténation | revue + test | Must |
| SEC-07 | TLS sur tous les flux exposés | HTTPS uniquement | configuration + test | Must |
| SEC-08 | Secrets hors du code et de Git | aucun secret versionné | scan + revue | Must |
| SEC-09 | Journalisation des événements de sécurité | connexion, droits, admin | test + revue | Must |
| SEC-10 | Erreurs sans fuite d'information | message générique côté client | test e2e | Must |
| SEC-11 | Limitation de débit sur la connexion | seuil à définir | test de charge | Should |
| SEC-12 | Données personnelles minimisées | liste justifiée | revue du modèle | Must |
| SEC-13 | Durée de conservation et purge | règle écrite + test | test de purge | Must |
| SEC-14 | Sauvegardes chiffrées et restaurées | procédure testée | test de restauration | Must |
| SEC-15 | Dépendances analysées | aucune vulnérabilité critique | CI | Must |
| SEC-16 | Téléversement de fichiers contrôlé | type, taille, nom | tests | Must |
| SEC-17 | En-têtes de sécurité HTTP | configuration | test | Should |
| SEC-18 | Analyse d'impact si risque élevé | décision écrite | revue | Selon cas |

**Rappel.** Chaque exigence doit avoir une **preuve** : un test, une revue, une
configuration vérifiée. Sinon, elle n'est pas dans le projet.

---

## 12. Erreurs fréquentes

| Symptôme | Cause probable | Correction |
|---|---|---|
| Tout le monde est admin | rôle par défaut trop large | refus par défaut, rôles explicites |
| Un membre lit l'emprunt d'un autre | contrôle d'objet absent | vérifier la propriété avant chaque lecture |
| Mot de passe en clair dans la base | hachage oublié | Argon2id + sel, migration des comptes |
| Clé d'API dans le dépôt | secret en dur | révoquer, déplacer dans un coffre, scanner |
| Message d'erreur qui révèle la requête SQL | détail renvoyé au client | message générique, détail dans les logs |
| Le site tombe sous un pic de connexions | pas de limitation | limitation de débit, files, quotas |
| Données conservées indéfiniment | pas de politique de rétention | durée écrite + purge automatique |
| Aucune trace après un incident | logs absents ou trop pauvres | journaliser les événements de sécurité |
| Dépendance critique non mise à jour | pas de veille ni de CI | scan des dépendances, mises à jour suivies |
| Debug activé en production | configuration non revue | profils d'environnement, checklist de mise en service |
| Le client décide du prix ou du rôle | confiance dans le client | recalculer et vérifier côté serveur |
| Sauvegarde jamais restaurée | on suppose que ça marche | test de restauration régulier |

---

## 13. Exercice

### Énoncé

Reprends le fil rouge « Prêt de matériel entre voisins ». Produis un modèle de
menaces proportionné :

1. la liste des actifs ;
2. un diagramme de flux avec au moins trois frontières de confiance ;
3. un tableau STRIDE pour trois éléments ;
4. cinq menaces concrètes avec une réponse et une preuve ;
5. cinq exigences de sécurité reprises de l'ASVS, avec leur niveau ;
6. un tableau de données personnelles avec finalité, durée et suppression ;
7. une liste de secrets et l'endroit où ils sont stockés ;
8. un plan simple en cas de fuite d'un secret.

### Contraintes

- [ ] Aucun nom de ville ni de pays.
- [ ] Aucune menace inventée sans lien avec un actif ou un flux.
- [ ] Chaque réponse a une preuve de vérification.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Le modèle tient en deux pages maximum pour un petit projet.

### Indice

Commence par la connexion et l'emprunt : ce sont les deux flux qui mélangent
identité, données personnelles et règles métier. La photo est le troisième
sujet, à cause du téléversement de fichiers.

### Correction — extrait

````markdown
## Actifs

- comptes et mots de passe ;
- coordonnées des membres ;
- historique des emprunts ;
- photos du matériel ;
- journaux d'audit ;
- secrets d'application.

## Frontières

1. navigateur → API ;
2. API → base de données ;
3. API → stockage des photos ;
4. espace membre → espace modérateur.

## STRIDE — connexion

| Menace | Scénario | Réponse | Preuve |
|---|---|---|---|
| Spoofing | essai massif de mots de passe | limitation de débit, MFA admin | test de charge + test e2e |
| Tampering | modification du formulaire | validation serveur | test e2e |
| Information disclosure | message « email inconnu » | message générique | test e2e |
| Elevation of privilege | compte membre promu admin | contrôle de rôle serveur | test négatif |

## Exigences ASVS (extrait)

- v5.0.0-… : mots de passe hachés avec un algorithme lent et salé (L1).
- v5.0.0-… : contrôle d'accès au niveau de l'objet (L1).
- v5.0.0-… : session invalidée après déconnexion (L1).
- v5.0.0-… : journalisation des événements d'authentification (L2).
- v5.0.0-… : validation des fichiers téléversés (L2).

## Données personnelles

| Donnée | Finalité | Durée | Suppression |
|---|---|---|---|
| Email | connexion | vie du compte | à la clôture |
| Téléphone | coordination | emprunt | après la période |
| Photo | identification | vie du compte | à la clôture |

## Secrets

| Secret | Stockage | Rotation |
|---|---|---|
| Accès base | gestionnaire de secrets | à définir |
| Clé de session | gestionnaire de secrets | à définir |
| Accès email | gestionnaire de secrets | à définir |
````

**Note.** Les identifiants ASVS exacts doivent être copiés depuis la version
5.0.0 officielle. Ne les invente pas.

### Ce que l'exercice apprend

Un modèle de menaces utile n'est pas un catalogue exhaustif : c'est une liste
courte de menaces **liées à des actifs réels**, avec une réponse et une preuve.
La sécurité se prouve par des tests et des revues, pas par des intentions.

---

## 14. Checklist de sortie

- [ ] Les actifs sont listés et hiérarchisés.
- [ ] Le diagramme de flux montre les frontières de confiance.
- [ ] STRIDE est appliqué aux composants et flux importants.
- [ ] Chaque menace retenue a une réponse et une preuve.
- [ ] Le niveau ASVS est choisi et justifié.
- [ ] Les exigences ASVS applicables sont copiées avec leur identifiant exact.
- [ ] Les exigences non applicables sont justifiées.
- [ ] Les données personnelles ont une finalité, une durée et un mode de purge.
- [ ] Les droits des personnes sont couverts par une procédure.
- [ ] Aucun secret n'est versionné.
- [ ] Un plan de fuite de secret existe.
- [ ] L'authentification et l'autorisation sont testées, y compris en négatif.
- [ ] Les erreurs ne révèlent pas de détail interne.
- [ ] Les dépendances sont analysées.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
- [ ] Les sources sont citées et présentes dans `SOURCES.md`.

---

## 15. Sources

- **OWASP** — *OWASP Top 10:2025*.
  <https://owasp.org/Top10/>. Liste 2025 des dix grandes familles de risques web.
  Vérifiée le 4 décembre 2026.
- **OWASP** — *OWASP Application Security Verification Standard 5.0.0*.
  <https://asvs.owasp.org/>. Exigences de sécurité vérifiables, publiées le
  30 mai 2025.
- **OWASP** — *Threat Modeling Cheat Sheet*.
  <https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html>.
  Quatre questions, modélisation, STRIDE, réponses et validation.
- **OWASP** — *Secrets Management Cheat Sheet*.
  <https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html>.
  Cycle de vie, stockage, rotation, audit et intégration CI/CD.
- **OWASP** — *Password Storage Cheat Sheet*.
  <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>.
  Argon2id, scrypt, bcrypt, PBKDF2, sel et poivre.
- **Microsoft Learn** — *Threats - Microsoft Threat Modeling Tool*.
  <https://learn.microsoft.com/en-us/azure/security/develop/threat-modeling-tool-threats>.
  Description officielle des six catégories STRIDE.
- **NIST** — *SP 800-63B-4, Digital Identity Guidelines: Authentication and
  Authenticator Management*, juillet 2025.
  <https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-63b-4.pdf>.
  Longueur des mots de passe, blocage des mots compromis, MFA, sessions.
- **NIST** — *SP 800-218, Secure Software Development Framework (SSDF) 1.1*,
  février 2022. <https://csrc.nist.gov/pubs/sp/800/218/final>. Pratiques de
  développement sûr, protection du logiciel, réponse aux vulnérabilités.
- **EUR-Lex** — *Règlement (UE) 2016/679 (RGPD)*.
  <https://eur-lex.europa.eu/eli/reg/2016/679/oj>. Texte officiel, notamment les
  articles 5, 25, 32, 33, 34 et 35.
- **CNIL** — *Les six grands principes du RGPD*.
  <https://www.cnil.fr/fr/comprendre-le-rgpd/les-six-grands-principes-du-rgpd>.
  Finalité, minimisation, droits, durée, sécurité.
- **CNIL** — *Les durées de conservation des données*.
  <https://www.cnil.fr/fr/les-durees-de-conservation-des-donnees>. Cycle de vie
  de la donnée et détermination des durées.
- **HashiCorp** — *Vault Documentation*.
  <https://developer.hashicorp.com/vault/docs>. Gestion centralisée des secrets,
  rotée, auditée et à moindre privilège.
- **Saltzer et Schroeder** — « The Protection of Information in Computer
  Systems », *Proceedings of the IEEE*, vol. 63, no 9, septembre 1975,
  p. 1278-1308. DOI : <https://doi.org/10.1109/PROC.1975.9939>. Version lisible :
  <https://web.mit.edu/Saltzer/www/publications/protection>. Principes de
  conception sûre.
- **Adam Shostack** — *Threat Modeling: Designing for Security*, Wiley, 2014,
  ISBN 978-1-118-80999-0. Méthode de modélisation des menaces, STRIDE, arbres
  d'attaque et remédiation.
- **Ross Anderson** — *Security Engineering*, 3e édition, Wiley, 2020,
  ISBN 978-1-119-64278-7. Vision large de la sécurité, des modèles de menace et
  du contrôle d'accès.

Toutes les explications de ce module sont originales. Les sources servent à
vérifier les notions, pas à recopier des passages.

<!-- parcours-nav-footer:start -->
---

**Étape précédente :** [06 — Choisir sa base : relationnelle, document, clé-valeur, colonnes, graphe, séries temporelles, vecteurs](06-choisir-sa-base.md) · **Étape suivante :** [08 — Choisir son architecture et son hébergement : monolithe, modules, services, coûts](08-architecture-hebergement.md)
<!-- parcours-nav-footer:end -->
