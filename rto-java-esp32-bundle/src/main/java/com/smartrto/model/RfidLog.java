package com.smartrto.model;

import java.sql.Timestamp;

public class RfidLog {
    public enum VerificationResult {
        VERIFIED,
        NOT_FOUND,
        ERROR
    }

    private int logId;
    private String rfidUid;
    private Integer vehicleId;
    private String registrationNumber;
    private String ownerId;
    private String ownerName;
    private VerificationResult verificationResult;
    private String hardwarePort;
    private Integer verifiedByAdminId;
    private Timestamp scannedAt;

    public int getLogId() { return logId; }
    public void setLogId(int logId) { this.logId = logId; }

    public String getRfidUid() { return rfidUid; }
    public void setRfidUid(String rfidUid) { this.rfidUid = rfidUid; }

    public Integer getVehicleId() { return vehicleId; }
    public void setVehicleId(Integer vehicleId) { this.vehicleId = vehicleId; }

    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }

    public String getOwnerId() { return ownerId; }
    public void setOwnerId(String ownerId) { this.ownerId = ownerId; }

    public String getOwnerName() { return ownerName; }
    public void setOwnerName(String ownerName) { this.ownerName = ownerName; }

    public VerificationResult getVerificationResult() { return verificationResult; }
    public void setVerificationResult(VerificationResult verificationResult) { this.verificationResult = verificationResult; }

    public String getHardwarePort() { return hardwarePort; }
    public void setHardwarePort(String hardwarePort) { this.hardwarePort = hardwarePort; }

    public Integer getVerifiedByAdminId() { return verifiedByAdminId; }
    public void setVerifiedByAdminId(Integer verifiedByAdminId) { this.verifiedByAdminId = verifiedByAdminId; }

    public Timestamp getScannedAt() { return scannedAt; }
    public void setScannedAt(Timestamp scannedAt) { this.scannedAt = scannedAt; }
}
