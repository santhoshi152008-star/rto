package com.smartrto.ui;

import com.smartrto.controller.AuthController;
import com.smartrto.controller.DashboardController;
import com.smartrto.model.Admin;
import com.smartrto.model.RfidLog;
import com.smartrto.model.Vehicle;
import com.smartrto.service.ReportService;
import com.smartrto.util.CsvExportUtil;

import javax.swing.BorderFactory;
import javax.swing.Box;
import javax.swing.BoxLayout;
import javax.swing.JButton;
import javax.swing.JFileChooser;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Component;
import java.awt.Dimension;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.io.File;

public class DashboardFrame extends JFrame {

    private final Admin currentAdmin;
    private final AuthController authController = new AuthController();
    private final DashboardController dashboardController = new DashboardController();

    private final JLabel totalVehiclesVal = new JLabel("0");
    private final JLabel totalOwnersVal = new JLabel("0");
    private final JLabel activeVehiclesVal = new JLabel("0");
    private final JLabel pendingTransfersVal = new JLabel("0");
    private final JLabel approvedTransfersVal = new JLabel("0");

    private final DefaultTableModel recentVehiclesModel = new DefaultTableModel(
            new String[]{"Reg Number", "RFID UID", "Make & Model", "Owner", "Reg Date", "Status"}, 0);
    private final JTable recentVehiclesTable = new JTable(recentVehiclesModel);

    private final DefaultTableModel recentRfidModel = new DefaultTableModel(
            new String[]{"RFID UID", "Reg Number", "Owner", "Result", "Port", "Timestamp"}, 0);
    private final JTable recentRfidTable = new JTable(recentRfidModel);

    public DashboardFrame(Admin admin) {
        this.currentAdmin = admin;
        setTitle("Smart RTO Management System — Control Dashboard");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(1280, 760);
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout());
        root.setBackground(UITheme.BG_CANVAS);

        root.add(buildSidebar(), BorderLayout.WEST);
        root.add(buildMainViewport(), BorderLayout.CENTER);
        setContentPane(root);
        refreshDashboard();
    }

    private JPanel buildSidebar() {
        JPanel sidebar = new JPanel();
        sidebar.setLayout(new BoxLayout(sidebar, BoxLayout.Y_AXIS));
        sidebar.setBackground(UITheme.NAVY_DARK);
        sidebar.setPreferredSize(new Dimension(240, 760));
        sidebar.setBorder(BorderFactory.createEmptyBorder(20, 16, 20, 16));

        JLabel brand = new JLabel("SMART RTO DESK");
        brand.setForeground(Color.WHITE);
        brand.setFont(UITheme.FONT_TITLE);
        brand.setAlignmentX(Component.LEFT_ALIGNMENT);

        JLabel roleLabel = new JLabel(currentAdmin.getFullName() + " (" + currentAdmin.getRole() + ")");
        roleLabel.setForeground(new Color(148, 163, 184));
        roleLabel.setFont(UITheme.FONT_BODY);
        roleLabel.setAlignmentX(Component.LEFT_ALIGNMENT);

        sidebar.add(brand);
        sidebar.add(Box.createVerticalStrut(6));
        sidebar.add(roleLabel);
        sidebar.add(Box.createVerticalStrut(24));

        addNavButton(sidebar, "Refresh Overview", this::refreshDashboard);
        addNavButton(sidebar, "Owner Registry", () -> new OwnerRegistrationFrame().setVisible(true));
        addNavButton(sidebar, "Vehicle Registration", () -> new VehicleRegistrationFrame().setVisible(true));
        addNavButton(sidebar, "Ownership Transfers", () -> new OwnershipTransferFrame().setVisible(true));
        addNavButton(sidebar, "RFID Verification", () -> new RFIDVerificationFrame().setVisible(true));
        addNavButton(sidebar, "Export Vehicles CSV", this::exportVehiclesCsv);
        addNavButton(sidebar, "Print Vehicle Report", this::printVehicleReport);

        sidebar.add(Box.createVerticalGlue());
        addNavButton(sidebar, "Sign Out", () -> {
            authController.logout();
            new LoginFrame().setVisible(true);
            dispose();
        });

        return sidebar;
    }

    private void addNavButton(JPanel sidebar, String label, Runnable action) {
        JButton btn = new JButton(label);
        btn.setMaximumSize(new Dimension(210, 38));
        btn.setAlignmentX(Component.LEFT_ALIGNMENT);
        btn.setBackground(UITheme.NAVY_PRIMARY);
        btn.setForeground(Color.WHITE);
        btn.setFocusPainted(false);
        btn.addActionListener(e -> action.run());
        sidebar.add(btn);
        sidebar.add(Box.createVerticalStrut(8));
    }

    private JPanel buildMainViewport() {
        JPanel main = new JPanel(new BorderLayout(16, 16));
        main.setBackground(UITheme.BG_CANVAS);
        main.setBorder(BorderFactory.createEmptyBorder(20, 20, 20, 20));

        JPanel statsGrid = new JPanel(new GridLayout(1, 5, 12, 12));
        statsGrid.setBackground(UITheme.BG_CANVAS);
        statsGrid.add(statCard("Total Vehicles", totalVehiclesVal));
        statsGrid.add(statCard("Total Owners", totalOwnersVal));
        statsGrid.add(statCard("Active Vehicles", activeVehiclesVal));
        statsGrid.add(statCard("Pending Transfers", pendingTransfersVal));
        statsGrid.add(statCard("Approved Transfers", approvedTransfersVal));

        UITheme.styleTable(recentVehiclesTable);
        UITheme.styleTable(recentRfidTable);

        JPanel tablesSplit = new JPanel(new GridLayout(2, 1, 14, 14));
        tablesSplit.setBackground(UITheme.BG_CANVAS);

        JPanel regPanel = new JPanel(new BorderLayout(8, 8));
        regPanel.setBackground(Color.WHITE);
        regPanel.setBorder(UITheme.cardBorder());
        regPanel.add(new JLabel("Recent Vehicle Registrations"), BorderLayout.NORTH);
        regPanel.add(new JScrollPane(recentVehiclesTable), BorderLayout.CENTER);

        JPanel rfidPanel = new JPanel(new BorderLayout(8, 8));
        rfidPanel.setBackground(Color.WHITE);
        rfidPanel.setBorder(UITheme.cardBorder());
        rfidPanel.add(new JLabel("Recent RFID Verification Activities"), BorderLayout.NORTH);
        rfidPanel.add(new JScrollPane(recentRfidTable), BorderLayout.CENTER);

        tablesSplit.add(regPanel);
        tablesSplit.add(rfidPanel);

        main.add(statsGrid, BorderLayout.NORTH);
        main.add(tablesSplit, BorderLayout.CENTER);
        return main;
    }

    private JPanel statCard(String title, JLabel valueLabel) {
        JPanel card = new JPanel(new BorderLayout(6, 6));
        card.setBackground(Color.WHITE);
        card.setBorder(UITheme.cardBorder());
        JLabel lbl = new JLabel(title);
        lbl.setForeground(UITheme.TEXT_MUTED);
        valueLabel.setFont(UITheme.FONT_TITLE);
        valueLabel.setForeground(UITheme.NAVY_DARK);
        card.add(lbl, BorderLayout.NORTH);
        card.add(valueLabel, BorderLayout.CENTER);
        return card;
    }

    private void refreshDashboard() {
        try {
            ReportService.DashboardSummary s = dashboardController.loadSummary();
            totalVehiclesVal.setText(String.valueOf(s.totalVehicles()));
            totalOwnersVal.setText(String.valueOf(s.totalOwners()));
            activeVehiclesVal.setText(String.valueOf(s.activeVehicles()));
            pendingTransfersVal.setText(String.valueOf(s.pendingTransfers()));
            approvedTransfersVal.setText(String.valueOf(s.approvedTransfers()));

            recentVehiclesModel.setRowCount(0);
            for (Vehicle v : dashboardController.loadRecentVehicles()) {
                recentVehiclesModel.addRow(new Object[]{
                        v.getRegistrationNumber(), v.getRfidUid(),
                        v.getManufacturer() + " " + v.getModel(),
                        v.getCurrentOwnerName(), v.getRegistrationDate(), v.getStatus()
                });
            }

            recentRfidModel.setRowCount(0);
            for (RfidLog l : dashboardController.loadRecentRfidLogs()) {
                recentRfidModel.addRow(new Object[]{
                        l.getRfidUid(),
                        l.getRegistrationNumber() == null ? "-" : l.getRegistrationNumber(),
                        l.getOwnerName() == null ? "-" : l.getOwnerName(),
                        l.getVerificationResult(), l.getHardwarePort(), l.getScannedAt()
                });
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, "Dashboard refresh failed: " + ex.getMessage());
        }
    }

    private void exportVehiclesCsv() {
        JFileChooser chooser = new JFileChooser();
        chooser.setSelectedFile(new File("rto_vehicles_report.csv"));
        if (chooser.showSaveDialog(this) == JFileChooser.APPROVE_OPTION) {
            try {
                CsvExportUtil.exportTableToCsv(recentVehiclesTable, chooser.getSelectedFile());
                JOptionPane.showMessageDialog(this, "CSV report exported successfully.");
            } catch (Exception ex) {
                JOptionPane.showMessageDialog(this, "CSV export error: " + ex.getMessage());
            }
        }
    }

    private void printVehicleReport() {
        try {
            recentVehiclesTable.print();
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, "Print error: " + ex.getMessage());
        }
    }
}
