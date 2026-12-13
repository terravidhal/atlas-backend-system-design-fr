# Dossier « Architecture et hébergement » — [Nom du projet]

> **Statut** : brouillon · **Auteur** : [nom] · **Date** : [AAAA-MM-JJ]
> **Projet** : [nom court] · **Version** : [0.1] · **S'appuie sur** : [02, 06, 07]
>
> Ce document est une proposition, à valider par le décideur.

---

## 0. Mode d'emploi

- Remplis dans l'ordre : qualités, contraintes, architecture, hébergement,
  coûts, décisions, sortie.
- Tout prix est daté, sourcé et comparé sur 36 mois.
- Aucun nom de ville ni de pays dans les exemples.
- Supprime les crochets `[...]`.
- Les choix sont marqués « proposé, à valider par le décideur ».

---

## 1. Contexte et contraintes

| Élément | Contenu |
|---|---|
| Projet | [nom] |
| Domaine | [domaine] |
| Taille de l'équipe | [nombre ou rôles] |
| Compétences | [Linux / cloud / base / réseau] |
| Budget | [hypothèse] |
| Contrainte légale | [résidence, rétention] |
| Charge prévue | [hypothèse] |
| Disponibilité attendue | [hypothèse] |
| Date | [AAAA-MM-JJ] |

---

## 2. Caractéristiques qualité

| Caractéristique | Cible | Mesure | Priorité |
|---|---|---|---|
| Performance | [p95] | [test] | [Must] |
| Disponibilité | [%] | [métriques] | [ ] |
| Évolutivité | [facteur] | [test de charge] | [ ] |
| Maintenabilité | [critère] | [revue] | [ ] |
| Sécurité | [niveau ASVS] | [revue + tests] | [ ] |
| Coût | [budget] | [facture] | [ ] |
| Simplicité | [nombre de composants] | [revue] | [ ] |
| Portabilité | [procédure] | [test d'export] | [ ] |

**Rappel.** Deux ou trois caractéristiques dominent. Écris lesquelles et
pourquoi.

---

## 3. Architecture choisie

| Élément | Décision proposée | Justification |
|---|---|---|
| Style | [monolithe modulaire / services / autre] | [qualités, équipe, charge] |
| Modules | [liste] | [contextes métier] |
| Communication | [interne / HTTP / événements] | [besoin] |
| Données | [une base / base par service] | [transactions, propriété] |
| Déploiement | [un bloc / plusieurs] | [fréquence, équipe] |
| Transactions | [locales / sagas] | [cohérence] |
| Asynchrone | [aucun / file] | [tâches longues] |

### Diagramme de conteneurs

```mermaid
flowchart LR
    U["[Utilisateur]"] -->|"[HTTPS]"| API["[API]"]
    API -->|"[SQL]"| DB[(" [Base] ")]
    API -->|"[protocole]"| EXT["[Service externe]"]
    API -->|"[asynchrone]"| W["[Worker]"]
    W --> DB
```

### Frontières entre modules

| Module | Responsabilité | Dépend de | Ne dépend pas de |
|---|---|---|---|
| [module] | [responsabilité] | [modules] | [modules] |
| [ ] | [ ] | [ ] | [ ] |

### Règle de dépendance

- [ ] Un module n'accède pas directement aux tables d'un autre.
- [ ] Chaque module expose une interface publique.
- [ ] Les dépendances sont vérifiées par une revue ou un test.
- [ ] Les transactions restent locales à un module.

---

## 4. Découpage en services

| Signal | Présent ? | Preuve | Module concerné |
|---|---|---|---|
| Déploiement indépendant | [oui/non] | [mesure] | [module] |
| Équipe autonome | [oui/non] | [organisation] | [ ] |
| Charge asymétrique | [oui/non] | [mesure] | [ ] |
| Isolation de panne | [oui/non] | [incident] | [ ] |
| Données incompatibles | [oui/non] | [modèle] | [ ] |
| Conformité | [oui/non] | [règle] | [ ] |

### Coûts acceptés si on découpe

| Coût | Impact | Mesure de maîtrise |
|---|---|---|
| Réseau | [latence] | [timeouts] |
| Transactions | [sagas] | [compensation] |
| Données | [duplication] | [propriété] |
| Observabilité | [traces] | [corrélation] |
| CI/CD | [pipelines] | [automatisation] |
| Sécurité | [mTLS / jetons] | [rotation] |
| Exploitation | [astreinte] | [runbooks] |

### Ce qu'on refuse

| Option | Raison | Condition de réévaluation |
|---|---|---|
| [microservices] | [pas de signal] | [mesure] |
| [Kubernetes] | [surdimensionné] | [nombre de services] |
| [multi-région] | [coût] | [exigence] |

---

## 5. Hébergement

| Critère | Option A | Option B |
|---|---|---|
| Type | [serveur dédié / PaaS / conteneurs / serverless] | [ ] |
| Ce que gère le fournisseur | [ ] | [ ] |
| Ce que gère l'équipe | [ ] | [ ] |
| Mise en route | [ ] | [ ] |
| Exploitation | [ ] | [ ] |
| Sauvegardes | [ ] | [ ] |
| Montée en charge | [ ] | [ ] |
| Coût fixe | [ ] | [ ] |
| Coût variable | [ ] | [ ] |
| Verrouillage | [ ] | [ ] |
| Point unique | [ ] | [ ] |
| Convient si | [ ] | [ ] |

### Diagramme de déploiement

```mermaid
flowchart LR
    U["[Utilisateurs]"] -->|"[HTTPS]"| P["[Proxy / TLS]"]
    P --> APP["[Application]"]
    APP --> DB[(" [Base] ")]
    APP --> OBJ[(" [Stockage] ")]
    APP -->|"[sauvegarde]"| BKP[(" [Sauvegarde] ")]
```

---

## 6. Modèle de coût

### 6.1 Hypothèses

| Donnée | Valeur | Source / hypothèse |
|---|---|---|
| Utilisateurs actifs | [ ] | [hypothèse] |
| Requêtes par mois | [ ] | [hypothèse] |
| Stockage | [ ] | [hypothèse] |
| Trafic sortant | [ ] | [hypothèse] |
| Durée de comparaison | 36 mois | choix |

### 6.2 Budget sur 36 mois

| Poste | Offre | Prix relevé | Date | Unité | Renouvellement | Engagement | Total 36 mois |
|---|---|---|---|---|---|---|---|
| Calcul | [ ] | [ ] | [ ] | [mois] | [ ] | [ ] | [ ] |
| Base | [ ] | [ ] | [ ] | [mois] | [ ] | [ ] | [ ] |
| Stockage | [ ] | [ ] | [ ] | [Go/mois] | [ ] | [ ] | [ ] |
| Sauvegardes | [ ] | [ ] | [ ] | [Go/mois] | [ ] | [ ] | [ ] |
| Trafic sortant | [ ] | [ ] | [ ] | [Go] | [ ] | [ ] | [ ] |
| Domaine | [ ] | [ ] | [ ] | [an] | [ ] | [ ] | [ ] |
| Certificat | [ ] | [ ] | [ ] | [an] | [ ] | [ ] | [ ] |
| Surveillance | [ ] | [ ] | [ ] | [mois] | [ ] | [ ] | [ ] |
| Support | [ ] | [ ] | [ ] | [mois] | [ ] | [ ] | [ ] |
| Temps humain | [ ] | [ ] | [ ] | [mois] | — | — | [ ] |
| **Total** | | | | | | | **[ ]** |

### 6.3 Coûts cachés

| Coût | Présent ? | Estimation | Action |
|---|---|---|---|
| Egress | [oui/non] | [ ] | [mesure] |
| Sauvegardes | [ ] | [ ] | [ ] |
| Snapshots | [ ] | [ ] | [ ] |
| IOPS | [ ] | [ ] | [ ] |
| IPv4 | [ ] | [ ] | [ ] |
| NAT | [ ] | [ ] | [ ] |
| Logs | [ ] | [ ] | [ ] |
| Support | [ ] | [ ] | [ ] |
| Licences | [ ] | [ ] | [ ] |
| Renouvellement du domaine | [ ] | [ ] | [ ] |
| Temps humain | [ ] | [ ] | [ ] |

### 6.4 Engagement

| Question | Réponse |
|---|---|
| Modèle de facturation | [usage / mensuel / annuel / 3 ans] |
| Durée minimale | [ ] |
| Annulable ? | [oui/non] |
| Prix de renouvellement | [ ] |
| Prix plafond | [ ] |
| Frais de sortie | [ ] |
| Risque principal | [ ] |

---

## 7. Décisions (ADR)

| ADR | Sujet | Statut | Lien |
|---|---|---|---|
| [0001] | [style d'architecture] | [proposé] | [chemin] |
| [0002] | [hébergement] | [proposé] | [chemin] |
| [0003] | [base de données] | [proposé] | [chemin] |

### ADR-0001 — [Titre]

- **Statut** : proposé, à valider par le décideur
- **Date** : [AAAA-MM-JJ]
- **Décision** : [une ou deux phrases]
- **Alternatives** : [liste et raisons]
- **Conséquences** : [positives, négatives, actions]

---

## 8. Sauvegarde, reprise et sortie

| Sujet | Décision | Responsable | Preuve |
|---|---|---|---|
| Fréquence de sauvegarde | [ ] | [ ] | [journal] |
| Lieu de sauvegarde | [ ] | [ ] | [config] |
| Chiffrement | [ ] | [ ] | [config] |
| Test de restauration | [ ] | [ ] | [date] |
| RTO | [ ] | [ ] | [test] |
| RPO | [ ] | [ ] | [test] |
| Export des données | [ ] | [ ] | [essai] |
| Changement de fournisseur | [ ] | [ ] | [procédure] |

**Rappel.** Une sauvegarde non restaurée n'est pas une sauvegarde prouvée.

---

## 9. Risques

| ID | Risque | Probabilité | Impact | Mitigation | Statut |
|---|---|---|---|---|---|
| R-01 | [ ] | [ ] | [ ] | [ ] | [ouvert] |
| R-02 | [ ] | [ ] | [ ] | [ ] | [ ] |
| R-03 | [ ] | [ ] | [ ] | [ ] | [ ] |

### Hypothèses à mesurer

| ID | Hypothèse | Comment la mesurer | Date |
|---|---|---|---|
| H-01 | [ ] | [ ] | [ ] |
| H-02 | [ ] | [ ] | [ ] |

---

## 10. Sources

| Source | Lien | Utilisée pour |
|---|---|---|
| [Fowler, Monolith First] | [URL] | [décision] |
| [Microsoft, Architecture Styles] | [URL] | [styles] |
| [Microsoft, Cost Optimization] | [URL] | [coûts] |
| [AWS Savings Plans] | [URL] | [engagement] |
| [OVHcloud domains] | [URL] | [renouvellement] |
| [Hetzner pricing] | [URL] | [facturation] |

Rappel : les sources doivent être officielles ou reconnues, avec un lien
vérifié. Voir `SOURCES.md`.

---

## 11. Checklist de sortie

- [ ] Les caractéristiques qualité dominantes sont écrites avec une cible.
- [ ] Le style est choisi et justifié.
- [ ] Les frontières entre modules sont explicites.
- [ ] Chaque service éventuel répond à un signal mesuré.
- [ ] Deux hébergements au moins sont comparés.
- [ ] Le budget couvre 36 mois, taxes et options incluses.
- [ ] Le prix de renouvellement est utilisé.
- [ ] L'engagement et le risque sont explicites.
- [ ] Les coûts cachés sont listés.
- [ ] Le temps humain est compté.
- [ ] La sauvegarde et la restauration sont prévues.
- [ ] La sortie et l'export sont prévus.
- [ ] Les ADR existent.
- [ ] Les choix sont marqués « proposé, à valider par le décideur ».
- [ ] Aucun nom de ville ni de pays n'apparaît.
