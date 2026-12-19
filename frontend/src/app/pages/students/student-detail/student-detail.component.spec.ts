import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { StudentDetailComponent } from './student-detail.component';
import { StudentService } from '../../../core/service/student.service';
import { Student } from '../../../core/models/Student';

describe('StudentDetailComponent', () => {
  let fixture: ComponentFixture<StudentDetailComponent>;
  let component: StudentDetailComponent;
  const studentServiceMock = { findById: jest.fn() };
  const student: Student = { id: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' };

  beforeEach(async () => {
    studentServiceMock.findById.mockReset();
    await TestBed.configureTestingModule({
      imports: [StudentDetailComponent],
      providers: [
        provideRouter([]),
        { provide: StudentService, useValue: studentServiceMock },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(StudentDetailComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    studentServiceMock.findById.mockReturnValue(of(student));
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should load and display the student of the URL', () => {
    // L'id de l'URL est lu, converti en nombre, et l'étudiant reçu est affiché
    studentServiceMock.findById.mockReturnValue(of(student));

    fixture.detectChanges();

    expect(studentServiceMock.findById).toHaveBeenCalledWith(1);
    expect(component.student).toEqual(student);
    const firstName = fixture.nativeElement.querySelector('[data-cy="student-firstName"]');
    expect(firstName.textContent).toContain('Alice');
  });

  it('should display the error message when the student does not exist', () => {
    // Un 404 du back affiche son message à l'écran
    studentServiceMock.findById.mockReturnValue(throwError(() =>
      new HttpErrorResponse({ status: 404, error: { message: 'Student with id 1 not found' } })));

    fixture.detectChanges();

    expect(component.loading).toBe(false);
    expect(component.errorMessage).toBe('Student with id 1 not found');
    const error = fixture.nativeElement.querySelector('[data-cy="student-error"]');
    expect(error.textContent).toContain('Student with id 1 not found');
  });
});