export type AdminRole = 'SUPER_ADMIN' | 'RTO_OFFICER';

export type VehicleStatus = 'ACTIVE' | 'SUSPENDED' | 'TRANSFERRED';

export type TransferStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type RfidVerificationResult = 'VERIFIED' | 'NOT_FOUND' | 'ERROR';

export interface AdminUser {
  adminId: number;
  username: string;
  fullName: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface OwnerRecord {
  ownerId: string;
  fullName: string;
  fatherName: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleRecord {
  vehicleId: number;
  registrationNumber: string;
  rfidUid: string;
  vehicleType: string;
  manufacturer: string;
  model: string;
  chassisNumber: string;
  engineNumber: string;
  registrationDate: string;
  status: VehicleStatus;
  currentOwnerId: string;
  rtoOfficeCode: string;
  createdByAdminId: number;
  createdAt: string;
}

export interface VehicleWithOwner extends VehicleRecord {
  owner: OwnerRecord;
}

export interface OwnershipTransferRecord {
  transferId: number;
  vehicleId: number;
  registrationNumber: string;
  vehicleLabel: string;
  previousOwnerId: string;
  previousOwnerName: string;
  newOwnerId: string;
  newOwnerName: string;
  requestedByAdminId: number;
  requestedByName: string;
  approvedByAdminId: number | null;
  approvedByName: string | null;
  transferReason: string;
  status: TransferStatus;
  requestedAt: string;
  reviewedAt: string | null;
  remarks: string;
}

export interface RfidLogRecord {
  logId: number;
  rfidUid: string;
  vehicleId: number | null;
  registrationNumber: string | null;
  ownerId: string | null;
  ownerName: string | null;
  verificationResult: RfidVerificationResult;
  hardwarePort: string;
  verifiedByAdminId: number | null;
  scannedAt: string;
}

export interface AuditLogRecord {
  auditId: number;
  adminId: number | null;
  adminUsername: string;
  adminRole: string;
  actionType: string;
  entityType: string;
  entityId: string;
  details: string;
  ipOrTerminal: string;
  createdAt: string;
}

export interface RtoOfficeConfig {
  officeCode: string;
  officeName: string;
  seriesCode: string;
  nextSequence: number;
}

export interface DashboardMetrics {
  totalVehicles: number;
  totalOwners: number;
  activeVehicles: number;
  pendingTransfers: number;
  approvedTransfers: number;
  recentRegistrations: VehicleWithOwner[];
  recentRfidLogs: RfidLogRecord[];
}

export interface DeliverableFile {
  path: string;
  category: 'java' | 'sql' | 'maven' | 'firmware' | 'docs';
  language: 'java' | 'sql' | 'xml' | 'cpp' | 'markdown' | 'properties';
  title: string;
  description: string;
  content: string;
}
