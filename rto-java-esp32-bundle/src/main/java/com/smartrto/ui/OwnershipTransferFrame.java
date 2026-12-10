package com.smartrto.ui;

import com.smartrto.controller.OwnerController;
import com.smartrto.controller.OwnershipTransferController;
import com.smartrto.controller.VehicleController;
import com.smartrto.model.Owner;
import com.smartrto.model.OwnershipTransfer;
import com.smartrto.model.Vehicle;
import com.smartrto.util.SessionManager;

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
import java.util.List;
import java.util.Optional;

public class OwnershipTransferFrame extends JFrame {

    private final VehicleController vehicleController = new VehicleController();
    private final OwnerController ownerController = new OwnerController();
    private final OwnershipTransferController transferController = new OwnershipTransferController();

    private final JTextField regSearchField = new JTextField(16);
    private final JLabel vehicleInfoLabel = new JLabel("Search a vehicle registration number to inspect current owner.");
    private final JComboBox<Owner> newOwnerCombo = new JComboBox<>();
    private final JTextField reasonField = new JTextField();

    private final DefaultTableModel tableModel = new DefaultTableModel(
            new String[]{"Transfer ID", "Reg No", "Previous Owner", "New Owner", "Reason", "Status", "Requested At", "Reviewed By"}, 0) {
        @Override
        public boolean isCellEditable(int row, int column) { return false; }
    };
    private final JTable table = new JTable(tableModel);
    private Vehicle loadedVehicle;

    public OwnershipTransferFrame() {
        setTitle("Ownership Transfer & Supervisory Approval");
        setSize(1040, 640);
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBackground(UITheme.BG_CANVAS);
        root.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        JPanel topCard = new JPanel(new GridLayout(4, 1, 8, 8));
        topCard.setBackground(Color.WHITE);
        topCard.setBorder(UITheme.cardBorder());

        JPanel searchRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        searchRow.setBackground(Color.WHITE);
        JButton findBtn = UITheme.primaryButton("Lookup Vehicle");
        findBtn.addActionListener(e -> lookupVehicle());
        searchRow.add(new JLabel("Registration Number:"));
        searchRow.add(regSearchField);
        searchRow.add(findBtn);

        JPanel newOwnerRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        newOwnerRow.setBackground(Color.WHITE);
        newOwnerRow.add(new JLabel("New Owner:"));
        newOwnerRow.add(newOwnerCombo);
        newOwnerRow.add(new JLabel("Transfer Reason:"));
        reasonField.setColumns(24);
        newOwnerRow.add(reasonField);

        JPanel submitRow = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        submitRow.setBackground(Color.WHITE);
        JButton requestBtn = UITheme.primaryButton("Submit Transfer Request");
        requestBtn.addActionListener(e -> submitTransfer());
        JButton approveBtn = UITheme.primaryButton("Approve Selected (Super Admin)");
        approveBtn.addActionListener(e -> approveSelected());
        approveBtn.setEnabled(SessionManager.isSuperAdmin());
        JButton rejectBtn = UITheme.secondaryButton("Reject Selected (Super Admin)");
        rejectBtn.addActionListener(e -> rejectSelected());
        rejectBtn.setEnabled(SessionManager.isSuperAdmin());

        submitRow.add(requestBtn);
        submitRow.add(approveBtn);
        submitRow.add(rejectBtn);

        topCard.add(searchRow);
        topCard.add(vehicleInfoLabel);
        topCard.add(newOwnerRow);
        topCard.add(submitRow);

        UITheme.styleTable(table);
        JPanel tableCard = new JPanel(new BorderLayout());
        tableCard.setBackground(Color.WHITE);
        tableCard.setBorder(UITheme.cardBorder());
        tableCard.add(new JScrollPane(table), BorderLayout.CENTER);

        root.add(topCard, BorderLayout.NORTH);
        root.add(tableCard, BorderLayout.CENTER);
        setContentPane(root);

        loadOwners();
        loadTransfers();
    }

    private void loadOwners() {
        try {
            newOwnerCombo.removeAllItems();
            for (Owner o : ownerController.searchOwners("")) {
                newOwnerCombo.addItem(o);
            }
        } catch (Exception ignored) {}
    }

    private void lookupVehicle() {
        try {
            Optional<Vehicle> match = vehicleController.findByRegistration(regSearchField.getText());
            if (match.isEmpty()) {
                loadedVehicle = null;
                vehicleInfoLabel.setText("Vehicle not found.");
                return;
            }
            loadedVehicle = match.get();
            vehicleInfoLabel.setText(String.format(
                    "Vehicle: %s %s (%s) | Current Owner: %s (%s) | Status: %s",
                    loadedVehicle.getManufacturer(), loadedVehicle.getModel(), loadedVehicle.getRegistrationNumber(),
                    loadedVehicle.getCurrentOwnerName(), loadedVehicle.getCurrentOwnerId(), loadedVehicle.getStatus()
            ));
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Lookup Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void submitTransfer() {
        if (loadedVehicle == null) {
            JOptionPane.showMessageDialog(this, "Lookup a valid vehicle first.");
            return;
        }
        Owner target = (Owner) newOwnerCombo.getSelectedItem();
        if (target == null) return;
        try {
            transferController.requestTransfer(
                    loadedVehicle.getRegistrationNumber(), target.getOwnerId(), reasonField.getText(), "Submitted via Swing Desk");
            JOptionPane.showMessageDialog(this, "Ownership transfer request queued for Super Admin approval.");
            reasonField.setText("");
            loadTransfers();
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Transfer Validation Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void approveSelected() {
        int row = table.getSelectedRow();
        if (row < 0) return;
        int transferId = Integer.parseInt(tableModel.getValueAt(row, 0).toString());
        int confirm = JOptionPane.showConfirmDialog(this,
                "Approve transfer #" + transferId + " and update vehicle ownership atomically?",
                "Confirm Super Admin Approval", JOptionPane.YES_NO_OPTION);
        if (confirm != JOptionPane.YES_OPTION) return;
        try {
            transferController.approveTransfer(transferId, "Approved in RTO Supervisory Console");
            JOptionPane.showMessageDialog(this, "Transfer approved and ownership updated.");
            loadTransfers();
            lookupVehicle();
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Approval Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void rejectSelected() {
        int row = table.getSelectedRow();
        if (row < 0) return;
        int transferId = Integer.parseInt(tableModel.getValueAt(row, 0).toString());
        String reason = JOptionPane.showInputDialog(this, "Enter rejection reason:");
        if (reason == null || reason.isBlank()) return;
        try {
            transferController.rejectTransfer(transferId, reason);
            JOptionPane.showMessageDialog(this, "Transfer rejected.");
            loadTransfers();
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Rejection Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void loadTransfers() {
        try {
            List<OwnershipTransfer> list = transferController.listTransfers("ALL");
            tableModel.setRowCount(0);
            for (OwnershipTransfer t : list) {
                tableModel.addRow(new Object[]{
                        t.getTransferId(), t.getRegistrationNumber(),
                        t.getPreviousOwnerName() + " (" + t.getPreviousOwnerId() + ")",
                        t.getNewOwnerName() + " (" + t.getNewOwnerId() + ")",
                        t.getTransferReason(), t.getStatus(), t.getRequestedAt(),
                        t.getApprovedByName() == null ? "-" : t.getApprovedByName()
                });
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Load Error", JOptionPane.ERROR_MESSAGE);
        }
    }
}
