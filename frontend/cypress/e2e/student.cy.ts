const alice = { id: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' };
const bob = { id: 2, firstName: 'Bob', lastName: 'Durand', email: 'bob@mail.com' };

function visitAsLoggedIn(path: string): void {
  // Simule un utilisateur déjà connecté en plaçant un token avant le chargement de la page
  cy.visit(path, {
    onBeforeLoad(win) {
      win.localStorage.setItem('auth_token', 'fake-jwt-token');
    }
  });
}

describe('Liste des étudiants', () => {
  it('affiche une ligne par étudiant avec le token dans la requête', () => {
    // La liste reçue du back est affichée, et l'intercepteur a ajouté le token
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [alice, bob] }).as('list');
    visitAsLoggedIn('/students');

    cy.wait('@list').its('request.headers.authorization').should('equal', 'Bearer fake-jwt-token');
    cy.get('[data-cy="student-row"]').should('have.length', 2);
  });

  it('affiche "Aucun étudiant" quand la liste est vide', () => {
    // Liste vide : un message remplace le tableau vide
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [] });
    visitAsLoggedIn('/students');

    cy.get('[data-cy="students-empty"]').should('contain', 'Aucun étudiant');
  });

  it('supprime un étudiant après confirmation', () => {
    // Cypress accepte la popup de confirmation : l'étudiant disparaît du tableau
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [alice, bob] });
    cy.intercept({ method: 'DELETE', pathname: '/api/students/1' }, { statusCode: 204 }).as('delete');
    visitAsLoggedIn('/students');

    cy.get('[data-cy="student-delete"]').first().click();

    cy.wait('@delete');
    cy.get('[data-cy="student-row"]').should('have.length', 1);
    cy.get('[data-cy="students-table"]').should('not.contain', 'Alice');
  });

  it('déconnecte et renvoie vers la connexion', () => {
    // Déconnexion : le token est supprimé et l'utilisateur revient sur /login
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [] });
    visitAsLoggedIn('/students');

    cy.get('[data-cy="logout"]').click();

    cy.url().should('include', '/login');
    cy.window().its('localStorage').invoke('getItem', 'auth_token').should('be.null');
  });

  it('renvoie vers la connexion quand le token est expiré', () => {
    // Le back répond 401 : l'intercepteur déconnecte l'utilisateur
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { statusCode: 401 });
    visitAsLoggedIn('/students');

    cy.url().should('include', '/login');
  });
});

describe("Détail d'un étudiant", () => {
  it("affiche les informations de l'étudiant", () => {
    // Le bouton Voir ouvre la fiche de l'étudiant
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [alice] });
    cy.intercept({ method: 'GET', pathname: '/api/students/1' }, { body: alice });
    visitAsLoggedIn('/students');

    cy.get('[data-cy="student-view"]').first().click();

    cy.url().should('include', '/students/1');
    cy.get('[data-cy="student-firstName"]').should('contain', 'Alice');
    cy.get('[data-cy="student-email"]').should('contain', 'alice@mail.com');
  });

  it("affiche l'erreur quand l'étudiant n'existe pas", () => {
    // Un 404 du back affiche son message
    cy.intercept({ method: 'GET', pathname: '/api/students/999' },
      { statusCode: 404, body: { message: 'Student with id 999 not found' } });
    visitAsLoggedIn('/students/999');

    cy.get('[data-cy="student-error"]').should('contain', 'Student with id 999 not found');
  });
});

describe('Formulaire étudiant', () => {
  it('signale les champs obligatoires et un email invalide', () => {
    // La validation front bloque un formulaire incomplet ou mal rempli
    visitAsLoggedIn('/students/new');

    cy.get('[data-cy="student-save"]').click();
    cy.contains('Le prénom est obligatoire').should('be.visible');

    cy.get('[data-cy="firstName-input"]').type('Bob');
    cy.get('[data-cy="lastName-input"]').type('Durand');
    cy.get('[data-cy="email-input"]').type('pas-un-email');
    cy.get('[data-cy="student-save"]').click();
    cy.contains("Le format de l'email est invalide").should('be.visible');
  });

  it("crée un étudiant puis ouvre sa fiche", () => {
    // Création réussie : l'étudiant est envoyé sans id puis sa fiche s'affiche
    cy.intercept({ method: 'POST', pathname: '/api/students' }, { statusCode: 201, body: bob }).as('create');
    cy.intercept({ method: 'GET', pathname: '/api/students/2' }, { body: bob });
    visitAsLoggedIn('/students/new');

    cy.get('[data-cy="firstName-input"]').type('Bob');
    cy.get('[data-cy="lastName-input"]').type('Durand');
    cy.get('[data-cy="email-input"]').type('bob@mail.com');
    cy.get('[data-cy="student-save"]').click();

    cy.wait('@create').its('request.body').should('deep.equal', {
      firstName: 'Bob', lastName: 'Durand', email: 'bob@mail.com'
    });
    cy.url().should('include', '/students/2');
    cy.get('[data-cy="student-firstName"]').should('contain', 'Bob');
  });

  it("affiche l'erreur du back quand l'email existe déjà", () => {
    // Le back refuse le doublon : son message est affiché
    cy.intercept({ method: 'POST', pathname: '/api/students' },
      { statusCode: 400, body: { message: 'Student with email bob@mail.com already exists' } });
    visitAsLoggedIn('/students/new');

    cy.get('[data-cy="firstName-input"]').type('Bob');
    cy.get('[data-cy="lastName-input"]').type('Durand');
    cy.get('[data-cy="email-input"]').type('bob@mail.com');
    cy.get('[data-cy="student-save"]').click();

    cy.get('[data-cy="student-form-error"]').should('contain', 'already exists');
  });

  it('modifie un étudiant à partir du formulaire pré-rempli', () => {
    // Mode modification : le formulaire est pré-rempli et c'est un PUT qui part
    cy.intercept({ method: 'GET', pathname: '/api/students/1' }, { body: alice });
    cy.intercept({ method: 'PUT', pathname: '/api/students/1' }, { body: { ...alice, lastName: 'Dupont' } }).as('update');
    visitAsLoggedIn('/students/1/edit');

    cy.get('[data-cy="lastName-input"]').should('have.value', 'Martin');
    cy.get('[data-cy="lastName-input"]').clear().type('Dupont');
    cy.get('[data-cy="student-save"]').click();

    cy.wait('@update').its('request.body.lastName').should('equal', 'Dupont');
    cy.url().should('match', /\/students\/1$/);
  });

  it("affiche l'erreur quand l'étudiant à modifier n'existe pas", () => {
    // Le chargement en mode modification échoue : le message est affiché
    cy.intercept({ method: 'GET', pathname: '/api/students/999' },
      { statusCode: 404, body: { message: 'Student with id 999 not found' } });
    visitAsLoggedIn('/students/999/edit');

    cy.get('[data-cy="student-form-error"]').should('contain', 'Student with id 999 not found');
  });
});