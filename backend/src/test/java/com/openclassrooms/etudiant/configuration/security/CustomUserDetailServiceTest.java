package com.openclassrooms.etudiant.configuration.security;

import com.openclassrooms.etudiant.entities.User;
import com.openclassrooms.etudiant.repository.UserRepository;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class CustomUserDetailServiceTest {
    private static final String LOGIN = "mohamed";

    @Mock
    private UserRepository userRepository;
    @InjectMocks
    private CustomUserDetailService customUserDetailService;

    @Test
    public void test_loadUserByUsername_returns_existing_user() {
        // D1 - Un login existant renvoie l'utilisateur correspondant
        // GIVEN
        User user = new User();
        user.setLogin(LOGIN);
        user.setPassword("password");
        when(userRepository.findByLogin(LOGIN)).thenReturn(Optional.of(user));

        // WHEN
        UserDetails result = customUserDetailService.loadUserByUsername(LOGIN);

        // THEN
        assertThat(result.getUsername()).isEqualTo(LOGIN);
    }

    @Test
    public void test_loadUserByUsername_unknown_throws_UsernameNotFoundException() {
        // D2 - Un login inconnu lève une UsernameNotFoundException
        // GIVEN
        when(userRepository.findByLogin("inconnu")).thenReturn(Optional.empty());

        // THEN
        Assertions.assertThrows(UsernameNotFoundException.class,
                () -> customUserDetailService.loadUserByUsername("inconnu"));
    }
}