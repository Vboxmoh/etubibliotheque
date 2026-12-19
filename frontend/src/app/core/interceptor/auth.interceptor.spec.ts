import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../service/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should add the Bearer token when the user is logged in', () => {
    // Connecté : chaque requête part avec l'en-tête Authorization
    authService.saveToken('jwt-token');

    http.get('/api/students').subscribe();

    const req = httpMock.expectOne('/api/students');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    req.flush([]);
  });

  it('should not add any header when there is no token', () => {
    // Pas connecté : la requête part sans en-tête Authorization (cas du login)
    http.get('/api/login').subscribe();

    const req = httpMock.expectOne('/api/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should log out and redirect to /login on a 401 response', () => {
    // Token expiré ou invalide : déconnexion et retour au login, l'erreur reste transmise
    authService.saveToken('expired-token');
    const navigateSpy = jest.spyOn(router, 'navigate').mockResolvedValue(true);
    let status: number | undefined;

    http.get('/api/students').subscribe({ error: error => status = error.status });

    httpMock.expectOne('/api/students').flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(authService.getToken()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});