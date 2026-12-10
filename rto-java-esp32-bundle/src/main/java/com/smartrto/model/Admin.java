package com.smartrto.model;

import java.sql.Timestamp;

public class Admin {
    public enum Role {
        SUPER_ADMIN,
        RTO_OFFICER
    }

    private int adminId;
    private String username;
    private String passwordHash;
    private String fullName;
    private Role role;
    private boolean active;
    private Timestamp createdAt;
    private Timestamp lastLoginAt;

    public Admin() {}

    public Admin(int adminId, String username, String passwordHash, String fullName, Role role, boolean active) {
        this.adminId = adminId;
        this.username = username;
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.role = role;
        this.active = active;
    }

    public int getAdminId() { return adminId; }
    public void setAdminId(int adminId) { this.adminId = adminId; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Timestamp lastLoginAt) { this.lastLoginAt = lastLoginAt; }

    public boolean isSuperAdmin() {
        return role == Role.SUPER_ADMIN;
    }
}
