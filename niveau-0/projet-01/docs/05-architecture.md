# Architecture — Raccourcisseur d'URL

## 1. Contexte

Le système est seul : il n'appelle aucun service externe en v1. Les visiteurs et les clients API passent par HTTP. L'exploitant lit les logs et les métriques, pas une route métier.

```mermaid
C4Context
    title Contexte — Raccourcisseur d'URL
    Person(client, "Client API", "Crée, lit, liste et désactive des liens")
    Person(visiteur, "Visiteur", "Ouvre un lien court dans un navigateur")
    Person(exploitant, "Exploitant", "Surveille les erreurs et la latence")
    System(raccourcisseur, "Raccourcisseur d'URL", "Crée un lien, redirige et compte les clics")
    Rel(client, raccourcisseur, "Appelle", "HTTPS/JSON")
    Rel(visiteur, raccourcisseur, "Ouvre", "HTTPS")
    Rel(exploitant, raccourcisseur, "Observe", "logs et métriques")
```

## 2. Conteneurs

Deux conteneurs déployables : l'API NestJS et PostgreSQL. Pas de cache, pas de file, pas de broker.

```mermaid
C4Container
    title Conteneurs — Raccourcisseur d'URL
    Person(client, "Client API", "Crée et gère les liens")
    Person(visiteur, "Visiteur", "Ouvre un code court")
    Container(api, "API", "NestJS / TypeScript / Node.js", "Expose /liens et /{code}, valide et applique les règles")
    ContainerDb(db, "Base de données", "PostgreSQL", "Stocke les liens et les clics")
    Rel(client, api, "Appelle", "HTTPS/JSON")
    Rel(visiteur, api, "Ouvre", "HTTPS")
    Rel(api, db, "Lit et écrit", "SQL")
```

## 3. Composants

L'API est un monolithe modulaire à un seul contexte métier : `liens`. Les clics sont une partie du même contexte, pas un service séparé.

```mermaid
C4Component
    title Composants — API NestJS
    Container_Boundary(api, "API NestJS") {
        Component(ctrlLiens, "Contrôleur Liens", "NestJS", "Routes /liens : validation HTTP, statut, Location")
        Component(ctrlRedirect, "Contrôleur Redirection", "NestJS", "Route /{code} : résout et redirige")
        Component(service, "Service Liens", "TypeScript", "Orchestre création, lecture, liste, désactivation et comptage")
        Component(domain, "Domaine Lien", "TypeScript", "Code court, URL, expiration, statut, invariants")
        Component(repoLien, "Repository Liens", "Interface + adaptateur SQL", "Persistance des liens")
        Component(repoClic, "Repository Clics", "Interface + adaptateur SQL", "Insertion d'un clic et agrégats")
    }
    ContainerDb(db, "PostgreSQL", "PostgreSQL", "Tables liens et clics")
    Rel(ctrlLiens, service, "Appelle")
    Rel(ctrlRedirect, service, "Appelle")
    Rel(service, domain, "Utilise")
    Rel(service, repoLien, "Utilise")
    Rel(service, repoClic, "Utilise")
    Rel(repoLien, db, "Lit et écrit", "SQL")
    Rel(repoClic, db, "Écrit et lit", "SQL")
```

L'étape 7 a retenu un pilote SQL direct : `pg` en production et `PGlite` dans les tests, tous deux derrière l'interface `SqlClient`. Pas d'ORM : les requêtes SQL restent visibles et la même migration sert partout. Le domaine ne connaît ni NestJS ni PostgreSQL, et les repositories sont derrière des interfaces.

## 4. Séquence — création d'un lien

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client API
    participant API as API NestJS
    participant Dom as Domaine Lien
    participant DB as PostgreSQL

    Client->>API: POST /liens {url_originale, code?, expire_le?}
    API->>API: Valider le DTO et la taille du corps

    alt Données invalides
        API-->>Client: 400 application/problem+json
    else Données valides
        API->>Dom: créer(url_originale, code?, expire_le?)
        Dom->>Dom: Valider le schéma, le format et l'expiration

        alt Alias personnalisé fourni
            API->>DB: SELECT 1 FROM liens WHERE code = $1
            DB-->>API: libre ou déjà pris
        end

        alt Code déjà pris
            API-->>Client: 409 application/problem+json
        else Code libre
            API->>DB: INSERT INTO liens (...) RETURNING id, cree_le
            DB-->>API: id, cree_le
            API-->>Client: 201 Created + Location + Lien
        end
    end
```

## 5. Séquence — redirection et comptage

```mermaid
sequenceDiagram
    autonumber
    actor Visiteur
    participant API as API NestJS
    participant DB as PostgreSQL

    Visiteur->>API: GET /{code}
    API->>DB: SELECT url_originale, expire_le, supprime_le FROM liens WHERE code = $1
    DB-->>API: lien ou aucune ligne

    alt Code inconnu
        API-->>Visiteur: 404 application/problem+json
    else Lien supprimé ou expiré
        API-->>Visiteur: 410 application/problem+json
    else Lien actif
        API->>DB: INSERT INTO clics (lien_id) VALUES ($1)
        alt Insertion du clic en échec
            DB-->>API: erreur
            API->>API: log + métrique, puis continuer
        else Insertion réussie
            DB-->>API: OK
        end
        API-->>Visiteur: 302 Found + Location + Cache-Control: no-store
    end
```

Le comptage est **best-effort** : une panne d'écriture du clic ne doit pas empêcher un visiteur d'atteindre sa destination. L'échec est visible dans les logs et les métriques.

## 6. Séquence — lecture des statistiques

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client API
    participant API as API NestJS
    participant DB as PostgreSQL

    Client->>API: GET /liens/{id}
    API->>DB: SELECT ... FROM liens WHERE id = $1

    alt UUID inconnu
        DB-->>API: aucune ligne
        API-->>Client: 404 application/problem+json
    else Lien trouvé
        DB-->>API: lien
        API->>DB: SELECT count(*), min(clique_le), max(clique_le) FROM clics WHERE lien_id = $1
        DB-->>API: total, premier clic, dernier clic
        API-->>Client: 200 Lien + statistiques
    end
```

## 7. Notes

### Décisions visibles

- Un seul conteneur applicatif et une seule base : voir ADR-0001.
- Codes Base36 générés côté serveur, alias personnalisé validé : voir ADR-0002.
- Redirection `302` avec `Cache-Control: no-store` : voir ADR-0003.
- Contrat OpenAPI 3.1 et erreurs RFC 9457 : voir ADR-0004.
- Comptage synchrone best-effort, table `clics` en ajout seul : voir ADR-0005.
- Pas d'authentification ni de quota en v1 : voir ADR-0006.

### Points à surveiller

- Le `COUNT(*)` des statistiques peut devenir lent sur un lien viral. L'index aide, mais il faudra mesurer.
- Une redirection `301` casserait le comptage. Le contrat impose `302`.
- Le code court doit rester non devinable pour les codes générés. Les alias personnalisés peuvent être devinables : c'est accepté en v1.
- Sans authentification, l'API ne doit pas être exposée publiquement. La limitation de débit est traitée dans l'exercice 02 et dans B05.
- Le domaine public et la construction de `url_courte` viendront d'une variable de configuration, pas d'une valeur codée en dur.
