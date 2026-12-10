package com.smartrto.ui;

import com.smartrto.controller.OwnerController;
import com.smartrto.model.Owner;
import com.smartrto.util.SessionManager;

import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JScrollPane;
import javax.swing.JTable;
import javax.swing.JTextArea;
import javax.swing.JTextField;
import javax.swing.table.DefaultTableModel;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.FlowLayout;
import java.awt.GridLayout;
import java.util.List;

public class OwnerRegistrationFrame extends JFrame {

    private final OwnerController controller = new OwnerController();
    private final JTextField ownerIdField = new JTextField();
    private final JTextField fullNameField = new JTextField();
    private final JTextField fatherNameField = new JTextField();
    private final JTextField phoneField = new JTextField();
    private final JTextField emailField = new JTextField();
    private final JTextArea addressArea = new JTextArea(3, 20);
    private final JTextField searchField = new JTextField(20);

    private final DefaultTableModel tableModel = new DefaultTableModel(
            new String[]{"Owner ID", "Full Name", "Father's Name", "Phone", "Email", "Address"}, 0) {
        @Override
        public boolean isCellEditable(int row, int column) { return false; }
    };
    private final JTable table = new JTable(tableModel);

    public OwnerRegistrationFrame() {
        setTitle("Vehicle Owner Registry & Management");
        setSize(980, 620);
        setLocationRelativeTo(null);

        JPanel root = new JPanel(new BorderLayout(16, 16));
        root.setBackground(UITheme.BG_CANVAS);
        root.setBorder(BorderFactory.createEmptyBorder(16, 16, 16, 16));

        JPanel formCard = new JPanel(new BorderLayout(12, 12));
        formCard.setBackground(Color.WHITE);
        formCard.setBorder(UITheme.cardBorder());

        JPanel fields = new JPanel(new GridLayout(6, 2, 10, 8));
        fields.setBackground(Color.WHITE);
        ownerIdField.setEditable(false);
        ownerIdField.setText("Auto-Generated (OWN-XXXX)");
        fields.add(new JLabel("Owner ID:")); fields.add(ownerIdField);
        fields.add(new JLabel("Full Name *:")); fields.add(fullNameField);
        fields.add(new JLabel("Father's Name *:")); fields.add(fatherNameField);
        fields.add(new JLabel("Phone Number *:")); fields.add(phoneField);
        fields.add(new JLabel("Email Address *:")); fields.add(emailField);
        fields.add(new JLabel("Residential Address *:")); fields.add(new JScrollPane(addressArea));

        JPanel actions = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        actions.setBackground(Color.WHITE);
        JButton addBtn = UITheme.primaryButton("Add Owner");
        JButton updateBtn = UITheme.secondaryButton("Update Selected");
        JButton deleteBtn = UITheme.secondaryButton("Delete (Super Admin)");
        JButton clearBtn = UITheme.secondaryButton("Clear Form");

        addBtn.addActionListener(e -> addOwner());
        updateBtn.addActionListener(e -> updateOwner());
        deleteBtn.addActionListener(e -> deleteOwner());
        deleteBtn.setEnabled(SessionManager.isSuperAdmin());
        clearBtn.addActionListener(e -> clearForm());

        actions.add(addBtn);
        actions.add(updateBtn);
        actions.add(deleteBtn);
        actions.add(clearBtn);

        formCard.add(fields, BorderLayout.CENTER);
        formCard.add(actions, BorderLayout.SOUTH);

        JPanel tablePanel = new JPanel(new BorderLayout(8, 8));
        tablePanel.setBackground(Color.WHITE);
        tablePanel.setBorder(UITheme.cardBorder());

        JPanel searchBar = new JPanel(new FlowLayout(FlowLayout.LEFT, 8, 0));
        searchBar.setBackground(Color.WHITE);
        JButton searchBtn = UITheme.primaryButton("Search Owners");
        searchBtn.addActionListener(e -> loadOwners(searchField.getText()));
        searchBar.add(new JLabel("Filter:"));
        searchBar.add(searchField);
        searchBar.add(searchBtn);

        UITheme.styleTable(table);
        table.getSelectionModel().addListSelectionListener(e -> {
            if (!e.getValueIsAdjusting() && table.getSelectedRow() >= 0) {
                int r = table.getSelectedRow();
                ownerIdField.setText(tableModel.getValueAt(r, 0).toString());
                fullNameField.setText(tableModel.getValueAt(r, 1).toString());
                fatherNameField.setText(tableModel.getValueAt(r, 2).toString());
                phoneField.setText(tableModel.getValueAt(r, 3).toString());
                emailField.setText(tableModel.getValueAt(r, 4).toString());
                addressArea.setText(tableModel.getValueAt(r, 5).toString());
            }
        });

        tablePanel.add(searchBar, BorderLayout.NORTH);
        tablePanel.add(new JScrollPane(table), BorderLayout.CENTER);

        root.add(formCard, BorderLayout.NORTH);
        root.add(tablePanel, BorderLayout.CENTER);
        setContentPane(root);
        loadOwners("");
    }

    private void addOwner() {
        try {
            Owner created = controller.createOwner(
                    fullNameField.getText(), fatherNameField.getText(),
                    phoneField.getText(), emailField.getText(), addressArea.getText());
            JOptionPane.showMessageDialog(this, "Owner registered: " + created.getOwnerId());
            clearForm();
            loadOwners("");
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Validation / Save Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void updateOwner() {
        if (!ownerIdField.getText().startsWith("OWN-")) {
            JOptionPane.showMessageDialog(this, "Select an existing owner row first.");
            return;
        }
        try {
            Owner owner = new Owner(ownerIdField.getText(), fullNameField.getText(),
                    fatherNameField.getText(), phoneField.getText(), emailField.getText(), addressArea.getText());
            controller.updateOwner(owner);
            JOptionPane.showMessageDialog(this, "Owner updated successfully.");
            loadOwners(searchField.getText());
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Update Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void deleteOwner() {
        String id = ownerIdField.getText();
        if (!id.startsWith("OWN-")) return;
        int confirm = JOptionPane.showConfirmDialog(this, "Delete owner " + id + "?", "Confirm Deletion", JOptionPane.YES_NO_OPTION);
        if (confirm != JOptionPane.YES_OPTION) return;
        try {
            controller.deleteOwner(id);
            JOptionPane.showMessageDialog(this, "Owner deleted.");
            clearForm();
            loadOwners("");
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Delete Blocked", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void loadOwners(String query) {
        try {
            List<Owner> list = controller.searchOwners(query);
            tableModel.setRowCount(0);
            for (Owner o : list) {
                tableModel.addRow(new Object[]{o.getOwnerId(), o.getFullName(), o.getFatherName(), o.getPhone(), o.getEmail(), o.getAddress()});
            }
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Load Error", JOptionPane.ERROR_MESSAGE);
        }
    }

    private void clearForm() {
        ownerIdField.setText("Auto-Generated (OWN-XXXX)");
        fullNameField.setText("");
        fatherNameField.setText("");
        phoneField.setText("");
        emailField.setText("");
        addressArea.setText("");
        table.clearSelection();
    }
}
