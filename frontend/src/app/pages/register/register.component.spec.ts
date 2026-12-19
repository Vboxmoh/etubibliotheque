import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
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

  it('should clear the form and hide errors on reset', () => {
    // Annuler vide le formulaire et masque les messages d'erreur
    component.registerForm.setValue({ firstName: 'John', lastName: 'Doe', login: 'john', password: 'secret' });
    component.submitted = true;

    component.onReset();

    expect(component.submitted).toBe(false);
    expect(component.registerForm.get('login')?.value).toBeNull();
  });
});