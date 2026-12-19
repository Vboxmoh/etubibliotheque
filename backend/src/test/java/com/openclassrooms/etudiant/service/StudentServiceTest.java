package com.openclassrooms.etudiant.service;

import com.openclassrooms.etudiant.dto.StudentRequestDTO;
import com.openclassrooms.etudiant.dto.StudentResponseDTO;
import com.openclassrooms.etudiant.entities.Student;
import com.openclassrooms.etudiant.mapper.StudentDtoMapper;
import com.openclassrooms.etudiant.repository.StudentRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class StudentServiceTest {
    private static final Long ID = 1L;
    private static final String FIRST_NAME = "Alice";
    private static final String LAST_NAME = "Martin";
    private static final String EMAIL = "alice@mail.com";
    private static final String OTHER_EMAIL = "alice.martin@mail.com";

    @Mock
    private StudentRepository studentRepository;
    @Spy
    private StudentDtoMapper studentDtoMapper = Mappers.getMapper(StudentDtoMapper.class);
    @InjectMocks
    private StudentService studentService;

    private Student buildStudent(Long id, String email) {
        return new Student(id, FIRST_NAME, LAST_NAME, email, null, null);
    }

    private StudentRequestDTO buildRequest(String lastName, String email) {
        StudentRequestDTO request = new StudentRequestDTO();
        request.setFirstName(FIRST_NAME);
        request.setLastName(lastName);
        request.setEmail(email);
        return request;
    }

    @Test
    public void test_create_student_saves_and_returns_dto() {
        // S1 - Un étudiant avec un email libre est enregistré, sans id imposé par le client
        // GIVEN
        when(studentRepository.existsByEmail(EMAIL)).thenReturn(false);
        when(studentRepository.save(any(Student.class))).thenReturn(buildStudent(ID, EMAIL));

        // WHEN
        StudentResponseDTO result = studentService.create(buildRequest(LAST_NAME, EMAIL));

        // THEN
        ArgumentCaptor<Student> studentCaptor = ArgumentCaptor.forClass(Student.class);
        verify(studentRepository).save(studentCaptor.capture());
        assertThat(studentCaptor.getValue().getId()).isNull();
        assertThat(result.getId()).isEqualTo(ID);
        assertThat(result.getEmail()).isEqualTo(EMAIL);
    }

    @Test
    public void test_findAll_returns_all_students() {
        // S2 - La liste contient tous les étudiants présents en base
        // GIVEN
        when(studentRepository.findAll()).thenReturn(List.of(buildStudent(1L, EMAIL), buildStudent(2L, OTHER_EMAIL)));

        // WHEN
        List<StudentResponseDTO> result = studentService.findAll();

        // THEN
        assertThat(result).hasSize(2);
        assertThat(result.get(1).getEmail()).isEqualTo(OTHER_EMAIL);
    }

    @Test
    public void test_findById_returns_student() {
        // S3 - Un id existant renvoie les informations de l'étudiant
        // GIVEN
        when(studentRepository.findById(ID)).thenReturn(Optional.of(buildStudent(ID, EMAIL)));

        // WHEN
        StudentResponseDTO result = studentService.findById(ID);

        // THEN
        assertThat(result.getId()).isEqualTo(ID);
        assertThat(result.getFirstName()).isEqualTo(FIRST_NAME);
    }

    @Test
    public void test_update_with_same_email_does_not_check_email() {
        // S4 - Modifier un étudiant sans changer son email ne vérifie pas l'unicité de l'email
        // GIVEN
        when(studentRepository.findById(ID)).thenReturn(Optional.of(buildStudent(ID, EMAIL)));
        when(studentRepository.save(any(Student.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        StudentResponseDTO result = studentService.update(ID, buildRequest("Dupont", EMAIL));

        // THEN
        assertThat(result.getLastName()).isEqualTo("Dupont");
        assertThat(result.getId()).isEqualTo(ID);
        verify(studentRepository, never()).existsByEmail(any());
    }

    @Test
    public void test_update_with_new_free_email_updates_student() {
        // S5 - Modifier l'email vers un email libre est accepté
        // GIVEN
        when(studentRepository.findById(ID)).thenReturn(Optional.of(buildStudent(ID, EMAIL)));
        when(studentRepository.existsByEmail(OTHER_EMAIL)).thenReturn(false);
        when(studentRepository.save(any(Student.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // WHEN
        StudentResponseDTO result = studentService.update(ID, buildRequest(LAST_NAME, OTHER_EMAIL));

        // THEN
        assertThat(result.getEmail()).isEqualTo(OTHER_EMAIL);
    }

    @Test
    public void test_delete_existing_student() {
        // S6 - Supprimer un étudiant existant appelle la suppression en base
        // GIVEN
        when(studentRepository.existsById(ID)).thenReturn(true);

        // WHEN
        studentService.delete(ID);

        // THEN
        verify(studentRepository).deleteById(ID);
    }

    @Test
    public void test_create_with_existing_email_throws_IllegalArgumentException() {
        // S7 - Créer un étudiant avec un email déjà utilisé est refusé, rien n'est enregistré
        // GIVEN
        when(studentRepository.existsByEmail(EMAIL)).thenReturn(true);

        // THEN
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> studentService.create(buildRequest(LAST_NAME, EMAIL)));
        verify(studentRepository, never()).save(any());
    }

    @Test
    public void test_findById_unknown_throws_EntityNotFoundException() {
        // S8 - Un id inconnu lève une EntityNotFoundException (traduite en 404)
        // GIVEN
        when(studentRepository.findById(99L)).thenReturn(Optional.empty());

        // THEN
        Assertions.assertThrows(EntityNotFoundException.class,
                () -> studentService.findById(99L));
    }

    @Test
    public void test_update_with_email_of_other_student_throws_IllegalArgumentException() {
        // S9 - Modifier l'email vers un email déjà pris par un autre étudiant est refusé
        // GIVEN
        when(studentRepository.findById(ID)).thenReturn(Optional.of(buildStudent(ID, EMAIL)));
        when(studentRepository.existsByEmail(OTHER_EMAIL)).thenReturn(true);

        // THEN
        Assertions.assertThrows(IllegalArgumentException.class,
                () -> studentService.update(ID, buildRequest(LAST_NAME, OTHER_EMAIL)));
        verify(studentRepository, never()).save(any());
    }

    @Test
    public void test_delete_unknown_throws_EntityNotFoundException() {
        // S10 - Supprimer un id inconnu lève une EntityNotFoundException, rien n'est supprimé
        // GIVEN
        when(studentRepository.existsById(99L)).thenReturn(false);

        // THEN
        Assertions.assertThrows(EntityNotFoundException.class,
                () -> studentService.delete(99L));
        verify(studentRepository, never()).deleteById(any());
    }
}