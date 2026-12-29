import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { RegisterComponent } from './register.component';
import { UserService } from '../../core/service/user.service';

describe('RegisterComponent', () => {
  let component: RegisterComponent;
  let fixture: ComponentFixture<RegisterComponent>;
  let router: Router;
  const userServiceMock = { register: jest.fn() };

  beforeEach(async () => {
    userServiceMock.register.mockReset();
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [
        provideRouter([]),
        { provide: UserService, useValue: userServiceMock },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegisterComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not call the back-end when the form is empty', () => {
    // Formulaire vide : l'inscription n'est pas envoyée
    component.onSubmit();

    expect(component.submitted).toBe(true);
    expect(userServiceMock.register).not.toHaveBeenCalled();
  });

  it('should register the agent and go to the login page on success', () => {
    // Inscription réussie : l'agent est envoyé au back puis redirigé vers /login
    userServiceMock.register.mockReturnValue(of({}));
    const agent = { firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret' };
    component.registerForm.setValue(agent);

    component.onSubmit();

    expect(userServiceMock.register).toHaveBeenCalledWith(agent);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should display the back-end error when the login already exists', () => {
    // Login déjà pris : le message renvoyé par l'API est affiché et l'utilisateur reste sur la page
    userServiceMock.register.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 400,
      error: { message: 'User with login john already exists' }
    })));
    component.registerForm.setValue({ firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret' });

    component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage).toBe('User with login john already exists');
    expect(fixture.nativeElement.querySelector('[data-cy="register-error"]').textContent)
      .toContain('User with login john already exists');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should hide the password while typing', () => {
    // Le mot de passe est masqué à la saisie
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[formControlName="password"]');

    expect(input.type).toBe('password');
  });

  it('should clear the form and hide errors on reset', () => {
    // Annuler vide le formulaire et masque les messages d'erreur
    component.registerForm.setValue({ firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret' });
    component.submitted = true;
    component.errorMessage = 'Une erreur';

    component.onReset();

    expect(component.submitted).toBe(false);
    expect(component.errorMessage).toBeNull();
    expect(component.registerForm.get('login')?.value).toBeNull();
  });
});