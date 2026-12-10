package com.smartrto.ui;

import com.smartrto.controller.OwnerController;
import com.smartrto.controller.VehicleController;
import com.smartrto.model.Owner;
import com.smartrto.model.Vehicle;
import com.smartrto.util.RegistrationNumberGenerator;

import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JComboBox;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.JTextField;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.sql.Date;
import java.time.LocalDate;
import java.util.List;

public class VehicleRegistrationFrame extends JFrame {

    private final VehicleController vehicleController = new VehicleController();
    private final OwnerController ownerController = new OwnerController();

    private final JComboBox<String> officeCombo = new JComboBox<>(new String[]{"SIM-01", "SIM-02", "SIM-03"});
    private final JComboBox<String> seriesCombo = new JComboBox<>(new String[]{"AA", "AB", "AC"});
    private final JTextField regNoField = new JTextField();
    private final JTextField rfidUidField = new JTextField();
    private final JComboBox<String> typeCombo = new JComboBox<>(new String[]{
            "Sedan (LMV)", "SUV (LMV)", "Hatchback (LMV)", "Two-Wheeler (MCWG)", "Commercial Van (LCV)"});
    private final JTextField manufacturerField = new JTextField();
    private final JTextField modelField = new JTextField();
    private final JTextField chassisField = new JTextField();
    private final JTextField engineField = new JTextField();
    private final JTextField regDateField = new JTextField(LocalDate.now().toString());
    private final JComboBox<Owner> ownerCombo = new JComboBox<>();
    private final JTextField searchField = new JTextField(20);

    private final DefaultTableModel tableModel = new DefaultTableModel(
            new String[]{"Reg Number", "RFID UID", "Type", "Make & Model", "Chassis No", "Owner", "Status"}, 0) {
        @Override
        public boolean isCellEditable(int row, int column) { return false; }
    };
    private final JTable table = new JTable(tableModel);

    public VehicleRegistrationFrame() {
        setTitle("Vehicle Registration & Search (Simulated Test Registry)");
        setSize(1060, 680);
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBackground(UITheme.BG_CANVAS);
        root.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        JPanel formCard = new JPanel(new BorderLayout(12, 12));
        formCard.setBackground(Color.WHITE);
        formCard.setBorder(UITheme.cardBorder());

        JLabel disclaimer = new JLabel("Note: Generates simulated test registration identifiers using configurable RTO codes—not official government registrations.");
        disclaimer.setForeground(UITheme.AMBER_WARN);

        JPanel grid = new JPanel(new GridLayout(6, 4, 10, 8));
        grid.setBackground(Color.WHITE);
        grid.add(new JLabel("RTO Office Code:")); grid.add(officeCombo);
        grid.add(new JLabel("Series Code:")); grid.add(seriesCombo);
        grid.add(new JLabel("Registration No (Auto):")); grid.add(regNoField);
        grid.add(new JLabel("RFID Tag UID (Hex) *:")); grid.add(rfidUidField);
        grid.add(new JLabel("Vehicle Type *:")); grid.add(typeCombo);
        grid.add(new JLabel("Manufacturer *:")); grid.add(manufacturerField);
        grid.add(new JLabel("Model *:")); grid.add(modelField);
        grid.add(new JLabel("Chassis Number *:")); grid.add(chassisField);
        grid.add(new JLabel("Engine Number *:")); grid.add(engineField);
        grid.add(new JLabel("Registration Date *:")); grid.add(regDateField);
        grid.add(new JLabel("Vehicle Owner *:")); grid.add(ownerCombo);

        JButton previewBtn = UITheme.secondaryButton("Preview Next Sequence");
        previewBtn.addActionListener(e -> previewSequence());
        JButton registerBtn = UITheme.primaryButton("Register Vehicle");
        registerBtn.addActionListener(e -> registerVehicle());

        JPanel btnRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 10, 0));
        btnRow.setBackground(Color.WHITE);
        btnRow.add(previewBtn);
        btnRow.add(registerBtn);

        formCard.add(disclaimer, BorderLayout.NORTH);
        formCard.add(grid, BorderLayout.CENTER);
        formCard.add(btnRow, BorderLayout.SOUTH);

        JPanel listCard = new JPanel(new BorderLayout(8, 8));
        listCard.setBackground(Color.WHITE);
        listCard.setBorder(UITheme.cardBorder());
        JPanel searchRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        searchRow.setBackground(Color.WHITE);
        JButton searchBtn = UITheme.primaryButton("Search (Reg / RFID / Owner / Chassis / Engine)");
        searchBtn.addActionListener(e -> loadVehicles(searchField.getText()));
        searchRow.add(searchField);
        searchRow.add(searchBtn);

        UITheme.styleTable(table);
        listCard.add(searchRow, BorderLayout.NORTH);
        listCard.add(new JScrollPane(table), BorderLayout.CENTER);

        root.add(formCard, BorderLayout.NORTH);
        root.add(listCard, BorderLayout.CENTER);
        setContentPane(root);

        loadOwners();
        previewSequence();
        loadVehicles("");
    }

    private void loadOwners() {
        try {
            ownerCombo.removeAllItems();
            for (Owner o : ownerController.searchOwners("")) {
                ownerCombo.addItem(o);
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, "Failed to load owners: " + ex.getMessage());
        }
    }

    private void previewSequence() {
        try {
            String office = (String) officeCombo.getSelectedItem();
            String series = (String) seriesCombo.getSelectedItem();
            regNoField.setText(RegistrationNumberGenerator.previewNext(office, series));
        } catch (Exception ex) {
            regNoField.setText("SIM-01-AA-0001");
        }
    }

    private void registerVehicle() {
        Owner selectedOwner = (Owner) ownerCombo.getSelectedItem();
        if (selectedOwner == null) {
            JOptionPane.showMessageDialog(this, "Please register and select an owner first.");
            return;
        }
        try {
            Vehicle saved = vehicleController.registerVehicle(
                    (String) officeCombo.getSelectedItem(),
                    (String) seriesCombo.getSelectedItem(),
                    regNoField.getText(),
                    rfidUidField.getText(),
                    (String) typeCombo.getSelectedItem(),
                    manufacturerField.getText(),
                    modelField.getText(),
                    chassisField.getText(),
                    engineField.getText(),
                    Date.valueOf(regDateField.getText().trim()),
                    selectedOwner.getOwnerId()
            );
            JOptionPane.showMessageDialog(this, "Vehicle registered: " + saved.getRegistrationNumber());
            rfidUidField.setText("");
            manufacturerField.setText("");
            modelField.setText("");
            chassisField.setText("");
            engineField.setText("");
            previewSequence();
            loadVehicles("");
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Registration Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void loadVehicles(String query) {
        try {
            List<Vehicle> list = vehicleController.searchVehicles(query);
            tableModel.setRowCount(0);
            for (Vehicle v : list) {
                tableModel.addRow(new Object[]{
                        v.getRegistrationNumber(), v.getRfidUid(), v.getVehicleType(),
                        v.getManufacturer() + " " + v.getModel(), v.getChassisNumber(),
                        v.getCurrentOwnerName() + " (" + v.getCurrentOwnerId() + ")", v.getStatus()
                });
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Search Error", JOptionPane.ERROR_MESSAGE);
        }
    }
}
