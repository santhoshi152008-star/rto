package com.smartrto.util;

import com.smartrto.model.Admin;

/**
 * Holds the currently authenticated administrator session and enforces RBAC checks.
 */
public final class SessionManager {

    private static Admin currentAdmin;

    private SessionManager() {}

    public static synchronized void login(Admin admin) {
        currentAdmin = admin;
    }

    public static synchronized void logout() {
        currentAdmin = null;
    }

    public static synchronized Admin getCurrentAdmin() {
        return currentAdmin;
    }

    public static synchronized boolean isAuthenticated() {
        return currentAdmin != null && currentAdmin.isActive();
    }

    public static synchronized boolean isSuperAdmin() {
        return isAuthenticated() && currentAdmin.isSuperAdmin();
    }

    public static synchronized void requireAuthenticated() {
        if (!isAuthenticated()) {
            throw new SecurityException("Authentication required. Please log in.");
        }
    }

    public static synchronized void requireSuperAdmin() {
        requireAuthenticated();
        if (!isSuperAdmin()) {
            throw new SecurityException("Access denied: Super Admin authorization required.");
        }
    }
}
