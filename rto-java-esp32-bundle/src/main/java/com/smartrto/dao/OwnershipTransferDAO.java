package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.OwnershipTransfer;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

public class OwnershipTransferDAO {

    private static final String BASE_SELECT =
            "SELECT t.transfer_id, t.vehicle_id, v.registration_number, t.previous_owner_id, po.full_name AS prev_name, " +
            "t.new_owner_id, no.full_name AS new_name, t.requested_by_admin_id, ra.full_name AS req_admin_name, " +
            "t.approved_by_admin_id, aa.full_name AS app_admin_name, t.transfer_reason, t.status, t.requested_at, " +
            "t.reviewed_at, t.remarks " +
            "FROM ownership_transfer t " +
            "INNER JOIN vehicles v ON t.vehicle_id = v.vehicle_id " +
            "INNER JOIN owners po ON t.previous_owner_id = po.owner_id " +
            "INNER JOIN owners no ON t.new_owner_id = no.owner_id " +
            "INNER JOIN admins ra ON t.requested_by_admin_id = ra.admin_id " +
            "LEFT JOIN admins aa ON t.approved_by_admin_id = aa.admin_id ";

    public OwnershipTransfer createPendingRequest(OwnershipTransfer transfer) throws SQLException {
        String sql = "INSERT INTO ownership_transfer (vehicle_id, previous_owner_id, new_owner_id, " +
                     "requested_by_admin_id, transfer_reason, status, remarks) VALUES (?, ?, ?, ?, ?, 'PENDING', ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, transfer.getVehicleId());
            ps.setString(2, transfer.getPreviousOwnerId());
            ps.setString(3, transfer.getNewOwnerId());
            ps.setInt(4, transfer.getRequestedByAdminId());
            ps.setString(5, transfer.getTransferReason().trim());
            ps.setString(6, transfer.getRemarks() == null ? "Pending Super Admin review" : transfer.getRemarks().trim());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    transfer.setTransferId(keys.getInt(1));
                }
            }
            return transfer;
        }
    }

    public boolean hasPendingTransferForVehicle(int vehicleId) throws SQLException {
        String sql = "SELECT COUNT(*) FROM ownership_transfer WHERE vehicle_id = ? AND status = 'PENDING'";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, vehicleId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    /**
     * Executes ownership transfer approval inside an ACID database transaction:
     * 1) Locks and validates the PENDING transfer record.
     * 2) Updates vehicles.current_owner_id to the new owner.
     * 3) Marks ownership_transfer as APPROVED (historical record is never deleted or overwritten).
     * 4) Appends an immutable entry to audit_logs.
     */
    public void approveTransferTransaction(int transferId, int superAdminId, String remarks) throws SQLException {
        String lockSql = "SELECT vehicle_id, previous_owner_id, new_owner_id, status " +
                         "FROM ownership_transfer WHERE transfer_id = ? FOR UPDATE";
        String updateVehicleSql = "UPDATE vehicles SET current_owner_id = ? WHERE vehicle_id = ? AND current_owner_id = ?";
        String updateTransferSql = "UPDATE ownership_transfer SET status = 'APPROVED', approved_by_admin_id = ?, " +
                                   "reviewed_at = CURRENT_TIMESTAMP, remarks = ? WHERE transfer_id = ?";
        String auditSql = "INSERT INTO audit_logs (admin_id, action_type, entity_type, entity_id, details, ip_or_terminal) " +
                          "VALUES (?, 'TRANSFER_APPROVED', 'OWNERSHIP_TRANSFER', ?, ?, 'SWING-DESKTOP')";

        Connection conn = DatabaseConnection.getConnection();
        try {
            conn.setAutoCommit(false);

            int vehicleId;
            String previousOwnerId;
            String newOwnerId;
            String status;

            try (PreparedStatement ps = conn.prepareStatement(lockSql)) {
                ps.setInt(1, transferId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new SQLException("Transfer request not found.");
                    }
                    vehicleId = rs.getInt("vehicle_id");
                    previousOwnerId = rs.getString("previous_owner_id");
                    newOwnerId = rs.getString("new_owner_id");
                    status = rs.getString("status");
                }
            }

            if (!"PENDING".equals(status)) {
                throw new SQLException("Transfer request is already " + status);
            }
            if (previousOwnerId.equals(newOwnerId)) {
                throw new SQLException("Cannot transfer vehicle to the same owner.");
            }

            try (PreparedStatement ps = conn.prepareStatement(updateVehicleSql)) {
                ps.setString(1, newOwnerId);
                ps.setInt(2, vehicleId);
                ps.setString(3, previousOwnerId);
                int updated = ps.executeUpdate();
                if (updated != 1) {
                    throw new SQLException("Vehicle owner mismatch during transaction; rolled back.");
                }
            }

            try (PreparedStatement ps = conn.prepareStatement(updateTransferSql)) {
                ps.setInt(1, superAdminId);
                ps.setString(2, remarks == null ? "Approved by Super Admin" : remarks.trim());
                ps.setInt(3, transferId);
                ps.executeUpdate();
            }

            try (PreparedStatement ps = conn.prepareStatement(auditSql)) {
                ps.setInt(1, superAdminId);
                ps.setString(2, "TRF-" + transferId);
                ps.setString(3, "Atomic transfer committed for vehicle #" + vehicleId + ": " + previousOwnerId + " -> " + newOwnerId);
                ps.executeUpdate();
            }

            conn.commit();
        } catch (SQLException ex) {
            try {
                conn.rollback();
            } catch (SQLException rollbackEx) {
                ex.addSuppressed(rollbackEx);
            }
            throw ex;
        } finally {
            try {
                conn.setAutoCommit(true);
                conn.close();
            } catch (SQLException ignored) {}
        }
    }

    public void rejectTransfer(int transferId, int superAdminId, String remarks) throws SQLException {
        String sql = "UPDATE ownership_transfer SET status = 'REJECTED', approved_by_admin_id = ?, " +
                     "reviewed_at = CURRENT_TIMESTAMP, remarks = ? WHERE transfer_id = ? AND status = 'PENDING'";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, superAdminId);
            ps.setString(2, remarks.trim());
            ps.setInt(3, transferId);
            if (ps.executeUpdate() != 1) {
                throw new SQLException("Transfer is not pending or does not exist.");
            }
        }
    }

    public List<OwnershipTransfer> findAll(String statusFilter) throws SQLException {
        boolean hasFilter = statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter);
        String sql = BASE_SELECT + (hasFilter ? "WHERE t.status = ? " : "") + "ORDER BY t.requested_at DESC";
        List<OwnershipTransfer> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            if (hasFilter) {
                ps.setString(1, statusFilter.toUpperCase());
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public List<OwnershipTransfer> findHistoryByVehicleId(int vehicleId) throws SQLException {
        String sql = BASE_SELECT + "WHERE t.vehicle_id = ? ORDER BY t.requested_at DESC";
        List<OwnershipTransfer> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, vehicleId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public int countByStatus(OwnershipTransfer.Status status) throws SQLException {
        String sql = "SELECT COUNT(*) FROM ownership_transfer WHERE status = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, status.name());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt(1) : 0;
            }
        }
    }

    private OwnershipTransfer mapRow(ResultSet rs) throws SQLException {
        OwnershipTransfer t = new OwnershipTransfer();
        t.setTransferId(rs.getInt("transfer_id"));
        t.setVehicleId(rs.getInt("vehicle_id"));
        t.setRegistrationNumber(rs.getString("registration_number"));
        t.setPreviousOwnerId(rs.getString("previous_owner_id"));
        t.setPreviousOwnerName(rs.getString("prev_name"));
        t.setNewOwnerId(rs.getString("new_owner_id"));
        t.setNewOwnerName(rs.getString("new_name"));
        t.setRequestedByAdminId(rs.getInt("requested_by_admin_id"));
        t.setRequestedByName(rs.getString("req_admin_name"));
        int appId = rs.getInt("approved_by_admin_id");
        t.setApprovedByAdminId(rs.wasNull() ? null : appId);
        t.setApprovedByName(rs.getString("app_admin_name"));
        t.setTransferReason(rs.getString("transfer_reason"));
        t.setStatus(OwnershipTransfer.Status.valueOf(rs.getString("status")));
        t.setRequestedAt(rs.getTimestamp("requested_at"));
        t.setReviewedAt(rs.getTimestamp("reviewed_at"));
        t.setRemarks(rs.getString("remarks"));
        return t;
    }
}
