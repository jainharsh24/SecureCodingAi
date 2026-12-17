package com.securecode.ai.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false, length = 60)
    private String username;

    @Column(nullable = false)
    private String name;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected User() {
    }

    public User(String name, String username, String email, String passwordHash, Role role) {
        this.name = name;
        this.username = (username == null || username.isBlank()) ? defaultUsername(email) : username.trim();
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
    }

    public User(String name, String email, String passwordHash, Role role) {
        this(name, defaultUsername(email), email, passwordHash, role);
    }

    /** Kept for callers created before display names were introduced. */
    public User(String email, String passwordHash, Role role) { this(email.substring(0, email.indexOf('@')), email, passwordHash, role); }

    private static String defaultUsername(String email) {
        int at = email == null ? -1 : email.indexOf('@');
        String prefix = at > 0 ? email.substring(0, at) : (email == null ? "user" : email);
        String clean = prefix.replaceAll("[^A-Za-z0-9_.-]", "_");
        if (clean.length() < 3) clean = clean + "_user";
        return clean.length() > 60 ? clean.substring(0, 60) : clean;
    }

    @PrePersist
    void setCreatedAt() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }
    public String getUsername() { return username; }
    public String getName() { return name; }
    public void changeUsername(String username) { this.username = username; }
    public void changeName(String name) { this.name = name; }
    public void changePasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public void changeRole(Role role) { this.role = role; }
    public Instant getCreatedAt() { return createdAt; }

    public String getPasswordHash() {
        return passwordHash;
    }

    public Role getRole() {
        return role;
    }
}
