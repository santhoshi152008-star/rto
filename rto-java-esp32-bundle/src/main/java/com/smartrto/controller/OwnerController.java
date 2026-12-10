package com.smartrto.controller;

import com.smartrto.model.Owner;
import com.smartrto.service.OwnerService;

import java.sql.SQLException;
import java.util.List;

public class OwnerController {
    private final OwnerService ownerService = new OwnerService();

    public Owner createOwner(String fullName, String fatherName, String phone, String email, String address) throws SQLException {
        return ownerService.registerOwner(fullName, fatherName, phone, email, address);
    }

    public void updateOwner(Owner owner) throws SQLException {
        ownerService.updateOwner(owner);
    }

    public void deleteOwner(String ownerId) throws SQLException {
        ownerService.deleteOwner(ownerId);
    }

    public List<Owner> searchOwners(String query) throws SQLException {
        return ownerService.searchOwners(query);
    }
}
