import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user.service';
import { Register } from '../models/Register';
import { LoginRequest } from '../models/LoginRequest';

describe('UserService', () => {
  let service: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Aucune requête inattendue ne doit rester en attente
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should send a POST to /api/register with the new agent', () => {
    // L'inscription envoie les données du formulaire au back
    const user: Register = { firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret' };

    service.register(user).subscribe();

    const req = httpMock.expectOne('/api/register');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(user);
    req.flush(null);
  });

  it('should send a POST to /api/login and return the token', () => {
    // La connexion envoie les identifiants et renvoie le token reçu du back
    const credentials: LoginRequest = { login: 'john', password: 'secret' };
    let token: string | undefined;

    service.login(credentials).subscribe(response => token = response.token);

    const req = httpMock.expectOne('/api/login');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(credentials);
    req.flush({ token: 'jwt-token' });
    expect(token).toBe('jwt-token');
  });
});