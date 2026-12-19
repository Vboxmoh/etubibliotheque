package com.openclassrooms.etudiant.service;

import com.openclassrooms.etudiant.entities.User;
import io.jsonwebtoken.ExpiredJwtException;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

public class JwtServiceTest {
    private static final String TEST_SECRET = "dGVzdC1zZWNyZXQta2V5LWZvci11bml0LXRlc3RzLW9ubHktMzJiIQ==";
    private static final long ONE_HOUR_MS = 3600000;

    private JwtService jwtService;

    @BeforeEach
    public void setUp() {
        // Un vrai JwtService avec une clé de test, recréé avant chaque test
        jwtService = new JwtService(TEST_SECRET, ONE_HOUR_MS);
    }

    private User buildUser(String login) {
        User user = new User();
        user.setLogin(login);
        user.setPassword("password");
        return user;
    }

    @Test
    public void test_generateToken_returns_jwt_with_three_parts() {
        // J1 - Le token généré est un JWT complet : en-tête, contenu et signature
        // GIVEN
        User user = buildUser("mohamed");

        // WHEN
        String token = jwtService.generateToken(user);

        // THEN
        assertThat(token).isNotBlank();
        assertThat(token.split("\\.")).hasSize(3);
    }

    @Test
    public void test_extractUsername_returns_login_of_token_owner() {
        // J2 - Le login stocké dans le token est celui de l'utilisateur qui s'est connecté
        // GIVEN
        String token = jwtService.generateToken(buildUser("mohamed"));

        // WHEN
        String username = jwtService.extractUsername(token);

        // THEN
        assertThat(username).isEqualTo("mohamed");
    }

    @Test
    public void test_isTokenValid_returns_true_for_same_user() {
        // J3 - Un token récent est valide pour l'utilisateur à qui il a été délivré
        // GIVEN
        User user = buildUser("mohamed");
        String token = jwtService.generateToken(user);

        // WHEN
        boolean valid = jwtService.isTokenValid(token, user);

        // THEN
        assertThat(valid).isTrue();
    }

    @Test
    public void test_isTokenValid_returns_false_for_other_user() {
        // J4 - Le token d'un utilisateur ne permet pas de se faire passer pour un autre
        // GIVEN
        String token = jwtService.generateToken(buildUser("mohamed"));

        // WHEN
        boolean valid = jwtService.isTokenValid(token, buildUser("alice"));

        // THEN
        assertThat(valid).isFalse();
    }

    @Test
    public void test_expired_token_is_rejected() {
        // J5 - Un token expiré est refusé à la lecture
        // GIVEN
        JwtService expiredJwtService = new JwtService(TEST_SECRET, -1000);
        String expiredToken = expiredJwtService.generateToken(buildUser("mohamed"));

        // THEN
        Assertions.assertThrows(ExpiredJwtException.class,
                () -> jwtService.extractUsername(expiredToken));
    }
}