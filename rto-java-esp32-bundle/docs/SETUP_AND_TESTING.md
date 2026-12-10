# Setup, Installation & Testing Guide

## 1. Prerequisites
- **Java Development Kit (JDK) 17** or later (`java -version`)
- **Apache Maven 3.9+** (`mvn -version`)
- **MySQL Server 8.0+**
- **Arduino IDE 2.x** (for flashing ESP32 firmware)

## 2. Database Setup
1. Start MySQL 8 and create a dedicated application user (do not use `root` in production):
   ```sql
   CREATE USER 'rto_app_user'@'localhost' IDENTIFIED BY 'YourStrongLocalPassword';
   GRANT ALL PRIVILEGES ON rto_management.* TO 'rto_app_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
2. Import the schema and dummy test records:
   ```bash
   mysql -u root -p < database/rto_management.sql
   ```
3. Configure JDBC credentials using environment variables:
   ```bash
   export RTO_DB_URL="jdbc:mysql://localhost:3306/rto_management?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export RTO_DB_USER="rto_app_user"
   export RTO_DB_PASSWORD="YourStrongLocalPassword"
   ```
   *(Or copy `src/main/resources/application.properties.example` to `src/main/resources/application.properties`.)*

## 3. Build & Run the Java Swing Application
```bash
mvn clean test
mvn exec:java
```
To package an executable JAR:
```bash
mvn package
```

## 4. ESP32 Firmware Upload
1. Open `firmware/esp32_rfid_gate/esp32_rfid_gate.ino` in Arduino IDE.
2. Install libraries via Library Manager: `MFRC522` and `LiquidCrystal_I2C`.
3. Select board `ESP32 Dev Module`, select the USB COM/ttyUSB port, and click **Upload**.
4. Close the Arduino Serial Monitor before connecting from the Java `RFIDVerificationFrame` so the serial port is not locked.

## 5. End-to-End Testing Checklist
1. **Authentication & RBAC**:
   - Sign in as `officer01` (`RTO_OFFICER`) and verify that "Approve Transfer" and "Delete Owner" controls are disabled/blocked.
   - Sign out and sign in as `superadmin` (`SUPER_ADMIN`) and verify full approval privileges.
2. **Owner & Vehicle Registration**:
   - Create an owner (`OWN-XXXX` auto-generated). Verify mandatory validation rejects invalid phones/emails.
   - Register a vehicle under `SIM-01`. Verify duplicate RFID UID, chassis number, engine number, or registration number is rejected.
3. **Atomic Ownership Transfer**:
   - Search `SIM-01-AA-0001`. Attempt transfer to the same current owner -> verify rejection.
   - Submit transfer to a different owner -> verify `PENDING` status.
   - Approve as `SUPER_ADMIN` -> verify `vehicles.current_owner_id` updates and previous transfer record remains intact in `ownership_transfer` and `audit_logs`.
4. **RFID Hardware Verification**:
   - Scan a registered tag (`A1B2C3D4`) -> Green LED ON, LCD shows `VERIFIED` + `SIM-01-AA-0001`.
   - Scan an unknown tag (`DEADBEEF`) -> Red LED ON, Buzzer alerts, LCD shows `VEHICLE NOT FOUND`.
5. **Reports**:
   - Export vehicles CSV and confirm UTF-8 RFC-4180 formatting.
