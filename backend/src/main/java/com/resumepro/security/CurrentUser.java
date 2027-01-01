package com.resumepro.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Extraction helper for the authenticated user derived from the Keycloak JWT.
 */
public final class CurrentUser {

    public record Info(UUID userId, String keycloakId, String email, String name, boolean authenticated) {}

    private CurrentUser() {}

    public static Optional<Info> from(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()
                || !(authentication instanceof JwtAuthenticationToken token)) {
            return Optional.empty();
        }
        String sub = token.getToken().getClaimAsString("sub");
        if (sub == null || sub.isBlank()) return Optional.empty();
        String email = token.getToken().getClaimAsString("email");
        if (email == null) email = token.getToken().getClaimAsString("preferred_username");
        if (email == null || email.isBlank()) email = sub.toLowerCase() + "@keycloak.local";
        String name = token.getToken().getClaimAsString("name");
        if (name == null || name.isBlank()) {
            name = token.getToken().getClaimAsString("preferred_username");
        }
        return Optional.of(new Info(null, sub, email, name == null ? "" : name, true));
    }

    public static List<String> roles(Authentication authentication) {
        return authentication == null
                ? List.of()
                : authentication.getAuthorities().stream().map(GrantedAuthority::getAuthority).toList();
    }
}
