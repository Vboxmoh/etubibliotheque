import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StudentFormComponent } from './student-form.component';
import { StudentService } from '../../../core/service/student.service';
import { Student } from '../../../core/models/Student';

describe('StudentFormComponent', () => {
  let fixture: ComponentFixture<StudentFormComponent>;
  let component: StudentFormComponent;
  let router: Router;
  const studentServiceMock = { findById: jest.fn(), create: jest.fn(), update: jest.fn() };
  const routeMock = { snapshot: { paramMap: convertToParamMap({}) } };
  const student: Student = { id: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' };
  const formValue = { firstName: 'Bob', lastName: 'Durand', email: 'bob@mail.com' };

  beforeEach(async () => {
    studentServiceMock.findById.mockReset();
    studentServiceMock.create.mockReset();
    studentServiceMock.update.mockReset();
    await TestBed.configureTestingModule({
      imports: [StudentFormComponent],
      providers: [
        provideRouter([]),
        { provide: StudentService, useValue: studentServiceMock },
        { provide: ActivatedRoute, useValue: routeMock }
      ]
    }).compileComponents();
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  function createComponent(params: Record<string, string>): void {
    // Simule l'URL ouverte (/students/new ou /students/:id/edit) puis crée le composant
    routeMock.snapshot.paramMap = convertToParamMap(params);
    fixture = TestBed.createComponent(StudentFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should open in create mode without loading any student', () => {
    // /students/new : formulaire vide, aucun chargement
    createComponent({});

    expect(component.isEditMode).toBe(false);
    expect(studentServiceMock.findById).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h5').textContent).toContain('Ajouter un étudiant');
  });

  it('should not call the back-end when the form is empty', () => {
    // Formulaire vide : rien n'est envoyé, les champs sont marqués invalides
    createComponent({});

    component.onSubmit();
    fixture.detectChanges();

    expect(studentServiceMock.create).not.toHaveBeenCalled();
    const emailInput = fixture.nativeElement.querySelector('[data-cy="email-input"]');
    expect(emailInput.classList).toContain('is-invalid');
  });

  it('should not call the back-end when the email format is invalid', () => {
    // Email mal formé : la validation front bloque l'envoi
    createComponent({});
    component.studentForm.setValue({ ...formValue, email: 'pas-un-email' });

    component.onSubmit();

    expect(component.studentForm.get('email')?.errors?.['email']).toBeTruthy();
    expect(studentServiceMock.create).not.toHaveBeenCalled();
  });

  it('should create the student and open its detail page', () => {
    // Création réussie : l'étudiant est envoyé sans id puis sa fiche s'ouvre
    studentServiceMock.create.mockReturnValue(of({ id: 3, ...formValue }));
    createComponent({});
    component.studentForm.setValue(formValue);

    component.onSubmit();

    expect(studentServiceMock.create).toHaveBeenCalledWith(formValue);
    expect(router.navigate).toHaveBeenCalledWith(['/students', 3]);
  });

  it('should display the back-end error when the email already exists', () => {
    // Email en doublon refusé par le back : le message s'affiche et le bouton redevient actif
    studentServiceMock.create.mockReturnValue(throwError(() =>
      new HttpErrorResponse({ status: 400, error: { message: 'Student with email bob@mail.com already exists' } })));
    createComponent({});
    component.studentForm.setValue(formValue);

    component.onSubmit();
    fixture.detectChanges();

    expect(component.saving).toBe(false);
    const error = fixture.nativeElement.querySelector('[data-cy="student-form-error"]');
    expect(error.textContent).toContain('already exists');
  });

  it('should open in edit mode and fill the form with the student', () => {
    // /students/1/edit : l'étudiant est chargé et le formulaire pré-rempli
    studentServiceMock.findById.mockReturnValue(of(student));

    createComponent({ id: '1' });

    expect(component.isEditMode).toBe(true);
    expect(studentServiceMock.findById).toHaveBeenCalledWith(1);
    expect(component.studentForm.value).toEqual({ firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' });
  });

  it('should update the student instead of creating a new one in edit mode', () => {
    // Mode modification : c'est update qui est appelé, jamais create
    studentServiceMock.findById.mockReturnValue(of(student));
    studentServiceMock.update.mockReturnValue(of({ ...student, lastName: 'Dupont' }));
    createComponent({ id: '1' });
    component.studentForm.patchValue({ lastName: 'Dupont' });

    component.onSubmit();

    expect(studentServiceMock.update).toHaveBeenCalledWith(1, { firstName: 'Alice', lastName: 'Dupont', email: 'alice@mail.com' });
    expect(studentServiceMock.create).not.toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/students', 1]);
  });

  it('should display the error when the student to edit does not exist', () => {
    // Étudiant introuvable en mode modification : le message 404 s'affiche
    studentServiceMock.findById.mockReturnValue(throwError(() =>
      new HttpErrorResponse({ status: 404, error: { message: 'Student with id 1 not found' } })));

    createComponent({ id: '1' });

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('Student with id 1 not found');
  });
});