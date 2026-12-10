package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.AuditLog;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class AuditLogDAO {

    public void log(Integer adminId, String actionType, String entityType, String entityId, String details) {
        String sql = "INSERT INTO audit_logs (admin_id, action_type, entity_type, entity_id, details, ip_or_terminal) " +
                     "VALUES (?, ?, ?, ?, ?, 'SWING-DESKTOP')";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (adminId != null) {
                ps.setInt(1, adminId);
            } else {
                ps.setNull(1, Types.INTEGER);
            }
            ps.setString(2, actionType);
            ps.setString(3, entityType);
            ps.setString(4, entityId);
            ps.setString(5, details);
            ps.executeUpdate();
        } catch (SQLException ex) {
            System.err.println("Audit log error: " + ex.getMessage());
        }
    }

    public List<AuditLog> findRecent(int limit) throws SQLException {
        String sql = "SELECT l.audit_id, l.admin_id, COALESCE(a.username, 'SYSTEM') AS username, " +
                     "l.action_type, l.entity_type, l.entity_id, l.details, l.ip_or_terminal, l.created_at " +
                     "FROM audit_logs l LEFT JOIN admins a ON l.admin_id = a.admin_id " +
                     "ORDER BY l.created_at DESC LIMIT ?";
        List<AuditLog> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    AuditLog item = new AuditLog();
                    item.setAuditId(rs.getInt("audit_id"));
                    int admId = rs.getInt("admin_id");
                    item.setAdminId(rs.wasNull() ? null : admId);
                    item.setAdminUsername(rs.getString("username"));
                    item.setActionType(rs.getString("action_type"));
                    item.setEntityType(rs.getString("entity_type"));
                    item.setEntityId(rs.getString("entity_id"));
                    item.setDetails(rs.getString("details"));
                    item.setIpOrTerminal(rs.getString("ip_or_terminal"));
                    item.setCreatedAt(rs.getTimestamp("created_at"));
                    list.add(item);
                }
            }
        }
        return list;
    }
}
