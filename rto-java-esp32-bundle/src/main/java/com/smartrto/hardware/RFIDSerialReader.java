package com.smartrto.hardware;

import com.fazecast.jSerialComm.SerialPort;
import com.smartrto.model.Vehicle;
import com.smartrto.service.VehicleService;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.function.Consumer;

/**
 * USB Serial communication manager for ESP32 + RC522 RFID reader using jSerialComm.
 *
 * Line-delimited protocol (115200 baud):
 *   ESP32 -> Java:  UID:<HEX_UID>\n
 *   Java  -> ESP32: VERIFIED:<REG_NO>:<OWNER_NAME>\n
 *   Java  -> ESP32: NOT_FOUND:<HEX_UID>\n
 */
public class RFIDSerialReader {

    public interface VerificationListener {
        void onScanProcessed(String uid, Optional<Vehicle> vehicle, String rawResponse);
        void onSerialLog(String message);
        void onError(String errorMessage);
    }

    private final VehicleService vehicleService = new VehicleService();
    private SerialPort activePort;
    private volatile boolean running = false;
    private Thread readerThread;

    public static List<String> listAvailablePorts() {
        return Arrays.stream(SerialPort.getCommPorts())
                .map(SerialPort::getSystemPortName)
                .toList();
    }

    public synchronized void connect(String portName, int baudRate, VerificationListener listener) {
        disconnect();

        SerialPort port = SerialPort.getCommPort(portName);
        port.setBaudRate(baudRate);
        port.setNumDataBits(8);
        port.setNumStopBits(SerialPort.ONE_STOP_BIT);
        port.setParity(SerialPort.NO_PARITY);
        port.setComPortTimeouts(SerialPort.TIMEOUT_READ_SEMI_BLOCKING, 500, 0);

        if (!port.openPort()) {
            listener.onError("Failed to open serial port: " + portName);
            return;
        }

        this.activePort = port;
        this.running = true;
        listener.onSerialLog("Connected to " + portName + " @ " + baudRate + " baud.");

        readerThread = new Thread(() -> listenLoop(port, portName, listener), "RFID-Serial-Reader");
        readerThread.setDaemon(true);
        readerThread.start();
    }

    private void listenLoop(SerialPort port, String portName, VerificationListener listener) {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(port.getInputStream(), StandardCharsets.UTF_8));
             OutputStream out = port.getOutputStream()) {

            while (running && port.isOpen()) {
                String line;
                try {
                    line = reader.readLine();
                } catch (Exception timeoutOrReadEx) {
                    continue;
                }
                if (line == null) continue;
                String trimmed = line.trim();
                if (trimmed.isEmpty()) continue;

                listener.onSerialLog("RX << " + trimmed);

                if (trimmed.startsWith("UID:")) {
                    String uid = trimmed.substring(4).trim().toUpperCase();
                    processUid(uid, portName, out, listener);
                }
            }
        } catch (Exception ex) {
            if (running) {
                listener.onError("Serial communication error: " + ex.getMessage());
            }
        }
    }

    public void simulateScan(String uid, Consumer<String> txCallback, VerificationListener listener) {
        String cleanUid = uid.trim().replace("UID:", "").toUpperCase();
        listener.onSerialLog("RX (SIM) << UID:" + cleanUid);
        try {
            Optional<Vehicle> match = vehicleService.verifyAndLogRfidScan(cleanUid, "SIMULATED-USB");
            String response;
            if (match.isPresent()) {
                Vehicle v = match.get();
                response = "VERIFIED:" + v.getRegistrationNumber() + ":" + v.getCurrentOwnerName();
            } else {
                response = "NOT_FOUND:" + cleanUid;
            }
            listener.onSerialLog("TX (SIM) >> " + response);
            if (txCallback != null) txCallback.accept(response);
            listener.onScanProcessed(cleanUid, match, response);
        } catch (Exception ex) {
            listener.onError("Database verification error: " + ex.getMessage());
        }
    }

    private void processUid(String uid, String portName, OutputStream out, VerificationListener listener) {
        try {
            Optional<Vehicle> match = vehicleService.verifyAndLogRfidScan(uid, portName);
            String response;
            if (match.isPresent()) {
                Vehicle v = match.get();
                response = "VERIFIED:" + v.getRegistrationNumber() + ":" + v.getCurrentOwnerName();
            } else {
                response = "NOT_FOUND:" + uid;
            }
            out.write((response + "\n").getBytes(StandardCharsets.UTF_8));
            out.flush();
            listener.onSerialLog("TX >> " + response);
            listener.onScanProcessed(uid, match, response);
        } catch (Exception ex) {
            listener.onError("Failed to verify RFID UID " + uid + ": " + ex.getMessage());
        }
    }

    public synchronized void disconnect() {
        running = false;
        if (activePort != null && activePort.isOpen()) {
            activePort.closePort();
        }
        activePort = null;
    }

    public boolean isConnected() {
        return activePort != null && activePort.isOpen() && running;
    }
}
