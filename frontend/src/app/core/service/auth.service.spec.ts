import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    // Chaque test part d'un localStorage vide
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('should return null when no token is saved', () => {
    // Sans connexion, aucun token n'est disponible
    expect(service.getToken()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });

  it('should save and read the token', () => {
    // Le token enregistré après le login est relu tel quel
    service.saveToken('jwt-token');

    expect(service.getToken()).toBe('jwt-token');
    expect(service.isLoggedIn()).toBe(true);
  });

  it('should remove the token on logout', () => {
    // La déconnexion supprime le token, l'utilisateur n'est plus connecté
    service.saveToken('jwt-token');

    service.logout();

    expect(service.getToken()).toBeNull();
    expect(service.isLoggedIn()).toBe(false);
  });
});