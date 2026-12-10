package com.smartrto.model;

import java.sql.Timestamp;

public class OwnershipTransfer {
    public enum Status {
        PENDING,
        APPROVED,
        REJECTED
    }

    private int transferId;
    private int vehicleId;
    private String registrationNumber;
    private String previousOwnerId;
    private String previousOwnerName;
    private String newOwnerId;
    private String newOwnerName;
    private int requestedByAdminId;
    private String requestedByName;
    private Integer approvedByAdminId;
    private String approvedByName;
    private String transferReason;
    private Status status;
    private Timestamp requestedAt;
    private Timestamp reviewedAt;
    private String remarks;

    public OwnershipTransfer() {}

    public int getTransferId() { return transferId; }
    public void setTransferId(int transferId) { this.transferId = transferId; }

    public int getVehicleId() { return vehicleId; }
    public void setVehicleId(int vehicleId) { this.vehicleId = vehicleId; }

    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }

    public String getPreviousOwnerId() { return previousOwnerId; }
    public void setPreviousOwnerId(String previousOwnerId) { this.previousOwnerId = previousOwnerId; }

    public String getPreviousOwnerName() { return previousOwnerName; }
    public void setPreviousOwnerName(String previousOwnerName) { this.previousOwnerName = previousOwnerName; }

    public String getNewOwnerId() { return newOwnerId; }
    public void setNewOwnerId(String newOwnerId) { this.newOwnerId = newOwnerId; }

    public String getNewOwnerName() { return newOwnerName; }
    public void setNewOwnerName(String newOwnerName) { this.newOwnerName = newOwnerName; }

    public int getRequestedByAdminId() { return requestedByAdminId; }
    public void setRequestedByAdminId(int requestedByAdminId) { this.requestedByAdminId = requestedByAdminId; }

    public String getRequestedByName() { return requestedByName; }
    public void setRequestedByName(String requestedByName) { this.requestedByName = requestedByName; }

    public Integer getApprovedByAdminId() { return approvedByAdminId; }
    public void setApprovedByAdminId(Integer approvedByAdminId) { this.approvedByAdminId = approvedByAdminId; }

    public String getApprovedByName() { return approvedByName; }
    public void setApprovedByName(String approvedByName) { this.approvedByName = approvedByName; }

    public String getTransferReason() { return transferReason; }
    public void setTransferReason(String transferReason) { this.transferReason = transferReason; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public Timestamp getRequestedAt() { return requestedAt; }
    public void setRequestedAt(Timestamp requestedAt) { this.requestedAt = requestedAt; }

    public Timestamp getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Timestamp reviewedAt) { this.reviewedAt = reviewedAt; }

    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
}
