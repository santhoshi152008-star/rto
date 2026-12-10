package com.smartrto.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Centralized JDBC connection factory reading configuration from environment
 * variables first and falling back to application.properties.
 */
public final class DatabaseConnection {

    private static final Properties PROPS = new Properties();

    static {
        try (InputStream in = DatabaseConnection.class.getClassLoader()
                .getResourceAsStream("application.properties")) {
            if (in != null) {
                PROPS.load(in);
            }
        } catch (IOException ex) {
            System.err.println("Warning: Could not load application.properties: " + ex.getMessage());
        }
    }

    private DatabaseConnection() {
    }

    public static Connection getConnection() throws SQLException {
        String url = resolve("RTO_DB_URL", "db.url",
                "jdbc:mysql://localhost:3306/rto_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC");
        String user = resolve("RTO_DB_USER", "db.user", "rto_app_user");
        String password = resolve("RTO_DB_PASSWORD", "db.password", "");

        return DriverManager.getConnection(url, user, password);
    }

    public static boolean testConnection() {
        try (Connection conn = getConnection()) {
            return conn != null && conn.isValid(3);
        } catch (SQLException ex) {
            return false;
        }
    }

    private static String resolve(String envKey, String propKey, String defaultValue) {
        String envVal = System.getenv(envKey);
        if (envVal != null && !envVal.isBlank()) {
            return envVal.trim();
        }
        String propVal = PROPS.getProperty(propKey);
        if (propVal != null && !propVal.isBlank()) {
            return propVal.trim();
        }
        return defaultValue;
    }
}
