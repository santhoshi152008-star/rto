package com.smartrto.controller;

import com.smartrto.model.RfidLog;
import com.smartrto.model.Vehicle;
import com.smartrto.service.ReportService;
import com.smartrto.service.VehicleService;

import java.sql.SQLException;
import java.util.List;

public class DashboardController {
    private final ReportService reportService = new ReportService();
    private final VehicleService vehicleService = new VehicleService();

    public ReportService.DashboardSummary loadSummary() throws SQLException {
        return reportService.getDashboardSummary();
    }

    public List<Vehicle> loadRecentVehicles() throws SQLException {
        List<Vehicle> all = vehicleService.searchVehicles("");
        return all.size() > 8 ? all.subList(0, 8) : all;
    }

    public List<RfidLog> loadRecentRfidLogs() throws SQLException {
        return reportService.getRfidHistory(10);
    }
}
