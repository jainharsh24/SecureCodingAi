package com.securecode.ai.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @Size(max = 120) String name,
        @Size(min = 3, max = 60)
        @Pattern(regexp = "^[A-Za-z0-9._-]+$", message = "Username may only use letters, digits, '.', '_' and '-'")
        String username) {
    public UpdateProfileRequest(String name) {
        this(name, null);
    }
}
