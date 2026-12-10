package com.smartrto.dao;

import com.smartrto.config.DatabaseConnection;
import com.smartrto.model.Owner;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class OwnerDAO {

    public String generateNextOwnerId() throws SQLException {
        String sql = "SELECT COALESCE(MAX(CAST(SUBSTRING(owner_id, 5) AS UNSIGNED)), 0) + 1 AS next_num FROM owners";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            int next = 1;
            if (rs.next()) {
                next = rs.getInt("next_num");
            }
            return String.format("OWN-%04d", next);
        }
    }

    public Owner insert(Owner owner) throws SQLException {
        if (owner.getOwnerId() == null || owner.getOwnerId().isBlank()) {
            owner.setOwnerId(generateNextOwnerId());
        }
        String sql = "INSERT INTO owners (owner_id, full_name, father_name, phone, email, address) " +
                     "VALUES (?, ?, ?, ?, ?, ?)";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, owner.getOwnerId());
            ps.setString(2, owner.getFullName().trim());
            ps.setString(3, owner.getFatherName().trim());
            ps.setString(4, owner.getPhone().trim());
            ps.setString(5, owner.getEmail().trim());
            ps.setString(6, owner.getAddress().trim());
            ps.executeUpdate();
            return owner;
        }
    }

    public void update(Owner owner) throws SQLException {
        String sql = "UPDATE owners SET full_name = ?, father_name = ?, phone = ?, email = ?, address = ?, " +
                     "updated_at = CURRENT_TIMESTAMP WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, owner.getFullName().trim());
            ps.setString(2, owner.getFatherName().trim());
            ps.setString(3, owner.getPhone().trim());
            ps.setString(4, owner.getEmail().trim());
            ps.setString(5, owner.getAddress().trim());
            ps.setString(6, owner.getOwnerId());
            ps.executeUpdate();
        }
    }

    public boolean canDeleteOwner(String ownerId) throws SQLException {
        String sql = "SELECT " +
                     "(SELECT COUNT(*) FROM vehicles WHERE current_owner_id = ?) + " +
                     "(SELECT COUNT(*) FROM ownership_transfer WHERE previous_owner_id = ? OR new_owner_id = ?) AS refs";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, ownerId);
            ps.setString(2, ownerId);
            ps.setString(3, ownerId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt("refs") == 0;
            }
        }
    }

    public boolean delete(String ownerId) throws SQLException {
        if (!canDeleteOwner(ownerId)) {
            throw new SQLException("Owner cannot be deleted because vehicles or transfer history reference this record.");
        }
        String sql = "DELETE FROM owners WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, ownerId);
            return ps.executeUpdate() > 0;
        }
    }

    public Optional<Owner> findById(String ownerId) throws SQLException {
        String sql = "SELECT owner_id, full_name, father_name, phone, email, address, created_at, updated_at " +
                     "FROM owners WHERE owner_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, ownerId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return Optional.of(mapRow(rs));
                }
            }
        }
        return Optional.empty();
    }

    public List<Owner> search(String keyword) throws SQLException {
        String like = "%" + (keyword == null ? "" : keyword.trim()) + "%";
        String sql = "SELECT owner_id, full_name, father_name, phone, email, address, created_at, updated_at " +
                     "FROM owners WHERE owner_id LIKE ? OR full_name LIKE ? OR phone LIKE ? OR email LIKE ? " +
                     "ORDER BY created_at DESC";
        List<Owner> list = new ArrayList<>();
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, like);
            ps.setString(2, like);
            ps.setString(3, like);
            ps.setString(4, like);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public int countAll() throws SQLException {
        String sql = "SELECT COUNT(*) FROM owners";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private Owner mapRow(ResultSet rs) throws SQLException {
        Owner owner = new Owner();
        owner.setOwnerId(rs.getString("owner_id"));
        owner.setFullName(rs.getString("full_name"));
        owner.setFatherName(rs.getString("father_name"));
        owner.setPhone(rs.getString("phone"));
        owner.setEmail(rs.getString("email"));
        owner.setAddress(rs.getString("address"));
        owner.setCreatedAt(rs.getTimestamp("created_at"));
        owner.setUpdatedAt(rs.getTimestamp("updated_at"));
        return owner;
    }
}
