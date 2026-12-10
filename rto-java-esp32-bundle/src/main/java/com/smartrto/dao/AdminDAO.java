package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.Admin;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Optional;

public class AdminDAO {

    public Optional<Admin> findByUsername(String username) throws SQLException {
        String sql = "SELECT admin_id, username, password_hash, full_name, role, is_active, created_at, last_login_at " +
                     "FROM admins WHERE username = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Admin admin = new Admin();
                    admin.setAdminId(rs.getInt("admin_id"));
                    admin.setUsername(rs.getString("username"));
                    admin.setPasswordHash(rs.getString("password_hash"));
                    admin.setFullName(rs.getString("full_name"));
                    admin.setRole(Admin.Role.valueOf(rs.getString("role")));
                    admin.setActive(rs.getBoolean("is_active"));
                    admin.setCreatedAt(rs.getTimestamp("created_at"));
                    admin.setLastLoginAt(rs.getTimestamp("last_login_at"));
                    return Optional.of(admin);
                }
            }
        }
        return Optional.empty();
    }

    public void updateLastLogin(int adminId) throws SQLException {
        String sql = "UPDATE admins SET last_login_at = CURRENT_TIMESTAMP WHERE admin_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, adminId);
            ps.executeUpdate();
        }
    }
}
