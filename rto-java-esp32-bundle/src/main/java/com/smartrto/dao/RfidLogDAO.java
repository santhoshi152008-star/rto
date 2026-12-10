package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.RfidLog;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.ArrayList;
import java.util.List;

public class RfidLogDAO {

    public void insert(RfidLog log) throws SQLException {
        String sql = "INSERT INTO rfid_logs (rfid_uid, vehicle_id, owner_id, verification_result, hardware_port, verified_by_admin_id) " +
                     "VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, log.getRfidUid().trim().toUpperCase());
            if (log.getVehicleId() != null) {
                ps.setInt(2, log.getVehicleId());
            } else {
                ps.setNull(2, Types.INTEGER);
            }
            if (log.getOwnerId() != null) {
                ps.setString(3, log.getOwnerId());
            } else {
                ps.setNull(3, Types.VARCHAR);
            }
            ps.setString(4, log.getVerificationResult().name());
            ps.setString(5, log.getHardwarePort());
            if (log.getVerifiedByAdminId() != null) {
                ps.setInt(6, log.getVerifiedByAdminId());
            } else {
                ps.setNull(6, Types.INTEGER);
            }
            ps.executeUpdate();
        }
    }

    public List<RfidLog> findRecent(int limit) throws SQLException {
        String sql = "SELECT r.log_id, r.rfid_uid, r.vehicle_id, v.registration_number, r.owner_id, " +
                     "o.full_name AS owner_name, r.verification_result, r.hardware_port, r.verified_by_admin_id, r.scanned_at " +
                     "FROM rfid_logs r " +
                     "LEFT JOIN vehicles v ON r.vehicle_id = v.vehicle_id " +
                     "LEFT JOIN owners o ON r.owner_id = o.owner_id " +
                     "ORDER BY r.scanned_at DESC LIMIT ?";
        List<RfidLog> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    RfidLog log = new RfidLog();
                    log.setLogId(rs.getInt("log_id"));
                    log.setRfidUid(rs.getString("rfid_uid"));
                    int vId = rs.getInt("vehicle_id");
                    log.setVehicleId(rs.wasNull() ? null : vId);
                    log.setRegistrationNumber(rs.getString("registration_number"));
                    log.setOwnerId(rs.getString("owner_id"));
                    log.setOwnerName(rs.getString("owner_name"));
                    log.setVerificationResult(RfidLog.VerificationResult.valueOf(rs.getString("verification_result")));
                    log.setHardwarePort(rs.getString("hardware_port"));
                    int admId = rs.getInt("verified_by_admin_id");
                    log.setVerifiedByAdminId(rs.wasNull() ? null : admId);
                    log.setScannedAt(rs.getTimestamp("scanned_at"));
                    list.add(log);
                }
            }
        }
        return list;
    }
}
