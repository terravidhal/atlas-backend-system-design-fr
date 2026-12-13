# Dossier « Sécurité dès la conception » — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [01, 02, 04]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : périmètre, actifs, flux, frontières, STRIDE, ASVS,
  données personnelles, secrets, authentification, tests.
- Supprime les crochets `[...]` et les lignes d'aide.
- Aucun nom de ville ni de pays dans les exemples.
- Chaque menace retenue doit avoir une réponse et une preuve.
- Les choix sont marqués « proposé, à valider par le décideur ».

---

## 1. Périmètre et niveau visé

| Élément | Contenu |
|---|---|
| Projet | [nom] |
| Ce qui est dans le périmètre | [API, base, stockage, email, admin] |
| Ce qui est hors périmètre | [réseau, poste client, fournisseur] |
| Niveau ASVS visé | [L1 / L2 / L3] |
| Justification du niveau | [actifs, menaces, obligations] |
| Responsable sécurité | [rôle] |
| Date | [AAAA-MM-JJ] |

---

## 2. Actifs

| ID | Actif | Pourquoi il compte | Sensibilité | Propriétaire |
|---|---|---|---|---|
| A-01 | [comptes] | [accès au service] | [élevée] | [rôle] |
| A-02 | [données personnelles] | [vie privée] | [élevée] | [rôle] |
| A-03 | [données métier] | [intégrité] | [moyenne] | [rôle] |
| A-04 | [secrets] | [accès technique] | [élevée] | [rôle] |
| A-05 | [disponibilité] | [service rendu] | [moyenne] | [rôle] |

### Ce qu'on refuse de stocker

| Donnée | Raison du refus | Conséquence |
|---|---|---|
| [donnée] | [pas nécessaire] | [fonctionnalité adaptée] |
| [donnée] | [risque trop élevé] | [sous-traitance ou absence] |

---

## 3. Diagramme de flux et frontières de confiance

```mermaid
flowchart LR
    U["[Acteur]"] -->|"[protocole]"| API["[API]"]
    API -->|"[protocole]"| DB[(" [Base] ")]
    API -->|"[protocole]"| EXT["[Service externe]"]
    ADM["[Administrateur]"] -->|"[protocole + MFA]"| API

    subgraph Z1["[Zone non fiable]"]
        U
    end
    subgraph Z2["[Zone applicative]"]
        API
    end
    subgraph Z3["[Zone de données]"]
        DB
    end
```

### Frontières

| ID | Frontière | De | Vers | Ce qui la protège |
|---|---|---|---|---|
| F-01 | [Internet → API] | [navigateur] | [API] | [TLS, authentification, validation] |
| F-02 | [API → base] | [API] | [base] | [compte dédié, moindre privilège] |
| F-03 | [API → stockage] | [API] | [stockage] | [jeton court, type de fichier] |
| F-04 | [membre → admin] | [membre] | [admin] | [rôle, MFA, journal] |

---

## 4. Modèle de menaces STRIDE

| Élément | S | T | R | I | D | E |
|---|---|---|---|---|---|---|
| [connexion] | [menace] | [menace] | [menace] | [menace] | [menace] | [menace] |
| [emprunt] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [fichier] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [administration] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### Menaces retenues

| ID | Menace | STRIDE | Scénario | Impact | Réponse | Preuve |
|---|---|---|---|---|---|---|
| M-01 | [menace] | [S/T/R/I/D/E] | [scénario] | [faible/moyen/élevé] | [mesure] | [test/revue] |
| M-02 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| M-03 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| M-04 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| M-05 | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### Risques acceptés

| ID | Risque | Pourquoi on l'accepte | Qui décide | Date de réexamen |
|---|---|---|---|---|
| R-01 | [risque] | [raison] | [rôle] | [date] |
| R-02 | [ ] | [ ] | [ ] | [ ] |

---

## 5. Exigences ASVS

| ID | Identifiant ASVS | Exigence | Niveau | Applicable | Preuve |
|---|---|---|---|---|---|
| S-01 | [v5.0.0-...] | [exigence] | [L1/L2/L3] | [oui/non] | [test/revue] |
| S-02 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-03 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-04 | [ ] | [ ] | [ ] | [ ] | [ ] |
| S-05 | [ ] | [ ] | [ ] | [ ] | [ ] |

### Exigences non applicables

| Identifiant ASVS | Raison | Remplacée par |
|---|---|---|
| [v5.0.0-...] | [hors périmètre / sans objet] | [mesure équivalente] |
| [ ] | [ ] | [ ] |

---

## 6. Données personnelles

| Donnée | Finalité | Base légale | Accès | Durée | Suppression | Sensible ? |
|---|---|---|---|---|---|---|
| [donnée] | [finalité] | [contrat/consentement/intérêt légitime] | [rôles] | [durée] | [mécanisme] | [oui/non] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

### Droits des personnes

| Droit | Comment on l'exerce | Délai | Preuve |
|---|---|---|---|
| Accès | [procédure] | [délai] | [trace] |
| Rectification | [procédure] | [délai] | [trace] |
| Effacement | [procédure] | [délai] | [trace] |
| Portabilité | [procédure] | [délai] | [trace] |

### Analyse d'impact

| Question | Réponse |
|---|---|
| Traitement à risque élevé ? | [oui / non / à évaluer] |
| AIPD nécessaire ? | [oui / non] |
| Mesures prévues | [mesures] |

---

## 7. Secrets

| Secret | Où il est stocké | Qui y accède | Rotation | Preuve |
|---|---|---|---|---|
| [accès base] | [gestionnaire] | [service] | [durée] | [revue] |
| [clé de session] | [gestionnaire] | [API] | [durée] | [revue] |
| [accès email] | [gestionnaire] | [service email] | [durée] | [revue] |

### Règles

- [ ] Aucun secret dans le code ou dans Git.
- [ ] `.env.example` ne contient que des noms de variables.
- [ ] Les secrets de développement et de production sont séparés.
- [ ] Les logs ne contiennent aucun secret.
- [ ] Un plan de révocation existe.

### Plan en cas de fuite

| Étape | Action | Responsable | Preuve |
|---|---|---|---|
| 1 | Révoquer | [rôle] | [journal] |
| 2 | Remplacer | [rôle] | [journal] |
| 3 | Chercher l'exposition | [rôle] | [rapport] |
| 4 | Corriger la cause | [rôle] | [commit] |
| 5 | Documenter | [rôle] | [fiche incident] |

---

## 8. Authentification et autorisation

| Sujet | Décision proposée | Preuve |
|---|---|---|
| Méthode de connexion | [email + mot de passe / autre] | [test] |
| Longueur minimale | [selon NIST] | [test] |
| Hachage | [Argon2id / scrypt / bcrypt] | [revue] |
| MFA | [obligatoire admin / recommandée] | [test] |
| Session | [cookie / jeton, durée] | [test] |
| Rôles | [liste] | [matrice] |
| Contrôle d'objet | [règle] | [tests négatifs] |
| Refus par défaut | [oui] | [revue] |

### Matrice des droits

| Action | Visiteur | Membre | Modérateur | Admin |
|---|---|---|---|---|
| Lire une annonce | [oui] | [oui] | [oui] | [oui] |
| Créer un emprunt | [non] | [oui] | [oui] | [oui] |
| Modérer | [non] | [non] | [oui] | [oui] |
| Gérer les rôles | [non] | [non] | [non] | [oui] |

---

## 9. Journalisation et réponse

| Événement | Niveau | Champs | Rétention | Alerte |
|---|---|---|---|---|
| Connexion réussie | [info] | [acteur, date, IP] | [durée] | [non] |
| Connexion échouée | [warn] | [acteur, date, IP] | [durée] | [seuil] |
| Changement de rôle | [info] | [acteur, cible, date] | [durée] | [oui] |
| Accès refusé | [warn] | [acteur, objet, route] | [durée] | [seuil] |
| Erreur serveur | [error] | [route, code, trace] | [durée] | [oui] |

**Rappel.** Jamais de mot de passe, de jeton ni de donnée personnelle inutile
dans un log.

---

## 10. Tests de sécurité

| Test | Ce qu'il prouve | Niveau | Commande / méthode |
|---|---|---|---|
| Accès sans jeton | refus | e2e | [commande] |
| Accès à l'objet d'un autre | refus | e2e | [commande] |
| Rôle insuffisant | refus | e2e | [commande] |
| Corps invalide | 400 | e2e | [commande] |
| Injection SQL | requête paramétrée | revue + test | [commande] |
| Téléversement interdit | refus | e2e | [commande] |
| Erreur sans détail | pas de fuite | e2e | [commande] |
| Dépendances | pas de critique | CI | [commande] |

---

## 11. Décisions et ADR

| ADR | Sujet | Statut | Lien |
|---|---|---|---|
| [0001] | [niveau ASVS] | [proposé] | [chemin] |
| [0002] | [mécanisme d'authentification] | [proposé] | [chemin] |

---

## 12. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [OWASP Top 10:2025] | [URL] | [risques] |
| [OWASP ASVS 5.0.0] | [URL] | [exigences] |
| [OWASP Threat Modeling] | [URL] | [méthode] |
| [NIST SP 800-63B-4] | [URL] | [authentification] |
| [RGPD] | [URL] | [données personnelles] |
| [CNIL] | [URL] | [principes, durées] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 13. Checklist de sortie

- [ ] Les actifs sont listés et hiérarchisés.
- [ ] Le diagramme montre les frontières de confiance.
- [ ] STRIDE est appliqué aux éléments importants.
- [ ] Chaque menace retenue a une réponse et une preuve.
- [ ] Le niveau ASVS est choisi et justifié.
- [ ] Les exigences ASVS applicables sont citées avec leur identifiant exact.
- [ ] Les exigences non applicables sont justifiées.
- [ ] Chaque donnée personnelle a une finalité, une durée et une purge.
- [ ] Les droits des personnes sont couverts par une procédure.
- [ ] Aucun secret n'est versionné.
- [ ] Un plan de fuite de secret existe.
- [ ] L'authentification et l'autorisation sont testées en négatif.
- [ ] Les erreurs ne révèlent pas de détail interne.
- [ ] Les dépendances sont analysées.
- [ ] Les décisions sont marquées « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
