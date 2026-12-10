package com.smartrto.service;

import com.smartrto.dao.AuditLogDAO;
import com.smartrto.dao.OwnerDAO;
import com.smartrto.model.Owner;
import com.smartrto.util.SessionManager;
import com.smartrto.util.ValidationUtil;

import java.sql.SQLException;
import java.util.List;

public class OwnerService {

    private final OwnerDAO ownerDAO = new OwnerDAO();
    private final AuditLogDAO auditLogDAO = new AuditLogDAO();

    public Owner registerOwner(String fullName, String fatherName, String phone, String email, String address)
            throws SQLException {
        SessionManager.requireAuthenticated();
        validate(fullName, fatherName, phone, email, address);

        Owner owner = new Owner();
        owner.setFullName(fullName.trim());
        owner.setFatherName(fatherName.trim());
        owner.setPhone(phone.trim());
        owner.setEmail(email.trim());
        owner.setAddress(address.trim());

        Owner created = ownerDAO.insert(owner);
        auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                "OWNER_CREATED", "OWNER", created.getOwnerId(), "Registered owner " + created.getFullName());
        return created;
    }

    public void updateOwner(Owner owner) throws SQLException {
        SessionManager.requireAuthenticated();
        if (!ValidationUtil.isNotBlank(owner.getOwnerId())) {
            throw new IllegalArgumentException("Owner ID is required.");
        }
        validate(owner.getFullName(), owner.getFatherName(), owner.getPhone(), owner.getEmail(), owner.getAddress());
        ownerDAO.update(owner);
        auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                "OWNER_UPDATED", "OWNER", owner.getOwnerId(), "Updated owner " + owner.getFullName());
    }

    public void deleteOwner(String ownerId) throws SQLException {
        SessionManager.requireSuperAdmin();
        if (!ownerDAO.canDeleteOwner(ownerId)) {
            throw new IllegalStateException("Cannot delete owner: referenced by active vehicles or transfer history.");
        }
        boolean deleted = ownerDAO.delete(ownerId);
        if (deleted) {
            auditLogDAO.log(SessionManager.getCurrentAdmin().getAdminId(),
                    "OWNER_DELETED", "OWNER", ownerId, "Deleted owner record");
        }
    }

    public List<Owner> searchOwners(String keyword) throws SQLException {
        SessionManager.requireAuthenticated();
        return ownerDAO.search(keyword);
    }

    private void validate(String fullName, String fatherName, String phone, String email, String address) {
        if (!ValidationUtil.isNotBlank(fullName) || fullName.trim().length() < 2) {
            throw new IllegalArgumentException("Owner full name is mandatory.");
        }
        if (!ValidationUtil.isNotBlank(fatherName) || fatherName.trim().length() < 2) {
            throw new IllegalArgumentException("Father's name is mandatory.");
        }
        if (!ValidationUtil.isValidPhone(phone)) {
            throw new IllegalArgumentException("Valid phone number (7-15 digits) is mandatory.");
        }
        if (!ValidationUtil.isValidEmail(email)) {
            throw new IllegalArgumentException("Valid email address is mandatory.");
        }
        if (!ValidationUtil.isNotBlank(address) || address.trim().length() < 8) {
            throw new IllegalArgumentException("Complete address is mandatory.");
        }
    }
}
