package com.securecode.ai.dto;

public record AuthenticationResponse(
        String message,
        String name,
        String username,
        String email,
        String role,
        String token
) {
    public AuthenticationResponse(String message, String name, String email, String role, String token) {
        this(message, name, null, email, role, token);
    }
}
