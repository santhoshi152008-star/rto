package com.smartrto.controller;

import com.smartrto.model.Admin;
import com.smartrto.service.AuthService;

import java.sql.SQLException;

public class AuthController {
    private final AuthService authService = new AuthService();

    public Admin login(String username, String password) throws SQLException {
        return authService.login(username, password);
    }

    public void logout() {
        authService.logout();
    }
}
