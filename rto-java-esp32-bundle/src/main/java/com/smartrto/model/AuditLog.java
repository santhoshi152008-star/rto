package com.smartrto.model;

import java.sql.Timestamp;

public class AuditLog {
    private int auditId;
    private Integer adminId;
    private String adminUsername;
    private String actionType;
    private String entityType;
    private String entityId;
    private String details;
    private String ipOrTerminal;
    private Timestamp createdAt;

    public int getAuditId() { return auditId; }
    public void setAuditId(int auditId) { this.auditId = auditId; }

    public Integer getAdminId() { return adminId; }
    public void setAdminId(Integer adminId) { this.adminId = adminId; }

    public String getAdminUsername() { return adminUsername; }
    public void setAdminUsername(String adminUsername) { this.adminUsername = adminUsername; }

    public String getActionType() { return actionType; }
    public void setActionType(String actionType) { this.actionType = actionType; }

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public String getEntityId() { return entityId; }
    public void setEntityId(String entityId) { this.entityId = entityId; }

    public String getDetails() { return details; }
    public void setDetails(String details) { this.details = details; }

    public String getIpOrTerminal() { return ipOrTerminal; }
    public void setIpOrTerminal(String ipOrTerminal) { this.ipOrTerminal = ipOrTerminal; }

    public Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
}
