package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.Vehicle;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class VehicleDAO {

    private static final String BASE_SELECT =
            "SELECT v.vehicle_id, v.registration_number, v.rfid_uid, v.vehicle_type, v.manufacturer, v.model, " +
            "v.chassis_number, v.engine_number, v.registration_date, v.status, v.current_owner_id, " +
            "v.rto_office_code, v.created_by, v.created_at, o.full_name AS owner_name, o.phone AS owner_phone " +
            "FROM vehicles v INNER JOIN owners o ON v.current_owner_id = o.owner_id ";

    public Vehicle insert(Vehicle vehicle) throws SQLException {
        String sql = "INSERT INTO vehicles (registration_number, rfid_uid, vehicle_type, manufacturer, model, " +
                     "chassis_number, engine_number, registration_date, status, current_owner_id, rto_office_code, created_by) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, vehicle.getRegistrationNumber().trim().toUpperCase());
            ps.setString(2, vehicle.getRfidUid().trim().toUpperCase());
            ps.setString(3, vehicle.getVehicleType().trim());
            ps.setString(4, vehicle.getManufacturer().trim());
            ps.setString(5, vehicle.getModel().trim());
            ps.setString(6, vehicle.getChassisNumber().trim().toUpperCase());
            ps.setString(7, vehicle.getEngineNumber().trim().toUpperCase());
            ps.setDate(8, vehicle.getRegistrationDate());
            ps.setString(9, vehicle.getStatus().name());
            ps.setString(10, vehicle.getCurrentOwnerId());
            ps.setString(11, vehicle.getRtoOfficeCode().trim().toUpperCase());
            ps.setInt(12, vehicle.getCreatedByAdminId());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    vehicle.setVehicleId(keys.getInt(1));
                }
            }
            return vehicle;
        }
    }

    public Optional<Vehicle> findByRegistrationNumber(String regNo) throws SQLException {
        String sql = BASE_SELECT + "WHERE v.registration_number = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, regNo.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return Optional.of(mapRow(rs));
            }
        }
        return Optional.empty();
    }

    public Optional<Vehicle> findByRfidUid(String rfidUid) throws SQLException {
        String sql = BASE_SELECT + "WHERE v.rfid_uid = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, rfidUid.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return Optional.of(mapRow(rs));
            }
        }
        return Optional.empty();
    }

    public List<Vehicle> search(String query) throws SQLException {
        String like = "%" + (query == null ? "" : query.trim()) + "%";
        String sql = BASE_SELECT +
                     "WHERE v.registration_number LIKE ? OR v.rfid_uid LIKE ? OR o.full_name LIKE ? " +
                     "OR v.chassis_number LIKE ? OR v.engine_number LIKE ? ORDER BY v.created_at DESC";
        List<Vehicle> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            for (int i = 1; i <= 5; i++) {
                ps.setString(i, like);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public boolean existsUniqueField(String column, String value) throws SQLException {
        String allowedColumn = switch (column) {
            case "registration_number", "rfid_uid", "chassis_number", "engine_number" -> column;
            default -> throw new IllegalArgumentException("Invalid uniqueness check column: " + column);
        };
        String sql = "SELECT COUNT(*) FROM vehicles WHERE " + allowedColumn + " = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, value.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) > 0;
            }
        }
    }

    public int countAll() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM vehicles");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    public int countActive() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT COUNT(*) FROM vehicles WHERE status = 'ACTIVE'");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private Vehicle mapRow(ResultSet rs) throws SQLException {
        Vehicle v = new Vehicle();
        v.setVehicleId(rs.getInt("vehicle_id"));
        v.setRegistrationNumber(rs.getString("registration_number"));
        v.setRfidUid(rs.getString("rfid_uid"));
        v.setVehicleType(rs.getString("vehicle_type"));
        v.setManufacturer(rs.getString("manufacturer"));
        v.setModel(rs.getString("model"));
        v.setChassisNumber(rs.getString("chassis_number"));
        v.setEngineNumber(rs.getString("engine_number"));
        v.setRegistrationDate(rs.getDate("registration_date"));
        v.setStatus(Vehicle.Status.valueOf(rs.getString("status")));
        v.setCurrentOwnerId(rs.getString("current_owner_id"));
        v.setCurrentOwnerName(rs.getString("owner_name"));
        v.setCurrentOwnerPhone(rs.getString("owner_phone"));
        v.setRtoOfficeCode(rs.getString("rto_office_code"));
        v.setCreatedByAdminId(rs.getInt("created_by"));
        v.setCreatedAt(rs.getTimestamp("created_at"));
        return v;
    }
}
