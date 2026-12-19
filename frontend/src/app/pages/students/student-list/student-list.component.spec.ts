import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StudentListComponent } from './student-list.component';
import { StudentService } from '../../../core/service/student.service';
import { AuthService } from '../../../core/service/auth.service';
import { Student } from '../../../core/models/Student';

describe('StudentListComponent', () => {
  let fixture: ComponentFixture<StudentListComponent>;
  let component: StudentListComponent;
  let router: Router;
  const studentServiceMock = { findAll: jest.fn(), delete: jest.fn() };
  const authServiceMock = { logout: jest.fn() };
  const students: Student[] = [
    { id: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' },
    { id: 2, firstName: 'Bob', lastName: 'Durand', email: 'bob@mail.com' }
  ];

  beforeEach(async () => {
    studentServiceMock.findAll.mockReset();
    studentServiceMock.delete.mockReset();
    authServiceMock.logout.mockReset();
    await TestBed.configureTestingModule({
      imports: [StudentListComponent],
      providers: [
        provideRouter([]),
        { provide: StudentService, useValue: studentServiceMock },
        { provide: AuthService, useValue: authServiceMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StudentListComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    jest.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should create and display one row per student', () => {
    // Au chargement, la liste reçue du back est affichée : une ligne par étudiant
    studentServiceMock.findAll.mockReturnValue(of(students));

    fixture.detectChanges();

    expect(component).toBeTruthy();
    const rows = fixture.nativeElement.querySelectorAll('[data-cy="student-row"]');
    expect(rows.length).toBe(2);
  });

  it('should display "Aucun étudiant" when the list is empty', () => {
    // Liste vide : un message remplace le tableau vide
    studentServiceMock.findAll.mockReturnValue(of([]));

    fixture.detectChanges();

    const empty = fixture.nativeElement.querySelector('[data-cy="students-empty"]');
    expect(empty.textContent).toContain('Aucun étudiant');
  });

  it('should display the error message when loading fails', () => {
    // Erreur au chargement : le message est affiché
    studentServiceMock.findAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 504 })));

    fixture.detectChanges();

    expect(component.loading).toBe(false);
    const error = fixture.nativeElement.querySelector('[data-cy="students-error"]');
    expect(error.textContent).toContain('Serveur injoignable');
  });

  it('should delete the student after confirmation and remove it from the list', () => {
    // OK dans la popup : l'étudiant est supprimé côté back puis retiré de l'écran
    studentServiceMock.findAll.mockReturnValue(of(students));
    studentServiceMock.delete.mockReturnValue(of(undefined));
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.detectChanges();

    component.onDelete(students[0]);

    expect(studentServiceMock.delete).toHaveBeenCalledWith(1);
    expect(component.students.length).toBe(1);
    expect(component.students[0].id).toBe(2);
  });

  it('should not delete the student when the confirmation is cancelled', () => {
    // Annuler dans la popup : rien n'est supprimé
    studentServiceMock.findAll.mockReturnValue(of(students));
    jest.spyOn(window, 'confirm').mockReturnValue(false);
    fixture.detectChanges();

    component.onDelete(students[0]);

    expect(studentServiceMock.delete).not.toHaveBeenCalled();
    expect(component.students.length).toBe(2);
  });

  it('should display the error message when the deletion fails', () => {
    // Erreur à la suppression : le message est affiché et l'étudiant reste dans la liste
    studentServiceMock.findAll.mockReturnValue(of(students));
    studentServiceMock.delete.mockReturnValue(throwError(() =>
      new HttpErrorResponse({ status: 404, error: { message: 'Student with id 1 not found' } })));
    jest.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.detectChanges();

    component.onDelete(students[0]);

    expect(component.errorMessage).toBe('Student with id 1 not found');
    expect(component.students.length).toBe(2);
  });

  it('should log out and go to the login page', () => {
    // Déconnexion : le token est supprimé et l'utilisateur revient sur /login
    studentServiceMock.findAll.mockReturnValue(of(students));
    fixture.detectChanges();

    component.onLogout();

    expect(authServiceMock.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});