# Plan de tests – EtuBibliothèque

## Synthèse

| Niveau | Outils | Tests | Couverture de départ | Couverture finale | Objectif |
|---|---|---|---|---|---|
| Back – unitaires et intégration | JUnit 5, Mockito, SpringBootTest, MockMvc, Testcontainers (MySQL 8.4), JaCoCo | 39 | 34 % | **91 %** | 80 % ✅ |
| Front – unitaires | Jest, HttpTestingController | 49 | 22 % | **95 %** | 80 % ✅ |
| E2E | Cypress, `cy.intercept`, Istanbul | 20 | — | **98 %** | 80 % ✅ |

Légende : **N** = cas nominal · **E** = cas d'erreur (complément couverture)

## 1. Back – tests unitaires (JUnit 5 + Mockito)

### UserService (`register` déjà testé par OpenClassrooms)
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| U1 | N | Login réussi | login + mot de passe corrects, `matches` = true | le token renvoyé par `JwtService` |
| U2 | E | Mauvais mot de passe | `matches` = false | `IllegalArgumentException`, aucun token généré |
| U3 | E | Login inconnu | `findByLogin` vide | `IllegalArgumentException`, aucun token généré |

### JwtService (objet réel, clé de test, sans mock)
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| J1 | N | Génération | un `User` « mohamed » | un token non vide en 3 parties |
| J2 | N | Lecture du login | token de « mohamed » | `extractUsername` = « mohamed » |
| J3 | N | Token valide | token + même utilisateur | `isTokenValid` = true |
| J4 | E | Autre utilisateur | token de « mohamed » + utilisateur « alice » | `isTokenValid` = false |
| J5 | E | Token expiré | service avec une durée négative | `ExpiredJwtException` |

### StudentService (repository mocké, vrai mapper MapStruct)
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| S1 | N | Créer | DTO valide, email libre | DTO renvoyé, `save` appelé avec un `id` null |
| S2 | N | Lister | 2 étudiants en base | liste de 2 DTO |
| S3 | N | Détail | id existant | le DTO de l'étudiant |
| S4 | N | Modifier (même email) | id existant + nouveau nom | DTO modifié, pas de vérification d'email |
| S5 | N | Modifier (nouvel email libre) | id existant + email libre | DTO modifié |
| S6 | N | Supprimer | id existant | `deleteById` appelé |
| S7 | E | Créer avec email pris | `existsByEmail` = true | `IllegalArgumentException`, rien enregistré |
| S8 | E | Détail introuvable | id inconnu | `EntityNotFoundException` |
| S9 | E | Modifier avec email pris | nouvel email déjà utilisé | `IllegalArgumentException`, rien enregistré |
| S10 | E | Supprimer introuvable | `existsById` = false | `EntityNotFoundException`, rien supprimé |

### CustomUserDetailService
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| D1 | N | Utilisateur trouvé | login existant | l'utilisateur |
| D2 | E | Utilisateur inconnu | login inconnu | `UsernameNotFoundException` |

## 2. Back – tests d'intégration (SpringBootTest + MockMvc + Testcontainers MySQL 8.4)

### UserControllerTest (`/api/register` déjà testé par OpenClassrooms)
| # | Type | Cas | Requête | Réponse attendue |
|---|---|---|---|---|
| I1 | N | Login réussi | `POST /api/login` avec un agent enregistré | 200 + champ `token` |
| I2 | E | Mauvais mot de passe | `POST /api/login` | 400 |
| I3 | E | Champs vides | `POST /api/login` avec `""` | 400 |

### StudentControllerTest (token obtenu par un vrai login avant chaque test)
| # | Type | Cas | Requête | Réponse attendue |
|---|---|---|---|---|
| C1 | N | Créer | `POST /api/students` | 201 + étudiant avec `id` |
| C2 | N | Lister | `GET /api/students` | 200 + liste |
| C3 | N | Détail | `GET /api/students/{id}` | 200 + étudiant |
| C4 | N | Modifier | `PUT /api/students/{id}` | 200 + nom modifié |
| C5 | N | Supprimer | `DELETE /api/students/{id}` | 204, puis 404 sur le détail |
| C6 | E | Sans token | `GET /api/students` sans en-tête | 401 |
| C7 | E | Token invalide | `Authorization: Bearer faux` | 401 |
| C8 | E | Introuvable | `GET /api/students/999` | 404 + message |
| C9 | E | Email invalide | `POST` avec `pas-un-email` | 400 |
| C10 | E | Email en doublon | 2 × `POST` même email | 400 au second |

## 3. Front – tests unitaires (Jest)

### Services et utilitaires
| Fichier | Cas testés |
|---|---|
| `auth.service.spec.ts` | pas de token au départ ; enregistrement et lecture du token ; suppression à la déconnexion |
| `http-error.spec.ts` | statut 0 et 504 → « Serveur injoignable » ; `message` du back ; `detail` ProblemDetail de Spring ; erreur sans message → « Erreur inconnue » |
| `user.service.spec.ts` | `POST /api/register` avec l'agent ; `POST /api/login` et lecture du token (faux back `HttpTestingController`) |
| `student.service.spec.ts` | `GET` liste, `GET` détail, `POST`, `PUT`, `DELETE` : méthode, URL, corps et réponse |

### Sécurité front
| Fichier | Cas testés |
|---|---|
| `auth.guard.spec.ts` | connecté → accès autorisé ; non connecté → redirection vers `/login` |
| `auth.interceptor.spec.ts` | avec token → en-tête `Authorization: Bearer` ajouté ; sans token → aucun en-tête ; réponse 401 → déconnexion et redirection vers `/login` |

### Composants (services remplacés par des `jest.fn()`)
| Fichier | Cas testés |
|---|---|
| `login.component.spec.ts` | formulaire vide → aucun appel et champs invalides ; succès → token enregistré et navigation vers `/students` ; identifiants faux → message du back |
| `register.component.spec.ts` | formulaire vide → aucun appel ; succès → navigation vers `/login` ; annulation → formulaire vidé |
| `student-list.component.spec.ts` | une ligne par étudiant ; liste vide ; erreur de chargement ; suppression confirmée ; suppression annulée ; erreur de suppression ; déconnexion |
| `student-detail.component.spec.ts` | chargement de l'étudiant de l'URL ; erreur 404 affichée |
| `student-form.component.spec.ts` | mode création ; formulaire vide ; email invalide ; création → fiche ; doublon refusé par le back ; mode modification pré-rempli ; `update` et non `create` en modification ; 404 en modification |

## 4. Tests E2E (Cypress, API simulées avec `cy.intercept`)

| Fichier | Scénarios |
|---|---|
| `register.cy.ts` | formulaire vide → champs obligatoires ; inscription → données envoyées et redirection vers `/login` |
| `login.cy.ts` | racine → `/login` ; formulaire vide ; identifiants faux ; back injoignable (504) ; connexion → token stocké et arrivée sur `/students` ; guard sans token |
| `students.cy.ts` | liste avec vérification de l'en-tête `Authorization` ; liste vide ; suppression ; déconnexion ; token expiré (401) ; détail ; détail 404 ; validation du formulaire ; création ; email en doublon ; modification pré-remplie ; modification d'un étudiant inexistant |

## 5. Choix et limites

- **Cas d'erreur.** L'énoncé demande de ne pas tester les cas d'erreur. Une grande partie du code étant de la gestion d'erreur (404, doublons, mauvais mot de passe, token invalide), certains cas d'erreur ont été ajoutés pour atteindre le seuil de couverture et sécuriser les corrections de l'exercice 1. Ils sont marqués **E** dans ce plan.
- **Mesure honnête de la couverture front.** Par défaut, Jest ne mesure que les fichiers importés par les tests (84 % trompeurs au départ). `collectCoverageFrom` force la mesure sur tout `src/app`, testé ou non.
- **Couverture E2E.** Le build esbuild d'Angular 19 ne permet pas l'instrumentation. Un build webpack dédié (`build-e2e` / `serve-e2e`) instrumente le code avec Istanbul. Le build de production n'est pas modifié.
- **Pourquoi pas 100 %.** Le code non couvert est défensif ou généré : gestionnaires d'erreurs 401/403/500 jamais déclenchés, méthodes imposées par l'interface `UserDetails`, méthode `main()`, vérifications de `null` générées par MapStruct. Tout le code métier, les controllers et la sécurité sont couverts.