import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StudentService } from './student.service';
import { Student } from '../models/Student';
import { StudentRequest } from '../models/StudentRequest';

describe('StudentService', () => {
  let service: StudentService;
  let httpMock: HttpTestingController;
  const student: Student = { id: 1, firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' };
  const request: StudentRequest = { firstName: 'Alice', lastName: 'Martin', email: 'alice@mail.com' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(StudentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should get the list of students', () => {
    // GET /api/students renvoie la liste des étudiants
    let result: Student[] = [];

    service.findAll().subscribe(students => result = students);

    const req = httpMock.expectOne('/api/students');
    expect(req.request.method).toBe('GET');
    req.flush([student]);
    expect(result).toEqual([student]);
  });

  it('should get one student by id', () => {
    // GET /api/students/1 renvoie l'étudiant n°1
    let result: Student | undefined;

    service.findById(1).subscribe(s => result = s);

    const req = httpMock.expectOne('/api/students/1');
    expect(req.request.method).toBe('GET');
    req.flush(student);
    expect(result).toEqual(student);
  });

  it('should create a student', () => {
    // POST /api/students envoie l'étudiant sans id et renvoie l'étudiant créé
    let result: Student | undefined;

    service.create(request).subscribe(s => result = s);

    const req = httpMock.expectOne('/api/students');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(request);
    req.flush(student);
    expect(result).toEqual(student);
  });

  it('should update a student', () => {
    // PUT /api/students/1 envoie les nouvelles valeurs
    let result: Student | undefined;

    service.update(1, request).subscribe(s => result = s);

    const req = httpMock.expectOne('/api/students/1');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(student);
    expect(result).toEqual(student);
  });

  it('should delete a student', () => {
    // DELETE /api/students/1 supprime l'étudiant n°1
    service.delete(1).subscribe();

    const req = httpMock.expectOne('/api/students/1');
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });
});