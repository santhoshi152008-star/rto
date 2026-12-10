package com.smartrto.ui;

import com.smartrto.controller.RFIDController;
import com.smartrto.hardware.RFIDSerialReader;
import com.smartrto.model.RfidLog;
import com.smartrto.model.Vehicle;

import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.SwingUtilities;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.util.Optional;

public class RFIDVerificationFrame extends JFrame implements RFIDSerialReader.VerificationListener {

    private final RFIDController rfidController = new RFIDController();
    private final JComboBox<String> portCombo = new JComboBox<>();
    private final JLabel lcdDisplay = new JLabel("READY FOR RFID SCAN");
    private final JLabel statusIndicator = new JLabel("IDLE");
    private final JTextField simUidField = new JTextField("A1B2C3D4", 12);
    private final JTextArea consoleLog = new JTextArea(6, 40);

    private final DefaultTableModel logModel = new DefaultTableModel(
            new String[]{"Log ID", "RFID UID", "Registration No", "Owner", "Result", "Port", "Scanned At"}, 0) {
        @Override
        public boolean isCellEditable(int row, int column) { return false; }
    };
    private final JTable logTable = new JTable(logModel);

    public RFIDVerificationFrame() {
        setTitle("ESP32 RC522 RFID Verification Console");
        setSize(980, 620);
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBackground(UITheme.BG_CANVAS);
        root.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        JPanel top = new JPanel(new GridLayout(2, 1, 12, 12));
        top.setBackground(UITheme.BG_CANVAS);

        JPanel connPanel = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 8));
        connPanel.setBackground(Color.WHITE);
        connPanel.setBorder(UITheme.cardBorder());
        refreshPorts();
        JButton refreshBtn = UITheme.secondaryButton("Refresh Ports");
        refreshBtn.addActionListener(e -> refreshPorts());
        JButton connectBtn = UITheme.primaryButton("Connect ESP32");
        connectBtn.addActionListener(e -> {
            String port = (String) portCombo.getSelectedItem();
            if (port != null) rfidController.connect(port, 115200, this);
        });
        JButton disconnectBtn = UITheme.secondaryButton("Disconnect");
        disconnectBtn.addActionListener(e -> rfidController.disconnect());

        JButton simBtn = UITheme.primaryButton("Test UID Lookup");
        simBtn.addActionListener(e -> rfidController.simulateScan(simUidField.getText(), this));

        connPanel.add(new JLabel("Serial Port:"));
        connPanel.add(portCombo);
        connPanel.add(refreshBtn);
        connPanel.add(connectBtn);
        connPanel.add(disconnectBtn);
        connPanel.add(new JLabel(" | Manual UID:"));
        connPanel.add(simUidField);
        connPanel.add(simBtn);

        JPanel displayPanel = new JPanel(new GridLayout(1, 2, 12, 12));
        displayPanel.setBackground(UITheme.NAVY_DARK);
        displayPanel.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        lcdDisplay.setForeground(new Color(134, 239, 172));
        lcdDisplay.setFont(UITheme.FONT_MONO);
        statusIndicator.setForeground(Color.WHITE);
        statusIndicator.setFont(UITheme.FONT_TITLE);

        displayPanel.add(lcdDisplay);
        displayPanel.add(statusIndicator);

        top.add(connPanel);
        top.add(displayPanel);

        consoleLog.setEditable(false);
        consoleLog.setFont(UITheme.FONT_MONO);
        UITheme.styleTable(logTable);

        JPanel center = new JPanel(new BorderLayout(8, 8));
        center.add(new JScrollPane(consoleLog), BorderLayout.NORTH);
        center.add(new JScrollPane(logTable), BorderLayout.CENTER);

        root.add(top, BorderLayout.NORTH);
        root.add(center, BorderLayout.CENTER);
        setContentPane(root);
        loadLogs();
    }

    private void refreshPorts() {
        portCombo.removeAllItems();
        for (String port : rfidController.getAvailablePorts()) {
            portCombo.addItem(port);
        }
    }

    private void loadLogs() {
        try {
            logModel.setRowCount(0);
            for (RfidLog l : rfidController.getRecentLogs()) {
                logModel.addRow(new Object[]{
                        l.getLogId(), l.getRfidUid(),
                        l.getRegistrationNumber() == null ? "-" : l.getRegistrationNumber(),
                        l.getOwnerName() == null ? "-" : l.getOwnerName(),
                        l.getVerificationResult(), l.getHardwarePort(), l.getScannedAt()
                });
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onScanProcessed(String uid, Optional<Vehicle> vehicle, String rawResponse) {
        SwingUtilities.invokeLater(() -> {
            if (vehicle.isPresent()) {
                Vehicle v = vehicle.get();
                lcdDisplay.setText("VERIFIED | " + v.getRegistrationNumber());
                statusIndicator.setText("GREEN LED ON — " + v.getCurrentOwnerName());
                statusIndicator.setForeground(UITheme.GREEN_VERIFIED);
            } else {
                lcdDisplay.setText("VEHICLE NOT FOUND (" + uid + ")");
                statusIndicator.setText("RED LED + BUZZER ON");
                statusIndicator.setForeground(UITheme.RED_ALERT);
            }
            loadLogs();
        });
    }

    @Override
    public void onSerialLog(String message) {
        SwingUtilities.invokeLater(() -> consoleLog.append(message + "\n"));
    }

    @Override
    public void onError(String errorMessage) {
        SwingUtilities.invokeLater(() ->
                JOptionPane.showMessageDialog(this, errorMessage, "Hardware Error", JOptionPane.ERROR_MESSAGE));
    }
}
