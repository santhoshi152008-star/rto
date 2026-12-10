package com.smartrto.controller;

import com.smartrto.hardware.RFIDSerialReader;
import com.smartrto.model.RfidLog;
import com.smartrto.service.ReportService;

import java.sql.SQLException;
import java.util.List;

public class RFIDController {
    private final RFIDSerialReader serialReader = new RFIDSerialReader();
    private final ReportService reportService = new ReportService();

    public List<String> getAvailablePorts() {
        return RFIDSerialReader.listAvailablePorts();
    }

    public void connect(String portName, int baudRate, RFIDSerialReader.VerificationListener listener) {
        serialReader.connect(portName, baudRate, listener);
    }

    public void disconnect() {
        serialReader.disconnect();
    }

    public void simulateScan(String uid, RFIDSerialReader.VerificationListener listener) {
        serialReader.simulateScan(uid, null, listener);
    }

    public List<RfidLog> getRecentLogs() throws SQLException {
        return reportService.getRfidHistory(25);
    }
}
