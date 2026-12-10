package com.smartrto.service;

import com.smartrto.dao.AuditLogDAO;
import com.smartrto.dao.OwnerDAO;
import com.smartrto.dao.OwnershipTransferDAO;
import com.smartrto.dao.VehicleDAO;
import com.smartrto.model.OwnershipTransfer;
import com.smartrto.model.Vehicle;
import com.smartrto.util.SessionManager;

import java.sql.SQLException;
import java.util.List;

public class OwnershipTransferService {

    private final OwnershipTransferDAO transferDAO = new OwnershipTransferDAO();
    private final VehicleDAO vehicleDAO = new VehicleDAO();
    private final OwnerDAO ownerDAO = new OwnerDAO();
    private final AuditLogDAO auditLogDAO = new AuditLogDAO();

    public OwnershipTransfer requestTransfer(String registrationNumber, String newOwnerId, String reason, String remarks)
            throws SQLException {
        SessionManager.requireAuthenticated();

        Vehicle vehicle = vehicleDAO.findByRegistrationNumber(registrationNumber)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle not found: " + registrationNumber));

        if (vehicle.getStatus() == Vehicle.Status.SUSPENDED) {
            throw new IllegalStateException("Suspended vehicles cannot be transferred.");
        }
        if (ownerDAO.findById(newOwnerId).isEmpty()) {
            throw new IllegalArgumentException("Proposed new owner does not exist: " + newOwnerId);
        }
        if (vehicle.getCurrentOwnerId().equalsIgnoreCase(newOwnerId.trim())) {
            throw new IllegalArgumentException("Cannot transfer vehicle to the same current owner.");
        }
        if (transferDAO.hasPendingTransferForVehicle(vehicle.getVehicleId())) {
            throw new IllegalStateException("Vehicle already has a pending ownership transfer request.");
        }
        if (reason == null || reason.trim().length() < 5) {
            throw new IllegalArgumentException("Transfer reason (min 5 characters) is mandatory.");
        }

        OwnershipTransfer transfer = new OwnershipTransfer();
        transfer.setVehicleId(vehicle.getVehicleId());
        transfer.setRegistrationNumber(vehicle.getRegistrationNumber());
        transfer.setPreviousOwnerId(vehicle.getCurrentOwnerId());
        transfer.setNewOwnerId(newOwnerId.trim().toUpperCase());
        transfer.setRequestedByAdminId(SessionManager.getCurrentAdmin().getAdminId());
        transfer.setTransferReason(reason.trim());
        transfer.setRemarks(remarks);

        OwnershipTransfer created = transferDAO.createPendingRequest(transfer);
        auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                "TRANSFER_REQUESTED", "OWNERSHIP_TRANSFER", "TRF-" + created.getTransferId(),
                "Requested transfer of " + vehicle.getRegistrationNumber() + " to " + newOwnerId);
        return created;
    }

    public void approveTransfer(int transferId, String remarks) throws SQLException {
        SessionManager.requireSuperAdmin();
        transferDAO.approveTransferTransaction(transferId, SessionManager.getCurrentAdmin().getAdminId(), remarks);
    }

    public void rejectTransfer(int transferId, String remarks) throws SQLException {
        SessionManager.requireSuperAdmin();
        if (remarks == null || remarks.isBlank()) {
            throw new IllegalArgumentException("Rejection remarks are mandatory.");
        }
        transferDAO.rejectTransfer(transferId, SessionManager.getCurrentAdmin().getAdminId(), remarks);
        auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                "TRANSFER_REJECTED", "OWNERSHIP_TRANSFER", "TRF-" + transferId, "Rejected: " + remarks);
    }

    public List<OwnershipTransfer> listTransfers(String statusFilter) throws SQLException {
        SessionManager.requireAuthenticated();
        return transferDAO.findAll(statusFilter);
    }

    public List<OwnershipTransfer> getVehicleHistory(int vehicleId) throws SQLException {
        SessionManager.requireAuthenticated();
        return transferDAO.findHistoryByVehicleId(vehicleId);
    }
}
