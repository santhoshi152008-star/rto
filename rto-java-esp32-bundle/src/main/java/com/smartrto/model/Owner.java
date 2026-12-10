package com.smartrto.model;

import java.sql.Timestamp;

public class Owner {
    private String ownerId;
    private String fullName;
    private String fatherName;
    private String phone;
    private String email;
    private String address;
    private Timestamp createdAt;
    private Timestamp updatedAt;

    public Owner() {}

    public Owner(String ownerId, String fullName, String fatherName, String phone, String email, String address) {
        this.ownerId = ownerId;
        this.fullName = fullName;
        this.fatherName = fatherName;
        this.phone = phone;
        this.email = email;
        this.address = address;
    }

    public String getOwnerId() { return ownerId; }
    public void setOwnerId(String ownerId) { this.ownerId = ownerId; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getFatherName() { return fatherName; }
    public void setFatherName(String fatherName) { this.fatherName = fatherName; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }

    public Timestamp getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }

    @Override
    public String toString() {
        return ownerId + " - " + fullName + " (" + phone + ")";
    }
}
