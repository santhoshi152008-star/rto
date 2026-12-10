package com.smartrto.service;

import com.smartrto.dao.AdminDAO;
import com.smartrto.dao.AuditLogDAO;
import com.smartrto.model.Admin;
import com.smartrto.util.PasswordUtil;
import com.smartrto.util.SessionManager;

import java.sql.SQLException;
import java.util.Optional;

public class AuthService {

    private final AdminDAO adminDAO = new AdminDAO();
    private final AuditLogDAO auditLogDAO = new AuditLogDAO();

    public Admin login(String username, String plainPassword) throws SQLException {
        if (username == null || username.isBlank() || plainPassword == null || plainPassword.isBlank()) {
            throw new IllegalArgumentException("Username and password are required.");
        }
        Optional<Admin> found = adminDAO.findByUsername(username);
        if (found.isEmpty() || !found.get().isActive()) {
            auditLogDAO.log(null, "LOGIN_FAILED", "ADMIN", username, "Unknown or inactive user login attempt");
            throw new SecurityException("Invalid credentials or inactive account.");
        }
        Admin admin = found.get();
        if (!PasswordUtil.verifyPassword(plainPassword, admin.getPasswordHash())) {
            auditLogDAO.log(admin.getAdminId(), "LOGIN_FAILED", "ADMIN", username, "Invalid password attempt");
            throw new SecurityException("Invalid credentials or inactive account.");
        }
        adminDAO.updateLastLogin(admin.getAdminId());
        SessionManager.login(admin);
        auditLogDAO.log(admin.getAdminId(), "LOGIN_SUCCESS", "ADMIN", admin.getUsername(), "Logged in as " + admin.getRole());
        return admin;
    }

    public void logout() {
        Admin current = SessionManager.getCurrentAdmin();
        if (current != null) {
            auditLogDAO.log(current.getAdminId(), "LOGOUT", "ADMIN", current.getUsername(), "Admin session closed");
        }
        SessionManager.logout();
    }
}
