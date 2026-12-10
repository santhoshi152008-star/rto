package com.smartrto.util;

import com.smartrto.config.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * Generates simulated, non-official test registration numbers using a configurable
 * RTO office code, series code, and atomic sequence counter (e.g., SIM-01-AA-0001).
 */
public final class RegistrationNumberGenerator {

    private RegistrationNumberGenerator() {}

    public static String previewNext(String officeCode, String seriesCode) throws SQLException {
        String sql = "SELECT COUNT(*) + 1 AS next_seq FROM vehicles WHERE rto_office_code = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, officeCode.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                int nextSeq = 1;
                if (rs.next()) {
                    nextSeq = rs.getInt("next_seq");
                }
                return format(officeCode, seriesCode, nextSeq);
            }
        }
    }

    public static String format(String officeCode, String seriesCode, int sequenceNumber) {
        if (sequenceNumber < 1 || sequenceNumber > 9999) {
            throw new IllegalArgumentException("Sequence number must be between 1 and 9999.");
        }
        return String.format("%s-%s-%04d",
                officeCode.trim().toUpperCase(),
                seriesCode.trim().toUpperCase(),
                sequenceNumber);
    }
}
