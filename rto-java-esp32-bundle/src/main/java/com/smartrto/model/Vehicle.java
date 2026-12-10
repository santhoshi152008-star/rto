package com.smartrto.model;

import java.sql.Date;
import java.sql.Timestamp;

public class Vehicle {
    public enum Status {
        ACTIVE,
        SUSPENDED,
        TRANSFERRED
    }

    private int vehicleId;
    private String registrationNumber;
    private String rfidUid;
    private String vehicleType;
    private String manufacturer;
    private String model;
    private String chassisNumber;
    private String engineNumber;
    private Date registrationDate;
    private Status status;
    private String currentOwnerId;
    private String currentOwnerName;
    private String currentOwnerPhone;
    private String rtoOfficeCode;
    private int createdByAdminId;
    private Timestamp createdAt;

    public Vehicle() {}

    public int getVehicleId() { return vehicleId; }
    public void setVehicleId(int vehicleId) { this.vehicleId = vehicleId; }

    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }

    public String getRfidUid() { return rfidUid; }
    public void setRfidUid(String rfidUid) { this.rfidUid = rfidUid; }

    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }

    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }

    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String getChassisNumber() { return chassisNumber; }
    public void setChassisNumber(String chassisNumber) { this.chassisNumber = chassisNumber; }

    public String getEngineNumber() { return engineNumber; }
    public void setEngineNumber(String engineNumber) { this.engineNumber = engineNumber; }

    public Date getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(Date registrationDate) { this.registrationDate = registrationDate; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public String getCurrentOwnerId() { return currentOwnerId; }
    public void setCurrentOwnerId(String currentOwnerId) { this.currentOwnerId = currentOwnerId; }

    public String getCurrentOwnerName() { return currentOwnerName; }
    public void setCurrentOwnerName(String currentOwnerName) { this.currentOwnerName = currentOwnerName; }

    public String getCurrentOwnerPhone() { return currentOwnerPhone; }
    public void setCurrentOwnerPhone(String currentOwnerPhone) { this.currentOwnerPhone = currentOwnerPhone; }

    public String getRtoOfficeCode() { return rtoOfficeCode; }
    public void setRtoOfficeCode(String rtoOfficeCode) { this.rtoOfficeCode = rtoOfficeCode; }

    public int getCreatedByAdminId() { return createdByAdminId; }
    public void setCreatedByAdminId(int createdByAdminId) { this.createdByAdminId = createdByAdminId; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
}
