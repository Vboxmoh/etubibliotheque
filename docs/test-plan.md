# Plan de tests – EtuBibliothèque (back-end)

Couverture de départ (JaCoCo) : 34 % des instructions, 9 % des branches. Objectif : 80 % minimum.

Légende : **N** = cas nominal · **E** = cas d'erreur (complément couverture)

## 1. Tests unitaires – services (JUnit 5 + Mockito)

### UserService (`register` déjà testé par OpenClassrooms)
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| U1 | N | Login réussi | login + mot de passe corrects, `matches` = true | le token renvoyé par `JwtService` |
| U2 | E | Mauvais mot de passe | `matches` = false | `IllegalArgumentException` « Invalid credentials » |
| U3 | E | Login inconnu | `findByLogin` vide | `IllegalArgumentException` « Invalid credentials » |

### JwtService (objet réel, clé de test, sans mock)
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| J1 | N | Génération | un `User` « mohamed » | un token non vide en 3 parties |
| J2 | N | Lecture du login | token de « mohamed » | `extractUsername` = « mohamed » |
| J3 | N | Token valide | token + même utilisateur | `isTokenValid` = true |
| J4 | E | Autre utilisateur | token de « mohamed » + utilisateur « alice » | `isTokenValid` = false |
| J5 | E | Token expiré | service avec une durée négative | `ExpiredJwtException` |

### StudentService
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| S1 | N | Créer | DTO valide, email libre | DTO renvoyé, `save` appelé |
| S2 | N | Lister | 2 étudiants en base | liste de 2 DTO |
| S3 | N | Détail | id existant | le DTO de l'étudiant |
| S4 | N | Modifier (même email) | id existant + nouveau nom | DTO modifié, pas de vérification d'email |
| S5 | N | Modifier (nouvel email libre) | id existant + email libre | DTO modifié |
| S6 | N | Supprimer | id existant | `deleteById` appelé |
| S7 | E | Créer avec email pris | `existsByEmail` = true | `IllegalArgumentException` |
| S8 | E | Détail introuvable | id inconnu | `EntityNotFoundException` |
| S9 | E | Modifier avec email pris | nouvel email déjà utilisé | `IllegalArgumentException` |
| S10 | E | Supprimer introuvable | `existsById` = false | `EntityNotFoundException` |

### CustomUserDetailService
| # | Type | Cas | Entrée | Sortie attendue |
|---|---|---|---|---|
| D1 | N | Utilisateur trouvé | login existant | l'utilisateur |
| D2 | E | Utilisateur inconnu | login inconnu | `UsernameNotFoundException` |

## 2. Tests d'intégration – controllers (SpringBootTest + MockMvc + Testcontainers MySQL 8.4)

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
| C5 | N | Supprimer | `DELETE /api/students/{id}` | 204 |
| C6 | E | Sans token | `GET /api/students` sans en-tête | 401 |
| C7 | E | Token invalide | `Authorization: Bearer faux` | 401 |
| C8 | E | Introuvable | `GET /api/students/999` | 404 |
| C9 | E | Email invalide | `POST` avec `pas-un-email` | 400 |
| C10 | E | Email en doublon | 2 × `POST` même email | 400 au second |

## 3. Front-end (Jest) et E2E (Cypress)
À compléter dans un second temps.