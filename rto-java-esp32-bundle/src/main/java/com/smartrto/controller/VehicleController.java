package com.smartrto.controller;

import com.smartrto.model.Vehicle;
import com.smartrto.service.VehicleService;

import java.sql.Date;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

public class VehicleController {
    private final VehicleService vehicleService = new VehicleService();

    public Vehicle registerVehicle(
            String officeCode, String seriesCode, String customRegNo,
            String rfidUid, String vehicleType, String manufacturer,
            String model, String chassisNumber, String engineNumber,
            Date registrationDate, String ownerId
    ) throws SQLException {
        return vehicleService.registerVehicle(
                officeCode, seriesCode, customRegNo, rfidUid, vehicleType,
                manufacturer, model, chassisNumber, engineNumber, registrationDate, ownerId
        );
    }

    public List<Vehicle> searchVehicles(String query) throws SQLException {
        return vehicleService.searchVehicles(query);
    }

    public Optional<Vehicle> findByRegistration(String regNo) throws SQLException {
        return vehicleService.findByRegistrationNumber(regNo);
    }
}
