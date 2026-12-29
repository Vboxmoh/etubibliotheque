# EtuBibliothèque

Application de gestion des étudiants abonnés à une bibliothèque, réalisée dans le cadre du projet 2 du parcours **Expert DevOps** d'OpenClassrooms : *Testez et améliorez une application existante*.

À partir du code de départ fourni (inscription des agents uniquement), le projet ajoute :
- **Exercice 1** : correction de l'authentification (`/api/login`), génération de tokens **JWT**, écran de connexion, **API CRUD sécurisée** des étudiants et écrans associés ;
- **Exercice 2** : tests **unitaires, d'intégration et E2E**, avec une couverture supérieure à 80 % sur chaque niveau.

## Sommaire
- [Stack technique](#stack-technique)
- [Architecture](#architecture)
- [Prérequis](#prérequis)
- [Lancer l'application](#lancer-lapplication)
- [API](#api)
- [Tests et couverture](#tests-et-couverture)
- [Troubleshooting](#troubleshooting)
- [Raccourcis de projet](#raccourcis-de-projet)

## Stack technique

| Partie | Technologies |
|---|---|
| Back-end | Java 21, Spring Boot 3.5, Spring Security, Spring Data JPA, MapStruct, Lombok, JJWT 0.12 |
| Base de données | MySQL 8.4, lancé automatiquement dans Docker par `spring-boot-docker-compose` |
| Front-end | Angular 19, Angular Material, Bootstrap 4, RxJS |
| Tests back | JUnit 5, Mockito, MockMvc, Testcontainers (MySQL 8.4), JaCoCo |
| Tests front | Jest, Cypress, Istanbul (`@cypress/code-coverage`) |

## Architecture

```
etubibliotheque/
├── backend/            API REST Spring Boot (port 8080)
│   └── src/main/java/com/openclassrooms/etudiant/
│       ├── controller/       entrées/sorties HTTP (DTO uniquement)
│       ├── service/          logique métier, JwtService
│       ├── repository/       accès aux données (Spring Data JPA)
│       ├── entities/         User, Student
│       ├── dto/ mapper/      objets échangés et conversion MapStruct
│       ├── handler/          traduction des exceptions en codes HTTP
│       └── configuration/security/   Spring Security + filtre JWT
├── frontend/           application Angular (port 4200)
│   ├── src/app/
│   │   ├── core/             modèles, services HTTP, intercepteur, guard, utilitaires
│   │   └── pages/            login, register, students (liste, détail, formulaire)
│   └── cypress/              tests E2E et configuration de la couverture
└── docs/
    ├── test-plan.md    plan de tests et résultats
    └── coverage/       captures des rapports de couverture
```

**Parcours d'une requête authentifiée :** le guard Angular vérifie qu'un token est présent → l'intercepteur ajoute `Authorization: Bearer <token>` → le proxy de développement redirige `/api` vers le port 8080 → le filtre `JwtAuthenticationFilter` vérifie le token → controller → service → repository → MySQL.

## Prérequis

| Outil | Version | Remarque |
|---|---|---|
| JDK | 21 | testé avec Eclipse Temurin 21 |
| Maven | — | inutile à installer : le Maven Wrapper du projet télécharge Maven 3.9.11 |
| Docker Desktop | 4.x (Docker Engine 29) | doit être démarré pour le back et les tests d'intégration |
| Node.js | 22 LTS | Angular 19 supporte Node 18.19, 20 et 22, pas les versions supérieures |

## Lancer l'application

### 1. Variables d'environnement
Le fichier `backend/.env` n'est pas versionné. Il se crée à partir du modèle `backend/.env.example` :
```powershell
cd backend
Copy-Item .env.example .env
```
Remplacer ensuite les valeurs `change_me` par ses propres mots de passe, et `JWT_SECRET` par une clé aléatoire d'au moins 32 octets encodée en Base64, générée avec :
```powershell
$b = New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

### 2. Back-end
Docker Desktop doit être démarré.
```powershell
cd backend
.\mvnw.cmd spring-boot:run
```
Au démarrage, Spring Boot lance le conteneur MySQL défini dans `compose.yaml`, puis l'API sur **http://localhost:8080**. La commande doit être lancée depuis `backend/`, car l'application lit le fichier `.env` dans le dossier courant.

### 3. Front-end
```powershell
cd frontend
npm install
npm run start
```
L'application est disponible sur **http://localhost:4200**. Le fichier `proxy.conf.json` redirige les appels `/api` vers le back.

### 4. Premier utilisateur
1. Créer un agent sur **http://localhost:4200/register**.
2. Se connecter sur **http://localhost:4200/login**.
3. Gérer les étudiants depuis **http://localhost:4200/students**.

## API

| Méthode | URL | Authentification | Réponse |
|---|---|---|---|
| `POST` | `/api/register` | non | 201, ou 400 (champ manquant, login déjà utilisé) |
| `POST` | `/api/login` | non | 200 `{ "token": "..." }`, 400 (champ vide) ou 401 (identifiants faux) |
| `GET` | `/api/students` | Bearer token | 200, liste des étudiants |
| `GET` | `/api/students/{id}` | Bearer token | 200, ou 404 |
| `POST` | `/api/students` | Bearer token | 201, ou 400 (validation, email en doublon) |
| `PUT` | `/api/students/{id}` | Bearer token | 200, 400 ou 404 |
| `DELETE` | `/api/students/{id}` | Bearer token | 204, ou 404 |

Sans token valide, les routes `/api/students` renvoient **401**. Le token JWT est signé en HS256 et expire au bout d'une heure.

## Tests et couverture

| Niveau | Commande (depuis le dossier indiqué) | Rapport | Tests | Instructions | Branches | Lignes |
|---|---|---|---|---|---|---|
| Back (unitaires + intégration) | `backend/` → `.\mvnw.cmd clean test` | `backend/target/site/jacoco/index.html` | 40 | **93 %** | 76 % | 92 % |
| Front (unitaires) | `frontend/` → `npm test` | `frontend/coverage/index.html` | 51 | **95 %** | 100 % | 95 % |
| E2E | voir ci-dessous | `frontend/coverage-e2e/index.html` | 22 | **99 %** | 98 % | 99 % |

**Métrique retenue pour le seuil de 80 % : la couverture des instructions** (*Instructions* dans JaCoCo, *Statements* dans Istanbul). Les branches et les lignes sont données à titre d'information.

Le code généré par Lombok (`@Data`, `@Builder`…) est exclu de la mesure par `backend/lombok.config` (`lombok.addLombokGeneratedAnnotation = true`) : JaCoCo ignore le code annoté `@Generated`. Ce fichier est versionné pour que la mesure soit identique sur toutes les machines.

Les tests d'intégration du back démarrent un MySQL 8.4 jetable avec Testcontainers : **Docker Desktop doit être démarré**. Le back de développement n'a pas besoin de tourner.

### Lancer les tests E2E
Les appels à l'API sont simulés avec `cy.intercept` : **le back n'a pas besoin de tourner**.
```powershell
# Terminal 1 : application instrumentée pour la couverture (port 4200)
cd frontend
npm run e2e:serve

# Terminal 2 : exécution des tests et génération du rapport
cd frontend
npm run cypress:run
```
`npm run cypress:open` ouvre l'interface graphique de Cypress pour suivre les tests pas à pas.

La couverture E2E nécessite un code instrumenté. Le build esbuild d'Angular 19 ne le permet pas : un build webpack dédié (`build-e2e` / `serve-e2e` dans `angular.json`) instrumente le code avec Istanbul. Le build de production n'est pas modifié.

Le détail des cas testés et les choix de couverture sont dans **[docs/test-plan.md](docs/test-plan.md)**.

### Captures des rapports

| Back – JaCoCo (93 %) | Front – Jest (95 %) | E2E – Cypress (99 %) |
|---|---|---|
| ![Couverture back](docs/coverage/CaptureCoverageBackend.png) | ![Couverture front](docs/coverage/CaptureCoverageFrontend.png) | ![Couverture E2E](docs/coverage/CaptureCoverageCypress.png) |

## Troubleshooting

### Exercice 1 – Développement

| Symptôme | Cause | Solution |
|---|---|---|
| Angular 19 refuse de démarrer | Node 16 installé | `nvm install 22` puis `nvm use` (Node 26 n'est pas supporté non plus) |
| `/api/login` : 400 « Login must not be null » | `@RequestBody` absent : le JSON n'était pas lu | ajout de `@Valid @RequestBody` dans `UserController` |
| `415 Unsupported Media Type` après la correction | Postman envoyait `Content-Type: text/html` | body en `raw` → `JSON` |
| `/api/login` : « Invalid credentials » avec de bons identifiants | `matches(password, password)` comparait le mot de passe à lui-même | `matches(password, user.get().getPassword())` |
| « Cannot pass null or empty values to constructor » | un `UserDetails` reconstruit sans mot de passe | passer directement l'entité `User`, qui implémente `UserDetails` |
| Le debug VS Code ne démarre pas | `.env` et `compose.yaml` introuvables depuis la racine | `"cwd": "${workspaceFolder}/backend"` dans `.vscode/launch.json` |
| La même erreur persiste après une correction | *Hot Code Replace* non appliqué | toujours arrêter puis relancer le debug après une modification Java |
| `NoClassDefFoundError: LoginRequestDTO` | fichier écrasé par erreur | `git status` → `deleted`, puis `git restore <fichier>` |
| `ClassNotFoundException` sur la classe principale | `target/` vidé par `mvnw clean` | `.\mvnw.cmd compile` |
| Erreurs rouges dans `target/generated-sources` | cache de l'extension Java désynchronisé | `Java: Clean Java Language Server Workspace` |
| « Erreur inconnue » quand le back est éteint | le proxy de dev Angular répond 504, pas un statut 0 | 502, 503 et 504 traités comme « Serveur injoignable » |
| Messages de validation invisibles | Bootstrap masque `.invalid-feedback` sans `.is-invalid` sur le champ | `[ngClass]="{ 'is-invalid': ... }"` sur chaque champ |
| `/students/new` ouvre le détail d'un étudiant « new » | le router prend la première route qui correspond | `students/new` déclarée avant `students/:id` |
| « Cannot find module » alors que l'application compile | cache de l'analyseur TypeScript | `TypeScript: Restart TS Server` |

### Exercice 2 – Tests

| Symptôme | Cause | Solution |
|---|---|---|
| `UserControllerTest` : « Could not find a valid Docker environment » (400) | Docker Engine 29 exige l'API 1.44, Testcontainers 1.20.0 utilise l'API 1.32 | Testcontainers passé en **1.21.4** |
| MySQL ne démarre pas : « unknown variable 'innodb_log_file_size=5M' » | `mysql:latest` pointe vers MySQL 26.10, incompatible avec la configuration injectée par Testcontainers | image épinglée en **`mysql:8.4`** (LTS) |
| Couverture Jest à 84 % dès le départ | Jest ne mesurait que les fichiers importés par les tests | `collectCoverageFrom` sur tout `src/app` (couverture réelle : 22 %) |
| Pas de couverture possible avec Cypress | le build esbuild d'Angular 19 ne permet pas l'instrumentation | build webpack dédié avec `@angular-builders/custom-webpack` et `coverage-istanbul-loader` |
| Couverture JaCoCo non reproductible d'une machine à l'autre | aucun `lombok.config` dans le dépôt : l'exclusion du code généré par Lombok dépendait de la configuration de la machine | `backend/lombok.config` versionné (`addLombokGeneratedAnnotation`, `stopBubbling`), puis `.\mvnw.cmd clean test` |
| `./mvnw: Permission denied` sous Linux / macOS | le Maven Wrapper n'avait pas le droit d'exécution dans Git | `git update-index --chmod=+x backend/mvnw` |

### Retours de la revue

| Constat | Correction |
|---|---|
| `backend/.env` versionné avec les identifiants et `JWT_SECRET` | fichier retiré du suivi Git, ajouté au `.gitignore`, modèle `backend/.env.example` fourni, secret JWT régénéré |
| tous les endpoints Actuator exposés sans authentification | seul `/actuator/health` est exposé et public, les autres répondent 401 |
| `mysql:latest` dans `compose.yaml` | image épinglée en `mysql:8.4`, comme dans les tests |
| `/api/login` répondait 400 pour des identifiants faux | `BadCredentialsException` → **401**, même réponse pour un login inconnu et un mauvais mot de passe |
| mot de passe affiché en clair et erreurs du back invisibles à l'inscription | champ en `type="password"`, message du back affiché (ex. login déjà utilisé) |

**Leçon principale :** deux mises à jour externes (Docker 29, puis la nouvelle version de MySQL derrière `latest`) ont cassé les tests sans aucune modification du code. Les versions des images et des outils sont donc épinglées, pour des builds reproductibles.

## Raccourcis de projet

Ces choix sont acceptables pour un projet de formation, mais ne le seraient pas en production :

| Dans ce projet | En production |
|---|---|
| secrets dans un fichier `backend/.env` local (non versionné) | secrets injectés par la CI, un gestionnaire de secrets (Vault, AWS Secrets Manager) ou des Secrets Kubernetes, une clé par environnement |
| token JWT stocké dans le `localStorage` | cookie `HttpOnly` posé par le back, illisible par le JavaScript (protection contre le vol de token par XSS) |
| `/actuator/health` public, sur le même port que l'API | `health` (et `prometheus`) sur un port de management séparé, derrière une protection réseau |
| MySQL démarré par l'application via `compose.yaml` | base de données gérée séparément (RDS, StatefulSet Kubernetes) |