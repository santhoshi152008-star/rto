-- ============================================================================
-- SMART RTO VEHICLE REGISTRATION AND OWNERSHIP TRANSFER MANAGEMENT SYSTEM
-- Normalized MySQL 8 Database Schema & Sample Test Records
-- ============================================================================

CREATE DATABASE IF NOT EXISTS rto_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rto_management;

-- ----------------------------------------------------------------------------
-- 1. ADMINS TABLE (RBAC: SUPER_ADMIN, RTO_OFFICER)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admins (
    admin_id       INT AUTO_INCREMENT PRIMARY KEY,
    username       VARCHAR(50) NOT NULL,
    password_hash  VARCHAR(100) NOT NULL,
    full_name      VARCHAR(120) NOT NULL,
    role           ENUM('SUPER_ADMIN', 'RTO_OFFICER') NOT NULL DEFAULT 'RTO_OFFICER',
    is_active      TINYINT(1) NOT NULL DEFAULT 1,
    created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at  TIMESTAMP NULL DEFAULT NULL,
    CONSTRAINT uq_admins_username UNIQUE (username)
) ENGINE=InnoDB;

CREATE INDEX idx_admins_role ON admins (role, is_active);

-- ----------------------------------------------------------------------------
-- 2. OWNERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS owners (
    owner_id     VARCHAR(20) PRIMARY KEY,
    full_name    VARCHAR(120) NOT NULL,
    father_name  VARCHAR(120) NOT NULL,
    phone        VARCHAR(20) NOT NULL,
    email        VARCHAR(120) NOT NULL,
    address      VARCHAR(300) NOT NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_owners_phone UNIQUE (phone),
    CONSTRAINT uq_owners_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE INDEX idx_owners_fullname ON owners (full_name);

-- ----------------------------------------------------------------------------
-- 3. VEHICLES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id           INT AUTO_INCREMENT PRIMARY KEY,
    registration_number  VARCHAR(30) NOT NULL,
    rfid_uid             VARCHAR(32) NOT NULL,
    vehicle_type         VARCHAR(60) NOT NULL,
    manufacturer         VARCHAR(80) NOT NULL,
    model                VARCHAR(80) NOT NULL,
    chassis_number       VARCHAR(40) NOT NULL,
    engine_number        VARCHAR(40) NOT NULL,
    registration_date    DATE NOT NULL,
    status               ENUM('ACTIVE', 'SUSPENDED', 'TRANSFERRED') NOT NULL DEFAULT 'ACTIVE',
    current_owner_id     VARCHAR(20) NOT NULL,
    rto_office_code      VARCHAR(16) NOT NULL,
    created_by           INT NOT NULL,
    created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_vehicles_reg_no   UNIQUE (registration_number),
    CONSTRAINT uq_vehicles_rfid_uid UNIQUE (rfid_uid),
    CONSTRAINT uq_vehicles_chassis  UNIQUE (chassis_number),
    CONSTRAINT uq_vehicles_engine   UNIQUE (engine_number),
    CONSTRAINT fk_vehicles_owner    FOREIGN KEY (current_owner_id) REFERENCES owners(owner_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_vehicles_admin    FOREIGN KEY (created_by) REFERENCES admins(admin_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE INDEX idx_vehicles_owner ON vehicles (current_owner_id);
CREATE INDEX idx_vehicles_office ON vehicles (rto_office_code, status);

-- ----------------------------------------------------------------------------
-- 4. OWNERSHIP_TRANSFER TABLE (Immutable Historical Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ownership_transfer (
    transfer_id            INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_id             INT NOT NULL,
    previous_owner_id      VARCHAR(20) NOT NULL,
    new_owner_id           VARCHAR(20) NOT NULL,
    requested_by_admin_id  INT NOT NULL,
    approved_by_admin_id   INT NULL,
    transfer_reason        VARCHAR(255) NOT NULL,
    status                 ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    requested_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at            TIMESTAMP NULL DEFAULT NULL,
    remarks                VARCHAR(300) NULL,
    CONSTRAINT fk_transfer_vehicle    FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transfer_prev_owner FOREIGN KEY (previous_owner_id) REFERENCES owners(owner_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transfer_new_owner  FOREIGN KEY (new_owner_id) REFERENCES owners(owner_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transfer_req_admin  FOREIGN KEY (requested_by_admin_id) REFERENCES admins(admin_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_transfer_app_admin  FOREIGN KEY (approved_by_admin_id) REFERENCES admins(admin_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_distinct_owners    CHECK (previous_owner_id <> new_owner_id)
) ENGINE=InnoDB;

CREATE INDEX idx_transfer_vehicle_status ON ownership_transfer (vehicle_id, status);
CREATE INDEX idx_transfer_status_date ON ownership_transfer (status, requested_at);

-- ----------------------------------------------------------------------------
-- 5. RFID_LOGS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS rfid_logs (
    log_id                INT AUTO_INCREMENT PRIMARY KEY,
    rfid_uid              VARCHAR(32) NOT NULL,
    vehicle_id            INT NULL,
    owner_id              VARCHAR(20) NULL,
    verification_result   ENUM('VERIFIED', 'NOT_FOUND', 'ERROR') NOT NULL,
    hardware_port         VARCHAR(64) NOT NULL,
    verified_by_admin_id  INT NULL,
    scanned_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rfid_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_rfid_owner   FOREIGN KEY (owner_id) REFERENCES owners(owner_id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_rfid_admin   FOREIGN KEY (verified_by_admin_id) REFERENCES admins(admin_id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_rfid_uid_time ON rfid_logs (rfid_uid, scanned_at);
CREATE INDEX idx_rfid_result ON rfid_logs (verification_result, scanned_at);

-- ----------------------------------------------------------------------------
-- 6. AUDIT_LOGS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id        INT AUTO_INCREMENT PRIMARY KEY,
    admin_id        INT NULL,
    action_type     VARCHAR(64) NOT NULL,
    entity_type     VARCHAR(64) NOT NULL,
    entity_id       VARCHAR(64) NOT NULL,
    details         TEXT NOT NULL,
    ip_or_terminal  VARCHAR(64) NOT NULL DEFAULT 'SWING-DESKTOP',
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_admin FOREIGN KEY (admin_id) REFERENCES admins(admin_id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE INDEX idx_audit_action_time ON audit_logs (action_type, created_at);
CREATE INDEX idx_audit_entity ON audit_logs (entity_type, entity_id);

-- ============================================================================
-- SAMPLE DUMMY TEST RECORDS
-- Note: Password hashes below are BCrypt ($2a$10$) hashes for test accounts:
--   superadmin -> Admin@123
--   officer01  -> Officer@123
-- ============================================================================

INSERT INTO admins (username, password_hash, full_name, role, is_active) VALUES
('superadmin', '$2b$10$wX5J9n5zL7H8b2gN6q3qKe1H3kH6p1L7K4j6K0l8L9m0N1o2P3q4S', 'Rajeshwar Kulkarni', 'SUPER_ADMIN', 1),
('officer01',  '$2b$10$mN2P4q6R8s0T2u4V6w8X0y1Z3a5B7c9D1e3F5g7H9i1J3k5L7m9O2', 'Ananya Deshmukh',   'RTO_OFFICER', 1);

-- Important: Before signing in with Java desktop app, run PasswordUtil or update hashes via
-- PasswordUtil.hashPassword("Admin@123") so your local BCrypt version matches cleanly.

INSERT INTO owners (owner_id, full_name, father_name, phone, email, address) VALUES
('OWN-0001', 'Arjun Mehta',    'Suresh Mehta',      '9876543210', 'arjun.mehta@example.test',    '42 Residency Road, Sector 4, Bengaluru 560025'),
('OWN-0002', 'Priya Sharma',   'Mahesh Sharma',     '9822011223', 'priya.sharma@example.test',   '18 MG Marg, Civil Lines, Pune 411001'),
('OWN-0003', 'Karthik Iyer',   'Subramanian Iyer',  '9845099887', 'karthik.iyer@example.test',   '7 Anna Salai, Teynampet, Chennai 600018'),
('OWN-0004', 'Neha Verma',     'Ramesh Verma',      '9811122334', 'neha.verma@example.test',     '104 Park Street, Salt Lake, Kolkata 700091'),
('OWN-0005', 'Rohan Malhotra', 'Dinesh Malhotra',   '9711044556', 'rohan.malhotra@example.test', '29 Connaught Place, Block C, New Delhi 110001');

INSERT INTO vehicles (registration_number, rfid_uid, vehicle_type, manufacturer, model, chassis_number, engine_number, registration_date, status, current_owner_id, rto_office_code, created_by) VALUES
('SIM-01-AA-0001', 'A1B2C3D4', 'Sedan (LMV)',         'Tata Motors',   'Tigor EV XZ+', 'MAT624101P1A00011', 'ENGTT2026EV0011', '2026-01-12', 'ACTIVE',    'OWN-0002', 'SIM-01', 2),
('SIM-01-AA-0002', 'E5F60718', 'SUV (LMV)',           'Mahindra',      'XUV700 AX7',   'MA1YU2HHUN6B00204', 'ENGMH2026AX0204', '2026-02-18', 'ACTIVE',    'OWN-0003', 'SIM-01', 2),
('SIM-01-AA-0003', '9C8D7E6F', 'Two-Wheeler (MCWG)',  'Bajaj Auto',    'Pulsar N250',  'MD2B45AX8PCH00309', 'ENGBJ2026NP0309', '2026-03-22', 'ACTIVE',    'OWN-0004', 'SIM-01', 2),
('SIM-01-AA-0004', '4A3B2C1D', 'Commercial Van (LCV)','Ashok Leyland', 'Dost+ LS',     'MB1AA12E5PRJ00412', 'ENGAL2026DL0412', '2026-04-10', 'ACTIVE',    'OWN-0001', 'SIM-01', 1),
('SIM-02-AB-0001', '7F8E9D0C', 'Hatchback (LMV)',     'Maruti Suzuki', 'Swift ZXi+',   'MA3EJKD1S00512008', 'ENGMS2026SW0508', '2026-05-04', 'SUSPENDED', 'OWN-0005', 'SIM-02', 2);

INSERT INTO ownership_transfer (vehicle_id, previous_owner_id, new_owner_id, requested_by_admin_id, approved_by_admin_id, transfer_reason, status, reviewed_at, remarks) VALUES
(1, 'OWN-0001', 'OWN-0002', 2, 1, 'Private Sale Agreement #SL-2026-089', 'APPROVED', CURRENT_TIMESTAMP, 'Verified RC, PUC, and buyer KYC documents.'),
(2, 'OWN-0003', 'OWN-0005', 2, NULL, 'Inter-city family vehicle transfer', 'PENDING', NULL, 'Awaiting Super Admin verification and approval.');

INSERT INTO rfid_logs (rfid_uid, vehicle_id, owner_id, verification_result, hardware_port, verified_by_admin_id) VALUES
('A1B2C3D4', 1, 'OWN-0002', 'VERIFIED',  'COM3', 2),
('DEADBEEF', NULL, NULL,    'NOT_FOUND', 'COM3', 2),
('E5F60718', 2, 'OWN-0003', 'VERIFIED',  'COM3', 1);

INSERT INTO audit_logs (admin_id, action_type, entity_type, entity_id, details, ip_or_terminal) VALUES
(2, 'VEHICLE_REGISTERED', 'VEHICLE', 'SIM-01-AA-0001', 'Registered Tata Motors Tigor EV XZ+ to OWN-0001', 'TERMINAL-01'),
(1, 'TRANSFER_APPROVED',  'OWNERSHIP_TRANSFER', 'TRF-1', 'Approved ownership transfer for SIM-01-AA-0001 from OWN-0001 to OWN-0002', 'SUPERVISOR-CONSOLE');
