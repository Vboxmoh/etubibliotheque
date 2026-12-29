describe('Inscription', () => {
  it('affiche les champs obligatoires quand le formulaire est vide', () => {
    // Un clic sur Register sans rien remplir n'envoie rien et signale les champs obligatoires
    cy.visit('/register');

    cy.contains('button', 'Register').click();

    cy.contains('First Name is required').should('be.visible');
    cy.contains('Login is required').should('be.visible');
  });

  it("inscrit l'agent puis redirige vers la connexion", () => {
    // Inscription réussie : les données partent vers le back et l'utilisateur arrive sur /login
    cy.intercept({ method: 'POST', pathname: '/api/register' }, { statusCode: 201 }).as('register');
    cy.visit('/register');

    cy.get('input[formControlName="firstName"]').type('John');
    cy.get('input[formControlName="lastName"]').type('Doe');
    cy.get('input[formControlName="login"]').type('john');
    cy.get('input[formControlName="password"]').type('secret');
    cy.contains('button', 'Register').click();

    cy.wait('@register').its('request.body').should('deep.equal', {
      firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret'
    });
    cy.url().should('include', '/login');
  });

  it("affiche l'erreur du back quand le login existe déjà", () => {
    // Le back refuse le doublon : son message est affiché et l'utilisateur reste sur l'inscription
    cy.intercept({ method: 'POST', pathname: '/api/register' },
      { statusCode: 400, body: { message: 'User with login john already exists' } });
    cy.visit('/register');

    cy.get('input[formControlName="firstName"]').type('John');
    cy.get('input[formControlName="lastName"]').type('Doe');
    cy.get('input[formControlName="login"]').type('john');
    cy.get('input[formControlName="password"]').type('secret');
    cy.contains('button', 'Register').click();

    cy.get('[data-cy="register-error"]').should('contain', 'User with login john already exists');
    cy.url().should('include', '/register');
  });

  it('masque le mot de passe à la saisie', () => {
    // Le champ mot de passe est de type password
    cy.visit('/register');

    cy.get('input[formControlName="password"]').should('have.attr', 'type', 'password');
  });
});