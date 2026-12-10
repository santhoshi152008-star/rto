# Software Architecture & Database ER Diagram

## 1. Layered Java MVC + Hardware Architecture

```
+-----------------------------------------------------------------------+
|                       PRESENTATION LAYER (Swing UI)                   |
|  LoginFrame | DashboardFrame | OwnerRegistrationFrame                 |
|  VehicleRegistrationFrame | OwnershipTransferFrame | RFIDVerifyFrame  |
+----------------------------------+------------------------------------+
                                   |
                                   v
+-----------------------------------------------------------------------+
|                        CONTROLLER & RBAC LAYER                        |
|  AuthController | DashboardController | OwnerController               |
|  VehicleController | OwnershipTransferController | RFIDController     |
+----------------------------------+------------------------------------+
                                   |
          +------------------------+------------------------+
          v                                                 v
+------------------------------------+    +-----------------------------+
|         SERVICE LAYER              |    |      HARDWARE LAYER         |
|  AuthService (BCrypt + Session)    |    |  RFIDSerialReader           |
|  OwnerService | VehicleService     |<-->|  (jSerialComm @ 115200)     |
|  OwnershipTransferService          |    +--------------+--------------+
|  ReportService (CSV & Print)       |                   | USB Serial
+-----------------+------------------+                   v
                  |                       +-----------------------------+
                  v                       |  ESP32 + RC522 + I2C LCD    |
+------------------------------------+    |  Green/Red LEDs + Buzzer    |
|      DAO LAYER (JDBC Prepared)     |    +-----------------------------+
|  AdminDAO | OwnerDAO | VehicleDAO  |
|  OwnershipTransferDAO (ACID Tx)    |
|  RfidLogDAO | AuditLogDAO          |
+-----------------+------------------+
                  | JDBC (MySQL Connector/J)
                  v
+-----------------------------------------------------------------------+
|                    MYSQL 8 DATABASE (rto_management)                  |
|  admins | owners | vehicles | ownership_transfer | rfid_logs | audit  |
+-----------------------------------------------------------------------+
```

## 2. Entity-Relationship (ER) Diagram

```
+--------------+          +------------------+          +--------------------+
|    admins    |          |    audit_logs    |          |      rfid_logs     |
+--------------+          +------------------+          +--------------------+
| PK admin_id  |----+---->| PK audit_id      |     +--->| PK log_id          |
| UQ username  |    |     | FK admin_id      |     |    |    rfid_uid        |
|    pw_hash   |    |     |    action_type   |     |    | FK vehicle_id      |
|    role      |    |     |    entity_type   |     |    | FK owner_id        |
+--------------+    |     +------------------+     |    |    result          |
       |            |                              |    +--------------------+
       | created_by |                              |
       v            |                              |
+--------------+    |     +------------------+     |    +--------------------+
|    owners    |    |     |     vehicles     |     |    | ownership_transfer |
+--------------+    |     +------------------+     |    +--------------------+
| PK owner_id  |<---+-----| PK vehicle_id    |-----+--->| PK transfer_id     |
|    full_name |    |     | UQ reg_number    |          | FK vehicle_id      |
| UQ phone     |<---+-----| UQ rfid_uid      |          | FK prev_owner_id   |
| UQ email     |    |     | UQ chassis_no    |          | FK new_owner_id    |
+--------------+    |     | UQ engine_no     |          | FK req_admin_id    |
                    |     | FK curr_owner_id |          | FK app_admin_id    |
                    +---->|    office_code   |          |    status          |
                          +------------------+          +--------------------+
```
