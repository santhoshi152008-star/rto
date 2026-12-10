package com.smartrto.service;

import com.smartrto.dao.AuditLogDAO;
import com.smartrto.dao.OwnerDAO;
import com.smartrto.dao.RfidLogDAO;
import com.smartrto.dao.VehicleDAO;
import com.smartrto.model.RfidLog;
import com.smartrto.model.Vehicle;
import com.smartrto.util.RegistrationNumberGenerator;
import com.smartrto.util.SessionManager;
import com.smartrto.util.ValidationUtil;

import java.sql.Date;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

public class VehicleService {

    private final VehicleDAO vehicleDAO = new VehicleDAO();
    private final OwnerDAO ownerDAO = new OwnerDAO();
    private final RfidLogDAO rfidLogDAO = new RfidLogDAO();
    private final AuditLogDAO auditLogDAO = new AuditLogDAO();

    public Vehicle registerVehicle(
            String officeCode,
            String seriesCode,
            String customRegNo,
            String rfidUid,
            String vehicleType,
            String manufacturer,
            String model,
            String chassisNumber,
            String engineNumber,
            Date registrationDate,
            String ownerId
    ) throws SQLException {
        SessionManager.requireAuthenticated();

        String normalizedUid = ValidationUtil.normalizeRfidUid(rfidUid);
        if (!ValidationUtil.isValidRfidUid(normalizedUid)) {
            throw new IllegalArgumentException("RFID UID must be an 8-16 character hexadecimal string.");
        }
        if (!ValidationUtil.isValidChassisNumber(chassisNumber)) {
            throw new IllegalArgumentException("Chassis number must be 10-20 alphanumeric characters.");
        }
        if (!ValidationUtil.isValidEngineNumber(engineNumber)) {
            throw new IllegalArgumentException("Engine number must be 8-20 alphanumeric characters.");
        }
        if (!ValidationUtil.isNotBlank(vehicleType) || !ValidationUtil.isNotBlank(manufacturer) || !ValidationUtil.isNotBlank(model)) {
            throw new IllegalArgumentException("Vehicle type, manufacturer, and model are required.");
        }
        if (ownerDAO.findById(ownerId).isEmpty()) {
            throw new IllegalArgumentException("Selected owner ID does not exist.");
        }

        String regNo = ValidationUtil.isNotBlank(customRegNo)
                ? customRegNo.trim().toUpperCase()
                : RegistrationNumberGenerator.previewNext(officeCode, seriesCode);

        if (!ValidationUtil.isValidRegistrationNumber(regNo)) {
            throw new IllegalArgumentException("Registration number must match format e.g. SIM-01-AA-0001.");
        }
        if (vehicleDAO.existsUniqueField("registration_number", regNo)) {
            throw new IllegalStateException("Registration number already exists: " + regNo);
        }
        if (vehicleDAO.existsUniqueField("rfid_uid", normalizedUid)) {
            throw new IllegalStateException("RFID UID is already bound to another vehicle: " + normalizedUid);
        }
        if (vehicleDAO.existsUniqueField("chassis_number", chassisNumber)) {
            throw new IllegalStateException("Chassis number already exists.");
        }
        if (vehicleDAO.existsUniqueField("engine_number", engineNumber)) {
            throw new IllegalStateException("Engine number already exists.");
        }

        Vehicle v = new Vehicle();
        v.setRegistrationNumber(regNo);
        v.setRfidUid(normalizedUid);
        v.setVehicleType(vehicleType.trim());
        v.setManufacturer(manufacturer.trim());
        v.setModel(model.trim());
        v.setChassisNumber(chassisNumber.trim().toUpperCase());
        v.setEngineNumber(engineNumber.trim().toUpperCase());
        v.setRegistrationDate(registrationDate);
        v.setStatus(Vehicle.Status.ACTIVE);
        v.setCurrentOwnerId(ownerId);
        v.setRtoOfficeCode(officeCode.trim().toUpperCase());
        v.setCreatedByAdminId(SessionManager.getCurrentAdmin().getAdminId());

        Vehicle saved = vehicleDAO.insert(v);
        auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                "VEHICLE_REGISTERED", "VEHICLE", saved.getRegistrationNumber(),
                "Registered " + saved.getManufacturer() + " " + saved.getModel() + " (RFID: " + saved.getRfidUid() + ")");
        return saved;
    }

    public List<Vehicle> searchVehicles(String query) throws SQLException {
        SessionManager.requireAuthenticated();
        return vehicleDAO.search(query);
    }

    public Optional<Vehicle> findByRegistrationNumber(String regNo) throws SQLException {
        SessionManager.requireAuthenticated();
        return vehicleDAO.findByRegistrationNumber(regNo);
    }

    public Optional<Vehicle> verifyAndLogRfidScan(String rawUid, String hardwarePort) throws SQLException {
        String uid = ValidationUtil.normalizeRfidUid(rawUid);
        Optional<Vehicle> match = vehicleDAO.findByRfidUid(uid);

        RfidLog log = new RfidLog();
        log.setRfidUid(uid);
        log.setHardwarePort(hardwarePort);
        if (SessionManager.isAuthenticated()) {
            log.setVerifiedByAdminId(SessionManager.getCurrentAdmin().getAdminId());
        }

        if (match.isPresent()) {
            Vehicle v = match.get();
            log.setVehicleId(v.getVehicleId());
            log.setOwnerId(v.getCurrentOwnerId());
            log.setVerificationResult(RfidLog.VerificationResult.VERIFIED);
        } else {
            log.setVerificationResult(RfidLog.VerificationResult.NOT_FOUND);
        }

        rfidLogDAO.insert(log);
        return match;
    }
}
