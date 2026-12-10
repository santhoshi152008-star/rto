package com.smartrto.service;

import com.smartrto.dao.OwnerDAO;
import com.smartrto.dao.OwnershipTransferDAO;
import com.smartrto.dao.RfidLogDAO;
import com.smartrto.dao.VehicleDAO;
import com.smartrto.model.OwnershipTransfer;
import com.smartrto.model.RfidLog;

import java.sql.SQLException;
import java.util.List;

public class ReportService {

    private final VehicleDAO vehicleDAO = new VehicleDAO();
    private final OwnerDAO ownerDAO = new OwnerDAO();
    private final OwnershipTransferDAO transferDAO = new OwnershipTransferDAO();
    private final RfidLogDAO rfidLogDAO = new RfidLogDAO();

    public record DashboardSummary(
            int totalVehicles,
            int totalOwners,
            int activeVehicles,
            int pendingTransfers,
            int approvedTransfers
    ) {}

    public DashboardSummary getDashboardSummary() throws SQLException {
        return new DashboardSummary(
                vehicleDAO.countAll(),
                ownerDAO.countAll(),
                vehicleDAO.countActive(),
                transferDAO.countByStatus(OwnershipTransfer.Status.PENDING),
                transferDAO.countByStatus(OwnershipTransfer.Status.APPROVED)
        );
    }

    public List<RfidLog> getRfidHistory(int limit) throws SQLException {
        return rfidLogDAO.findRecent(limit);
    }
}
