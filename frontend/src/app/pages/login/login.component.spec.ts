import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { UserService } from '../../core/service/user.service';
import { AuthService } from '../../core/service/auth.service';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let router: Router;
  const userServiceMock = { login: jest.fn() };
  const authServiceMock = { saveToken: jest.fn() };

  beforeEach(async () => {
    userServiceMock.login.mockReset();
    authServiceMock.saveToken.mockReset();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: userServiceMock },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call the back-end and show required errors when the form is empty', () => {
    // Formulaire vide : aucun appel au back, les messages "required" s'affichent
    component.onSubmit();
    fixture.detectChanges();

    expect(userServiceMock.login).not.toHaveBeenCalled();
    const loginInput = fixture.nativeElement.querySelector('[data-cy="login-input"]');
    expect(loginInput.classList).toContain('is-invalid');
    const required = fixture.nativeElement.querySelector('[data-cy="login-required"]');
    expect(required.textContent).toContain('Login is required');
  });

  it('should save the token and go to the students list on success', () => {
    // Login réussi : le token est enregistré et l'utilisateur arrive sur /students
    userServiceMock.login.mockReturnValue(of({ token: 'jwt-token' }));
    component.loginForm.setValue({ login: 'mohamed', password: 'password123' });

    component.onSubmit();

    expect(userServiceMock.login).toHaveBeenCalledWith({ login: 'mohamed', password: 'password123' });
    expect(authServiceMock.saveToken).toHaveBeenCalledWith('jwt-token');
    expect(router.navigate).toHaveBeenCalledWith(['/students']);
    expect(component.loading).toBe(false);
  });

  it('should display the error message when the credentials are wrong', () => {
    // Login refusé : le message du back s'affiche et aucun token n'est enregistré
    userServiceMock.login.mockReturnValue(throwError(() =>
      new HttpErrorResponse({ status: 400, error: { message: 'Invalid credentials' } })));
    component.loginForm.setValue({ login: 'mohamed', password: 'faux' });

    component.onSubmit();
    fixture.detectChanges();

    expect(component.loading).toBe(false);
    expect(authServiceMock.saveToken).not.toHaveBeenCalled();
    const error = fixture.nativeElement.querySelector('[data-cy="login-error"]');
    expect(error.textContent).toContain('Invalid credentials');
  });
});