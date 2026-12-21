describe('Connexion', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('redirige la racine du site vers la connexion', () => {
    // La route vide renvoie vers /login
    cy.visit('/');

    cy.url().should('include', '/login');
  });

  it('affiche les champs obligatoires quand le formulaire est vide', () => {
    // Formulaire vide : aucun appel au back, les messages s'affichent
    cy.visit('/login');

    cy.get('[data-cy="login-submit"]').click();

    cy.get('[data-cy="login-required"]').should('be.visible');
    cy.get('[data-cy="password-required"]').should('be.visible');
  });

  it("affiche l'erreur du back quand les identifiants sont faux", () => {
    // Le back refuse : son message est affiché
    cy.intercept({ method: 'POST', pathname: '/api/login' },
      { statusCode: 400, body: { message: 'Invalid credentials' } });
    cy.visit('/login');

    cy.get('[data-cy="login-input"]').type('mohamed');
    cy.get('[data-cy="password-input"]').type('faux');
    cy.get('[data-cy="login-submit"]').click();

    cy.get('[data-cy="login-error"]').should('contain', 'Invalid credentials');
  });

  it('affiche "Serveur injoignable" quand le back ne répond pas', () => {
    // Le proxy renvoie 504 : l'utilisateur est prévenu
    cy.intercept({ method: 'POST', pathname: '/api/login' }, { statusCode: 504 });
    cy.visit('/login');

    cy.get('[data-cy="login-input"]').type('mohamed');
    cy.get('[data-cy="password-input"]').type('password123');
    cy.get('[data-cy="login-submit"]').click();

    cy.get('[data-cy="login-error"]').should('contain', 'Serveur injoignable');
  });

  it('enregistre le token et ouvre la liste des étudiants', () => {
    // Connexion réussie : le token est stocké et l'utilisateur arrive sur /students
    cy.intercept({ method: 'POST', pathname: '/api/login' }, { body: { token: 'fake-jwt-token' } });
    cy.intercept({ method: 'GET', pathname: '/api/students' }, { body: [] });
    cy.visit('/login');

    cy.get('[data-cy="login-input"]').type('mohamed');
    cy.get('[data-cy="password-input"]').type('password123');
    cy.get('[data-cy="login-submit"]').click();

    cy.url().should('include', '/students');
    cy.window().its('localStorage').invoke('getItem', 'auth_token').should('equal', 'fake-jwt-token');
  });

  it('bloque les écrans étudiants sans connexion', () => {
    // Le guard renvoie vers /login quand aucun token n'est présent
    cy.visit('/students');

    cy.url().should('include', '/login');
  });
});