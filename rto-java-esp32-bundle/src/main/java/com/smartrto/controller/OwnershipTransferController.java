package com.smartrto.controller;

import com.smartrto.model.OwnershipTransfer;
import com.smartrto.service.OwnershipTransferService;

import java.sql.SQLException;
import java.util.List;

public class OwnershipTransferController {
    private final OwnershipTransferService service = new OwnershipTransferService();

    public OwnershipTransfer requestTransfer(String regNo, String newOwnerId, String reason, String remarks) throws SQLException {
        return service.requestTransfer(regNo, newOwnerId, reason, remarks);
    }

    public void approveTransfer(int transferId, String remarks) throws SQLException {
        service.approveTransfer(transferId, remarks);
    }

    public void rejectTransfer(int transferId, String remarks) throws SQLException {
        service.rejectTransfer(transferId, remarks);
    }

    public List<OwnershipTransfer> listTransfers(String statusFilter) throws SQLException {
        return service.listTransfers(statusFilter);
    }

    public List<OwnershipTransfer> getVehicleHistory(int vehicleId) throws SQLException {
        return service.getVehicleHistory(vehicleId);
    }
}
