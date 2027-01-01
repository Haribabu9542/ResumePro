package com.resumepro.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.Optional;
import java.util.UUID;

/**
 * Lightweight sync of Keycloak identities into the local `users` table so that
 * usage records and future persistence can reference a real user id.
 * No-op when the user is not authenticated (public endpoints).
 */
@Service
public class UserSyncService {

    private static final Logger log = LoggerFactory.getLogger(UserSyncService.class);

    private final JdbcTemplate jdbc;

    public UserSyncService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Ensures a row exists in `users` for the given keycloak id and returns its local id.
     * Uses idempotent upsert semantics; never throws for callers (best-effort).
     */
    public Optional<UUID> ensureUser(CurrentUser.Info info) {
        if (info == null || !info.authenticated()) return Optional.empty();
        try {
            jdbc.update(
                    "INSERT INTO users (keycloak_id, email, role) VALUES (?, ?, 'ROLE_USER') " +
                    "ON CONFLICT (keycloak_id) DO NOTHING",
                    info.keycloakId(), info.email());
            // keep email fresh (unique constraint guarded by the WHERE guard)
            jdbc.update(
                    "UPDATE users SET email = ? WHERE keycloak_id = ? AND email <> ?",
                    info.email(), info.keycloakId(), info.email());
            UUID id = jdbc.queryForObject(
                    "SELECT id FROM users WHERE keycloak_id = ?", UUID.class, info.keycloakId());
            return Optional.ofNullable(id);
        } catch (Exception e) {
            log.warn("Could not sync user {} into local database: {}", info.keycloakId(), e.getMessage());
            return Optional.empty();
        }
    }
}
