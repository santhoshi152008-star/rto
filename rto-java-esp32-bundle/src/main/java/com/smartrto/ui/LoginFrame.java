package com.smartrto.ui;

import com.smartrto.controller.AuthController;
import com.smartrto.model.Admin;

import javax.swing.BorderFactory;
import javax.swing.JButton;
import javax.swing.JFrame;
import javax.swing.JLabel;
import javax.swing.JOptionPane;
import javax.swing.JPanel;
import javax.swing.JPasswordField;
import javax.swing.JTextField;
import javax.swing.SwingConstants;
import java.awt.BorderLayout;
import java.awt.Color;
import java.awt.Dimension;
import java.awt.GridBagConstraints;
import java.awt.GridBagLayout;
import java.awt.Insets;

public class LoginFrame extends JFrame {

    private final AuthController authController = new AuthController();
    private final JTextField usernameField = new JTextField(20);
    private final JPasswordField passwordField = new JPasswordField(20);

    public LoginFrame() {
        setTitle("Smart RTO Administration Portal — Sign In");
        setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
        setSize(460, 380);
        setLocationRelativeTo(null);
        setResizable(false);

        JPanel root = new JPanel(new BorderLayout());
        root.setBackground(UITheme.BG_CANVAS);

        JPanel header = new JPanel(new BorderLayout());
        header.setBackground(UITheme.NAVY_DARK);
        header.setBorder(BorderFactory.createEmptyBorder(20, 24, 20, 24));
        JLabel title = new JLabel("SMART RTO MANAGEMENT SYSTEM", SwingConstants.LEFT);
        title.setForeground(Color.WHITE);
        title.setFont(UITheme.FONT_TITLE);
        JLabel subtitle = new JLabel("Authorized Personnel Access Only (Test Environment)", SwingConstants.LEFT);
        subtitle.setForeground(new Color(148, 163, 184));
        subtitle.setFont(UITheme.FONT_BODY);
        header.add(title, BorderLayout.NORTH);
        header.add(subtitle, BorderLayout.SOUTH);

        JPanel form = new JPanel(new GridBagLayout());
        form.setBackground(Color.WHITE);
        form.setBorder(BorderFactory.createEmptyBorder(24, 28, 24, 28));
        GridBagConstraints gbc = new GridBagConstraints();
        gbc.insets = new Insets(8, 4, 8, 4);
        gbc.fill = GridBagConstraints.HORIZONTAL;

        gbc.gridx = 0; gbc.gridy = 0;
        form.add(new JLabel("Officer Username:"), gbc);
        gbc.gridx = 1;
        usernameField.setPreferredSize(new Dimension(220, 32));
        form.add(usernameField, gbc);

        gbc.gridx = 0; gbc.gridy = 1;
        form.add(new JLabel("Password:"), gbc);
        gbc.gridx = 1;
        passwordField.setPreferredSize(new Dimension(220, 32));
        form.add(passwordField, gbc);

        JButton loginBtn = UITheme.primaryButton("Sign In to RTO Console");
        loginBtn.addActionListener(e -> handleLogin());
        gbc.gridx = 0; gbc.gridy = 2; gbc.gridwidth = 2;
        gbc.insets = new Insets(16, 4, 4, 4);
        form.add(loginBtn, gbc);

        getRootPane().setDefaultButton(loginBtn);
        root.add(header, BorderLayout.NORTH);
        root.add(form, BorderLayout.CENTER);
        setContentPane(root);
    }

    private void handleLogin() {
        String username = usernameField.getText();
        String password = new String(passwordField.getPassword());
        try {
            Admin admin = authController.login(username, password);
            DashboardFrame dashboard = new DashboardFrame(admin);
            dashboard.setVisible(true);
            dispose();
        } catch (Exception ex) {
            JOptionPane.showMessageDialog(this, ex.getMessage(), "Authentication Failed", JOptionPane.ERROR_MESSAGE);
        }
    }
}
