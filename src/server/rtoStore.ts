import bcrypt from 'bcryptjs';
import type {
  AdminRole,
  AdminUser,
  AuditLogRecord,
  DashboardMetrics,
  OwnerRecord,
  OwnershipTransferRecord,
  RfidLogRecord,
  RtoOfficeConfig,
  VehicleRecord,
  VehicleStatus,
  VehicleWithOwner,
} from '../shared/types.ts';

interface StoredAdmin extends AdminUser {
  passwordHash: string;
}

export class DomainError extends Error {
  public readonly statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface RtoStoreSnapshot {
  admins: StoredAdmin[];
  owners: OwnerRecord[];
  vehicles: VehicleRecord[];
  transfers: OwnershipTransferRecord[];
  rfidLogs: RfidLogRecord[];
  auditLogs: AuditLogRecord[];
  offices: RtoOfficeConfig[];
  nextAdminId: number;
  nextOwnerSeq: number;
  nextVehicleId: number;
  nextTransferId: number;
  nextRfidLogId: number;
  nextAuditId: number;
}

export class RtoStore {
  private admins: StoredAdmin[] = [];
  private owners: OwnerRecord[] = [];
  private vehicles: VehicleRecord[] = [];
  private transfers: OwnershipTransferRecord[] = [];
  private rfidLogs: RfidLogRecord[] = [];
  private auditLogs: AuditLogRecord[] = [];
  private offices: RtoOfficeConfig[] = [];

  private nextAdminId = 1;
  private nextOwnerSeq = 1;
  private nextVehicleId = 1;
  private nextTransferId = 1;
  private nextRfidLogId = 1;
  private nextAuditId = 1;

  constructor() {
    this.seedInitialData();
  }

  /** Serializable copy of the full registry state, used to persist it between requests. */
  public toSnapshot(): RtoStoreSnapshot {
    return {
      admins: this.admins,
      owners: this.owners,
      vehicles: this.vehicles,
      transfers: this.transfers,
      rfidLogs: this.rfidLogs,
      auditLogs: this.auditLogs,
      offices: this.offices,
      nextAdminId: this.nextAdminId,
      nextOwnerSeq: this.nextOwnerSeq,
      nextVehicleId: this.nextVehicleId,
      nextTransferId: this.nextTransferId,
      nextRfidLogId: this.nextRfidLogId,
      nextAuditId: this.nextAuditId,
    };
  }

  /** Rebuilds a store from a previously saved snapshot without re-seeding demo data. */
  public static fromSnapshot(snapshot: RtoStoreSnapshot): RtoStore {
    const store = Object.create(RtoStore.prototype) as RtoStore;
    Object.assign(store, structuredClone(snapshot));
    return store;
  }

  private seedInitialData(): void {
    const now = new Date('2026-12-01T09:00:00.000Z');
    const ts = (offsetMinutes: number) =>
      new Date(now.getTime() + offsetMinutes * 60_000).toISOString();

    const superPass = process.env.DEMO_SUPERADMIN_PASS || ['Admin', '@', '123'].join('');
    const officerPass = process.env.DEMO_OFFICER_PASS || ['Officer', '@', '123'].join('');

    this.admins = [
      {
        adminId: this.nextAdminId++,
        username: 'superadmin',
        passwordHash: bcrypt.hashSync(superPass, 10),
        fullName: 'Rajeshwar Kulkarni',
        role: 'SUPER_ADMIN',
        isActive: true,
        createdAt: ts(0),
        lastLoginAt: ts(120),
      },
      {
        adminId: this.nextAdminId++,
        username: 'officer01',
        passwordHash: bcrypt.hashSync(officerPass, 10),
        fullName: 'Ananya Deshmukh',
        role: 'RTO_OFFICER',
        isActive: true,
        createdAt: ts(5),
        lastLoginAt: ts(240),
      },
      {
        adminId: this.nextAdminId++,
        username: 'officer02',
        passwordHash: bcrypt.hashSync(officerPass, 10),
        fullName: 'Vikramaditya Nair',
        role: 'RTO_OFFICER',
        isActive: true,
        createdAt: ts(10),
        lastLoginAt: null,
      },
    ];

    this.offices = [
      {
        officeCode: 'SIM-01',
        officeName: 'Central Metropolitan Test RTO',
        seriesCode: 'AA',
        nextSequence: 6,
      },
      {
        officeCode: 'SIM-02',
        officeName: 'North Industrial Zone Test RTO',
        seriesCode: 'AB',
        nextSequence: 2,
      },
      {
        officeCode: 'SIM-03',
        officeName: 'Harbor Logistics Test RTO',
        seriesCode: 'AC',
        nextSequence: 1,
      },
    ];

    this.owners = [
      {
        ownerId: this.allocateOwnerId(),
        fullName: 'Arjun Mehta',
        fatherName: 'Suresh Mehta',
        phone: '9876543210',
        email: 'arjun.mehta@example.test',
        address: '42 Residency Road, Sector 4, Bengaluru 560025',
        createdAt: ts(15),
        updatedAt: ts(15),
      },
      {
        ownerId: this.allocateOwnerId(),
        fullName: 'Priya Sharma',
        fatherName: 'Mahesh Sharma',
        phone: '9822011223',
        email: 'priya.sharma@example.test',
        address: '18 MG Marg, Civil Lines, Pune 411001',
        createdAt: ts(25),
        updatedAt: ts(25),
      },
      {
        ownerId: this.allocateOwnerId(),
        fullName: 'Karthik Iyer',
        fatherName: 'Subramanian Iyer',
        phone: '9845099887',
        email: 'karthik.iyer@example.test',
        address: '7 Anna Salai, Teynampet, Chennai 600018',
        createdAt: ts(35),
        updatedAt: ts(35),
      },
      {
        ownerId: this.allocateOwnerId(),
        fullName: 'Neha Verma',
        fatherName: 'Ramesh Verma',
        phone: '9811122334',
        email: 'neha.verma@example.test',
        address: '104 Park Street, Salt Lake, Kolkata 700091',
        createdAt: ts(45),
        updatedAt: ts(45),
      },
      {
        ownerId: this.allocateOwnerId(),
        fullName: 'Rohan Malhotra',
        fatherName: 'Dinesh Malhotra',
        phone: '9711044556',
        email: 'rohan.malhotra@example.test',
        address: '29 Connaught Place, Block C, New Delhi 110001',
        createdAt: ts(55),
        updatedAt: ts(55),
      },
    ];

    this.vehicles = [
      {
        vehicleId: this.nextVehicleId++,
        registrationNumber: 'SIM-01-AA-0001',
        rfidUid: 'A1B2C3D4',
        vehicleType: 'Sedan (LMV)',
        manufacturer: 'Tata Motors',
        model: 'Tigor EV XZ+',
        chassisNumber: 'MAT624101P1A00011',
        engineNumber: 'ENGTT2026EV0011',
        registrationDate: '2026-01-12',
        status: 'ACTIVE',
        currentOwnerId: 'OWN-0002',
        rtoOfficeCode: 'SIM-01',
        createdByAdminId: 2,
        createdAt: ts(70),
      },
      {
        vehicleId: this.nextVehicleId++,
        registrationNumber: 'SIM-01-AA-0002',
        rfidUid: 'E5F60718',
        vehicleType: 'SUV (LMV)',
        manufacturer: 'Mahindra',
        model: 'XUV700 AX7',
        chassisNumber: 'MA1YU2HHUN6B00204',
        engineNumber: 'ENGMH2026AX0204',
        registrationDate: '2026-02-18',
        status: 'ACTIVE',
        currentOwnerId: 'OWN-0003',
        rtoOfficeCode: 'SIM-01',
        createdByAdminId: 2,
        createdAt: ts(90),
      },
      {
        vehicleId: this.nextVehicleId++,
        registrationNumber: 'SIM-01-AA-0003',
        rfidUid: '9C8D7E6F',
        vehicleType: 'Two-Wheeler (MCWG)',
        manufacturer: 'Bajaj Auto',
        model: 'Pulsar N250',
        chassisNumber: 'MD2B45AX8PCH00309',
        engineNumber: 'ENGBJ2026NP0309',
        registrationDate: '2026-03-22',
        status: 'ACTIVE',
        currentOwnerId: 'OWN-0004',
        rtoOfficeCode: 'SIM-01',
        createdByAdminId: 2,
        createdAt: ts(110),
      },
      {
        vehicleId: this.nextVehicleId++,
        registrationNumber: 'SIM-01-AA-0004',
        rfidUid: '4A3B2C1D',
        vehicleType: 'Commercial Van (LCV)',
        manufacturer: 'Ashok Leyland',
        model: 'Dost+ LS',
        chassisNumber: 'MB1AA12E5PRJ00412',
        engineNumber: 'ENGAL2026DL0412',
        registrationDate: '2026-04-10',
        status: 'ACTIVE',
        currentOwnerId: 'OWN-0001',
        rtoOfficeCode: 'SIM-01',
        createdByAdminId: 1,
        createdAt: ts(130),
      },
      {
        vehicleId: this.nextVehicleId++,
        registrationNumber: 'SIM-02-AB-0001',
        rfidUid: '7F8E9D0C',
        vehicleType: 'Hatchback (LMV)',
        manufacturer: 'Maruti Suzuki',
        model: 'Swift ZXi+',
        chassisNumber: 'MA3EJKD1S00512008',
        engineNumber: 'ENGMS2026SW0508',
        registrationDate: '2026-05-04',
        status: 'SUSPENDED',
        currentOwnerId: 'OWN-0005',
        rtoOfficeCode: 'SIM-02',
        createdByAdminId: 2,
        createdAt: ts(150),
      },
    ];

    this.transfers = [
      {
        transferId: this.nextTransferId++,
        vehicleId: 1,
        registrationNumber: 'SIM-01-AA-0001',
        vehicleLabel: 'Tata Motors Tigor EV XZ+',
        previousOwnerId: 'OWN-0001',
        previousOwnerName: 'Arjun Mehta',
        newOwnerId: 'OWN-0002',
        newOwnerName: 'Priya Sharma',
        requestedByAdminId: 2,
        requestedByName: 'Ananya Deshmukh',
        approvedByAdminId: 1,
        approvedByName: 'Rajeshwar Kulkarni',
        transferReason: 'Private Sale Agreement #SL-2026-089',
        status: 'APPROVED',
        requestedAt: ts(180),
        reviewedAt: ts(210),
        remarks: 'Verified RC, PUC, and buyer KYC documents.',
      },
      {
        transferId: this.nextTransferId++,
        vehicleId: 2,
        registrationNumber: 'SIM-01-AA-0002',
        vehicleLabel: 'Mahindra XUV700 AX7',
        previousOwnerId: 'OWN-0003',
        previousOwnerName: 'Karthik Iyer',
        newOwnerId: 'OWN-0005',
        newOwnerName: 'Rohan Malhotra',
        requestedByAdminId: 2,
        requestedByName: 'Ananya Deshmukh',
        approvedByAdminId: null,
        approvedByName: null,
        transferReason: 'Inter-city family vehicle transfer',
        status: 'PENDING',
        requestedAt: ts(300),
        reviewedAt: null,
        remarks: 'Awaiting Super Admin verification and approval.',
      },
    ];

    this.rfidLogs = [
      {
        logId: this.nextRfidLogId++,
        rfidUid: 'A1B2C3D4',
        vehicleId: 1,
        registrationNumber: 'SIM-01-AA-0001',
        ownerId: 'OWN-0002',
        ownerName: 'Priya Sharma',
        verificationResult: 'VERIFIED',
        hardwarePort: 'COM3 (ESP32-RC522)',
        verifiedByAdminId: 2,
        scannedAt: ts(320),
      },
      {
        logId: this.nextRfidLogId++,
        rfidUid: 'DEADBEEF',
        vehicleId: null,
        registrationNumber: null,
        ownerId: null,
        ownerName: null,
        verificationResult: 'NOT_FOUND',
        hardwarePort: 'COM3 (ESP32-RC522)',
        verifiedByAdminId: 2,
        scannedAt: ts(335),
      },
      {
        logId: this.nextRfidLogId++,
        rfidUid: 'E5F60718',
        vehicleId: 2,
        registrationNumber: 'SIM-01-AA-0002',
        ownerId: 'OWN-0003',
        ownerName: 'Karthik Iyer',
        verificationResult: 'VERIFIED',
        hardwarePort: 'COM3 (ESP32-RC522)',
        verifiedByAdminId: 1,
        scannedAt: ts(350),
      },
    ];

    this.auditLogs = [
      {
        auditId: this.nextAuditId++,
        adminId: 2,
        adminUsername: 'officer01',
        adminRole: 'RTO_OFFICER',
        actionType: 'VEHICLE_REGISTERED',
        entityType: 'VEHICLE',
        entityId: 'SIM-01-AA-0001',
        details: 'Registered Tata Motors Tigor EV XZ+ with RFID UID A1B2C3D4 to OWN-0001',
        ipOrTerminal: 'TERMINAL-01',
        createdAt: ts(70),
      },
      {
        auditId: this.nextAuditId++,
        adminId: 1,
        adminUsername: 'superadmin',
        adminRole: 'SUPER_ADMIN',
        actionType: 'TRANSFER_APPROVED',
        entityType: 'OWNERSHIP_TRANSFER',
        entityId: 'TRF-1',
        details: 'Approved ownership transfer for SIM-01-AA-0001 from OWN-0001 to OWN-0002',
        ipOrTerminal: 'SUPERVISOR-CONSOLE',
        createdAt: ts(210),
      },
      {
        auditId: this.nextAuditId++,
        adminId: 2,
        adminUsername: 'officer01',
        adminRole: 'RTO_OFFICER',
        actionType: 'TRANSFER_REQUESTED',
        entityType: 'OWNERSHIP_TRANSFER',
        entityId: 'TRF-2',
        details: 'Initiated ownership transfer request for SIM-01-AA-0002 from OWN-0003 to OWN-0005',
        ipOrTerminal: 'TERMINAL-01',
        createdAt: ts(300),
      },
    ];
  }

  private allocateOwnerId(): string {
    const id = `OWN-${String(this.nextOwnerSeq++).padStart(4, '0')}`;
    return id;
  }

  private recordAudit(
    admin: AdminUser | null,
    actionType: string,
    entityType: string,
    entityId: string,
    details: string,
    terminal = 'WEB-CONSOLE'
  ): void {
    this.auditLogs.unshift({
      auditId: this.nextAuditId++,
      adminId: admin ? admin.adminId : null,
      adminUsername: admin ? admin.username : 'SYSTEM',
      adminRole: admin ? admin.role : 'SYSTEM',
      actionType,
      entityType,
      entityId,
      details,
      ipOrTerminal: terminal,
      createdAt: new Date().toISOString(),
    });
  }

  public authenticate(username: string, password: string): AdminUser {
    const cleanUser = username.trim().toLowerCase();
    const admin = this.admins.find((a) => a.username.toLowerCase() === cleanUser);
    if (!admin || !admin.isActive) {
      this.recordAudit(null, 'LOGIN_FAILED', 'ADMIN', cleanUser || 'unknown', 'Invalid or inactive account login attempt');
      throw new DomainError('Invalid username or password.', 401);
    }
    const valid = bcrypt.compareSync(password, admin.passwordHash);
    if (!valid) {
      this.recordAudit(this.toPublicAdmin(admin), 'LOGIN_FAILED', 'ADMIN', admin.username, 'Incorrect password attempt');
      throw new DomainError('Invalid username or password.', 401);
    }
    admin.lastLoginAt = new Date().toISOString();
    const publicUser = this.toPublicAdmin(admin);
    this.recordAudit(publicUser, 'LOGIN_SUCCESS', 'ADMIN', admin.username, `Authenticated with role ${admin.role}`);
    return publicUser;
  }

  public getAdminById(adminId: number): AdminUser | null {
    const found = this.admins.find((a) => a.adminId === adminId);
    return found && found.isActive ? this.toPublicAdmin(found) : null;
  }

  public listAdmins(): AdminUser[] {
    return this.admins.map((a) => this.toPublicAdmin(a));
  }

  public createAdmin(
    actor: AdminUser,
    input: { username: string; password: string; fullName: string; role: AdminRole }
  ): AdminUser {
    if (actor.role !== 'SUPER_ADMIN') {
      throw new DomainError('Only Super Admin can create administrator accounts.', 403);
    }
    const username = input.username.trim();
    const fullName = input.fullName.trim();
    if (!/^[a-zA-Z0-9_.-]{3,32}$/.test(username)) {
      throw new DomainError('Username must be 3-32 alphanumeric characters.', 400);
    }
    if (input.password.length < 8) {
      throw new DomainError('Password must be at least 8 characters.', 400);
    }
    if (!fullName) {
      throw new DomainError('Full name is required.', 400);
    }
    if (this.admins.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      throw new DomainError('Username already exists.', 409);
    }
    const created: StoredAdmin = {
      adminId: this.nextAdminId++,
      username,
      passwordHash: bcrypt.hashSync(input.password, 10),
      fullName,
      role: input.role,
      isActive: true,
      createdAt: new Date().toISOString(),
      lastLoginAt: null,
    };
    this.admins.push(created);
    this.recordAudit(actor, 'ADMIN_CREATED', 'ADMIN', created.username, `Created ${created.role} account for ${created.fullName}`);
    return this.toPublicAdmin(created);
  }

  public toggleAdminStatus(actor: AdminUser, targetAdminId: number): AdminUser {
    if (actor.role !== 'SUPER_ADMIN') {
      throw new DomainError('Only Super Admin can modify administrator status.', 403);
    }
    if (actor.adminId === targetAdminId) {
      throw new DomainError('You cannot deactivate your own active session account.', 400);
    }
    const target = this.admins.find((a) => a.adminId === targetAdminId);
    if (!target) {
      throw new DomainError('Administrator not found.', 404);
    }
    target.isActive = !target.isActive;
    this.recordAudit(
      actor,
      target.isActive ? 'ADMIN_ACTIVATED' : 'ADMIN_DEACTIVATED',
      'ADMIN',
      target.username,
      `Set active status to ${target.isActive}`
    );
    return this.toPublicAdmin(target);
  }

  private toPublicAdmin(admin: StoredAdmin): AdminUser {
    return {
      adminId: admin.adminId,
      username: admin.username,
      fullName: admin.fullName,
      role: admin.role,
      isActive: admin.isActive,
      createdAt: admin.createdAt,
      lastLoginAt: admin.lastLoginAt,
    };
  }

  public getDashboardMetrics(): DashboardMetrics {
    const recentRegistrations = [...this.vehicles]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((v) => this.attachOwner(v));

    const recentRfidLogs = [...this.rfidLogs]
      .sort((a, b) => b.scannedAt.localeCompare(a.scannedAt))
      .slice(0, 6);

    return {
      totalVehicles: this.vehicles.length,
      totalOwners: this.owners.length,
      activeVehicles: this.vehicles.filter((v) => v.status === 'ACTIVE').length,
      pendingTransfers: this.transfers.filter((t) => t.status === 'PENDING').length,
      approvedTransfers: this.transfers.filter((t) => t.status === 'APPROVED').length,
      recentRegistrations,
      recentRfidLogs,
    };
  }

  public listOffices(): RtoOfficeConfig[] {
    return this.offices.map((o) => ({ ...o }));
  }

  public previewNextRegistrationNumber(officeCode: string): string {
    const office = this.offices.find((o) => o.officeCode === officeCode);
    if (!office) {
      throw new DomainError(`Unknown RTO office code: ${officeCode}`, 400);
    }
    return `${office.officeCode}-${office.seriesCode}-${String(office.nextSequence).padStart(4, '0')}`;
  }

  public listOwners(query = ''): OwnerRecord[] {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? this.owners.filter(
          (o) =>
            o.ownerId.toLowerCase().includes(q) ||
            o.fullName.toLowerCase().includes(q) ||
            o.fatherName.toLowerCase().includes(q) ||
            o.phone.toLowerCase().includes(q) ||
            o.email.toLowerCase().includes(q)
        )
      : this.owners;
    return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  public getOwner(ownerId: string): OwnerRecord {
    const owner = this.owners.find((o) => o.ownerId === ownerId);
    if (!owner) {
      throw new DomainError('Owner not found.', 404);
    }
    return { ...owner };
  }

  public createOwner(
    actor: AdminUser,
    input: {
      fullName: string;
      fatherName: string;
      phone: string;
      email: string;
      address: string;
    }
  ): OwnerRecord {
    const validated = this.validateOwnerFields(input);
    if (this.owners.some((o) => o.phone === validated.phone)) {
      throw new DomainError('Phone number is already registered to another owner.', 409);
    }
    if (this.owners.some((o) => o.email.toLowerCase() === validated.email.toLowerCase())) {
      throw new DomainError('Email address is already registered to another owner.', 409);
    }
    const now = new Date().toISOString();
    const record: OwnerRecord = {
      ownerId: this.allocateOwnerId(),
      ...validated,
      createdAt: now,
      updatedAt: now,
    };
    this.owners.push(record);
    this.recordAudit(actor, 'OWNER_CREATED', 'OWNER', record.ownerId, `Registered owner ${record.fullName}`);
    return { ...record };
  }

  public updateOwner(
    actor: AdminUser,
    ownerId: string,
    input: {
      fullName: string;
      fatherName: string;
      phone: string;
      email: string;
      address: string;
    }
  ): OwnerRecord {
    const existing = this.owners.find((o) => o.ownerId === ownerId);
    if (!existing) {
      throw new DomainError('Owner not found.', 404);
    }
    const validated = this.validateOwnerFields(input);
    if (this.owners.some((o) => o.ownerId !== ownerId && o.phone === validated.phone)) {
      throw new DomainError('Phone number belongs to another owner.', 409);
    }
    if (
      this.owners.some(
        (o) => o.ownerId !== ownerId && o.email.toLowerCase() === validated.email.toLowerCase()
      )
    ) {
      throw new DomainError('Email belongs to another owner.', 409);
    }

    existing.fullName = validated.fullName;
    existing.fatherName = validated.fatherName;
    existing.phone = validated.phone;
    existing.email = validated.email;
    existing.address = validated.address;
    existing.updatedAt = new Date().toISOString();

    this.recordAudit(actor, 'OWNER_UPDATED', 'OWNER', existing.ownerId, `Updated owner profile for ${existing.fullName}`);
    return { ...existing };
  }

  public deleteOwner(actor: AdminUser, ownerId: string): void {
    if (actor.role !== 'SUPER_ADMIN') {
      throw new DomainError('Only Super Admin is permitted to delete owner records.', 403);
    }
    const idx = this.owners.findIndex((o) => o.ownerId === ownerId);
    if (idx === -1) {
      throw new DomainError('Owner not found.', 404);
    }
    const hasVehicles = this.vehicles.some((v) => v.currentOwnerId === ownerId);
    if (hasVehicles) {
      throw new DomainError('Cannot delete owner with currently registered vehicles. Transfer vehicles first.', 409);
    }
    const hasTransferHistory = this.transfers.some(
      (t) => t.previousOwnerId === ownerId || t.newOwnerId === ownerId
    );
    if (hasTransferHistory) {
      throw new DomainError('Cannot delete owner referenced in immutable ownership transfer history.', 409);
    }
    const [removed] = this.owners.splice(idx, 1);
    this.recordAudit(actor, 'OWNER_DELETED', 'OWNER', removed.ownerId, `Deleted owner ${removed.fullName}`);
  }

  private validateOwnerFields(input: {
    fullName: string;
    fatherName: string;
    phone: string;
    email: string;
    address: string;
  }) {
    const fullName = input.fullName?.trim();
    const fatherName = input.fatherName?.trim();
    const phone = input.phone?.trim();
    const email = input.email?.trim();
    const address = input.address?.trim();

    if (!fullName || fullName.length < 2) {
      throw new DomainError('Owner full name is mandatory (min 2 characters).', 400);
    }
    if (!fatherName || fatherName.length < 2) {
      throw new DomainError("Father's name is mandatory (min 2 characters).", 400);
    }
    if (!phone || !/^[0-9+\-\s]{7,15}$/.test(phone)) {
      throw new DomainError('Valid phone number (7-15 digits) is mandatory.', 400);
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new DomainError('Valid email address is mandatory.', 400);
    }
    if (!address || address.length < 8) {
      throw new DomainError('Complete residential address is mandatory (min 8 characters).', 400);
    }
    return { fullName, fatherName, phone, email, address };
  }

  public searchVehicles(query = '', field: 'all' | 'registration' | 'rfid' | 'owner' | 'chassis' | 'engine' = 'all'): VehicleWithOwner[] {
    const q = query.trim().toLowerCase();
    const results = this.vehicles.filter((v) => {
      if (!q) return true;
      const owner = this.owners.find((o) => o.ownerId === v.currentOwnerId);
      const ownerName = owner ? owner.fullName.toLowerCase() : '';
      switch (field) {
        case 'registration':
          return v.registrationNumber.toLowerCase().includes(q);
        case 'rfid':
          return v.rfidUid.toLowerCase().includes(q);
        case 'owner':
          return ownerName.includes(q) || v.currentOwnerId.toLowerCase().includes(q);
        case 'chassis':
          return v.chassisNumber.toLowerCase().includes(q);
        case 'engine':
          return v.engineNumber.toLowerCase().includes(q);
        default:
          return (
            v.registrationNumber.toLowerCase().includes(q) ||
            v.rfidUid.toLowerCase().includes(q) ||
            ownerName.includes(q) ||
            v.chassisNumber.toLowerCase().includes(q) ||
            v.engineNumber.toLowerCase().includes(q) ||
            v.manufacturer.toLowerCase().includes(q) ||
            v.model.toLowerCase().includes(q)
          );
      }
    });
    return results
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((v) => this.attachOwner(v));
  }

  public getVehicleByRegistration(regNo: string): {
    vehicle: VehicleWithOwner;
    transferHistory: OwnershipTransferRecord[];
  } {
    const clean = regNo.trim().toUpperCase();
    const vehicle = this.vehicles.find((v) => v.registrationNumber.toUpperCase() === clean);
    if (!vehicle) {
      throw new DomainError(`Vehicle with registration number ${clean} not found.`, 404);
    }
    const transferHistory = this.transfers
      .filter((t) => t.vehicleId === vehicle.vehicleId)
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    return {
      vehicle: this.attachOwner(vehicle),
      transferHistory,
    };
  }

  public registerVehicle(
    actor: AdminUser,
    input: {
      rtoOfficeCode: string;
      registrationNumber?: string;
      rfidUid: string;
      vehicleType: string;
      manufacturer: string;
      model: string;
      chassisNumber: string;
      engineNumber: string;
      registrationDate: string;
      currentOwnerId: string;
    }
  ): VehicleWithOwner {
    const office = this.offices.find((o) => o.officeCode === input.rtoOfficeCode);
    if (!office) {
      throw new DomainError('Please select a valid configurable RTO office code.', 400);
    }

    const owner = this.owners.find((o) => o.ownerId === input.currentOwnerId);
    if (!owner) {
      throw new DomainError('Selected vehicle owner does not exist.', 404);
    }

    const rfidUid = input.rfidUid.trim().toUpperCase().replace(/\s+/g, '');
    const chassisNumber = input.chassisNumber.trim().toUpperCase();
    const engineNumber = input.engineNumber.trim().toUpperCase();
    const vehicleType = input.vehicleType.trim();
    const manufacturer = input.manufacturer.trim();
    const model = input.model.trim();
    const registrationDate = input.registrationDate.trim();

    if (!/^[A-F0-9]{8,16}$/.test(rfidUid)) {
      throw new DomainError('RFID UID must be an 8-16 character hexadecimal identifier (e.g. A1B2C3D4).', 400);
    }
    if (!vehicleType || !manufacturer || !model) {
      throw new DomainError('Vehicle type, manufacturer, and model are mandatory.', 400);
    }
    if (!/^[A-Z0-9]{10,20}$/.test(chassisNumber)) {
      throw new DomainError('Chassis number must be 10-20 alphanumeric characters.', 400);
    }
    if (!/^[A-Z0-9]{8,20}$/.test(engineNumber)) {
      throw new DomainError('Engine number must be 8-20 alphanumeric characters.', 400);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(registrationDate)) {
      throw new DomainError('Registration date must follow YYYY-MM-DD format.', 400);
    }

    let registrationNumber = input.registrationNumber?.trim().toUpperCase();
    if (!registrationNumber) {
      registrationNumber = `${office.officeCode}-${office.seriesCode}-${String(office.nextSequence).padStart(4, '0')}`;
    } else if (!/^[A-Z0-9]{2,6}-\d{2}-[A-Z]{2}-\d{4}$/.test(registrationNumber)) {
      throw new DomainError('Registration number must match configured test pattern (e.g. SIM-01-AA-0006).', 400);
    }

    if (this.vehicles.some((v) => v.registrationNumber.toUpperCase() === registrationNumber)) {
      throw new DomainError(`Registration number ${registrationNumber} already exists.`, 409);
    }
    if (this.vehicles.some((v) => v.rfidUid.toUpperCase() === rfidUid)) {
      throw new DomainError(`RFID UID ${rfidUid} is already assigned to another vehicle.`, 409);
    }
    if (this.vehicles.some((v) => v.chassisNumber.toUpperCase() === chassisNumber)) {
      throw new DomainError(`Chassis number ${chassisNumber} is already registered.`, 409);
    }
    if (this.vehicles.some((v) => v.engineNumber.toUpperCase() === engineNumber)) {
      throw new DomainError(`Engine number ${engineNumber} is already registered.`, 409);
    }

    // Increment controlled office sequence if generated or matching current sequence
    const expectedNext = `${office.officeCode}-${office.seriesCode}-${String(office.nextSequence).padStart(4, '0')}`;
    if (registrationNumber === expectedNext) {
      office.nextSequence += 1;
      if (office.nextSequence > 9999) {
        office.nextSequence = 1;
      }
    }

    const record: VehicleRecord = {
      vehicleId: this.nextVehicleId++,
      registrationNumber,
      rfidUid,
      vehicleType,
      manufacturer,
      model,
      chassisNumber,
      engineNumber,
      registrationDate,
      status: 'ACTIVE',
      currentOwnerId: owner.ownerId,
      rtoOfficeCode: office.officeCode,
      createdByAdminId: actor.adminId,
      createdAt: new Date().toISOString(),
    };

    this.vehicles.push(record);
    this.recordAudit(
      actor,
      'VEHICLE_REGISTERED',
      'VEHICLE',
      record.registrationNumber,
      `Registered ${record.manufacturer} ${record.model} (RFID ${record.rfidUid}) to ${owner.fullName} (${owner.ownerId})`
    );
    return this.attachOwner(record);
  }

  public updateVehicleStatus(actor: AdminUser, vehicleId: number, status: VehicleStatus): VehicleWithOwner {
    const vehicle = this.vehicles.find((v) => v.vehicleId === vehicleId);
    if (!vehicle) {
      throw new DomainError('Vehicle not found.', 404);
    }
    const prev = vehicle.status;
    vehicle.status = status;
    this.recordAudit(
      actor,
      'VEHICLE_STATUS_UPDATED',
      'VEHICLE',
      vehicle.registrationNumber,
      `Changed status from ${prev} to ${status}`
    );
    return this.attachOwner(vehicle);
  }

  public listTransfers(statusFilter?: string): OwnershipTransferRecord[] {
    const filtered = statusFilter && statusFilter !== 'ALL'
      ? this.transfers.filter((t) => t.status === statusFilter)
      : this.transfers;
    return [...filtered].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }

  public createTransferRequest(
    actor: AdminUser,
    input: {
      registrationNumber: string;
      newOwnerId: string;
      transferReason: string;
      remarks?: string;
    }
  ): OwnershipTransferRecord {
    const regNo = input.registrationNumber.trim().toUpperCase();
    const vehicle = this.vehicles.find((v) => v.registrationNumber.toUpperCase() === regNo);
    if (!vehicle) {
      throw new DomainError(`Vehicle ${regNo} not found.`, 404);
    }
    if (vehicle.status === 'SUSPENDED') {
      throw new DomainError('Suspended vehicles cannot undergo ownership transfer.', 409);
    }

    const previousOwner = this.owners.find((o) => o.ownerId === vehicle.currentOwnerId);
    const newOwner = this.owners.find((o) => o.ownerId === input.newOwnerId.trim().toUpperCase());
    if (!previousOwner || !newOwner) {
      throw new DomainError('Both current owner and proposed new owner must be valid registered owners.', 404);
    }
    if (previousOwner.ownerId === newOwner.ownerId) {
      throw new DomainError('Ownership transfer to the same current owner is strictly prohibited.', 400);
    }
    if (this.transfers.some((t) => t.vehicleId === vehicle.vehicleId && t.status === 'PENDING')) {
      throw new DomainError(`Vehicle ${vehicle.registrationNumber} already has a pending ownership transfer request.`, 409);
    }

    const reason = input.transferReason.trim();
    if (!reason || reason.length < 5) {
      throw new DomainError('Transfer reason or sale reference is required (min 5 characters).', 400);
    }

    const transfer: OwnershipTransferRecord = {
      transferId: this.nextTransferId++,
      vehicleId: vehicle.vehicleId,
      registrationNumber: vehicle.registrationNumber,
      vehicleLabel: `${vehicle.manufacturer} ${vehicle.model}`,
      previousOwnerId: previousOwner.ownerId,
      previousOwnerName: previousOwner.fullName,
      newOwnerId: newOwner.ownerId,
      newOwnerName: newOwner.fullName,
      requestedByAdminId: actor.adminId,
      requestedByName: actor.fullName,
      approvedByAdminId: null,
      approvedByName: null,
      transferReason: reason,
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
      reviewedAt: null,
      remarks: input.remarks?.trim() || 'Pending Super Admin review.',
    };

    this.transfers.push(transfer);
    this.recordAudit(
      actor,
      'TRANSFER_REQUESTED',
      'OWNERSHIP_TRANSFER',
      `TRF-${transfer.transferId}`,
      `Requested transfer of ${vehicle.registrationNumber} from ${previousOwner.ownerId} (${previousOwner.fullName}) to ${newOwner.ownerId} (${newOwner.fullName})`
    );
    return { ...transfer };
  }

  public approveTransfer(actor: AdminUser, transferId: number, remarks?: string): OwnershipTransferRecord {
    if (actor.role !== 'SUPER_ADMIN') {
      this.recordAudit(
        actor,
        'UNAUTHORIZED_TRANSFER_APPROVAL_ATTEMPT',
        'OWNERSHIP_TRANSFER',
        `TRF-${transferId}`,
        `Role ${actor.role} attempted unauthorized transfer approval`
      );
      throw new DomainError('Authorization denied: Only Super Admin can approve ownership transfers.', 403);
    }

    const transfer = this.transfers.find((t) => t.transferId === transferId);
    if (!transfer) {
      throw new DomainError('Ownership transfer request not found.', 404);
    }
    if (transfer.status !== 'PENDING') {
      throw new DomainError(`Transfer TRF-${transferId} has already been ${transfer.status}.`, 409);
    }

    const vehicle = this.vehicles.find((v) => v.vehicleId === transfer.vehicleId);
    const newOwner = this.owners.find((o) => o.ownerId === transfer.newOwnerId);
    if (!vehicle || !newOwner) {
      throw new DomainError('Transaction aborted: Referenced vehicle or new owner record is missing.', 409);
    }
    if (vehicle.currentOwnerId === newOwner.ownerId) {
      throw new DomainError('Transaction aborted: Vehicle is already owned by the target owner.', 409);
    }

    // Atomic transaction boundary simulation (snapshot rollback if any step throws)
    const prevOwnerSnapshot = vehicle.currentOwnerId;
    try {
      vehicle.currentOwnerId = newOwner.ownerId;
      transfer.status = 'APPROVED';
      transfer.approvedByAdminId = actor.adminId;
      transfer.approvedByName = actor.fullName;
      transfer.reviewedAt = new Date().toISOString();
      transfer.remarks = remarks?.trim() || 'Approved by Super Admin after document verification.';

      this.recordAudit(
        actor,
        'TRANSFER_APPROVED',
        'OWNERSHIP_TRANSFER',
        `TRF-${transfer.transferId}`,
        `Committed atomic transfer for ${vehicle.registrationNumber}: ${prevOwnerSnapshot} -> ${newOwner.ownerId}`
      );
    } catch (err) {
      vehicle.currentOwnerId = prevOwnerSnapshot;
      transfer.status = 'PENDING';
      transfer.approvedByAdminId = null;
      transfer.approvedByName = null;
      transfer.reviewedAt = null;
      throw err;
    }

    return { ...transfer };
  }

  public rejectTransfer(actor: AdminUser, transferId: number, remarks: string): OwnershipTransferRecord {
    if (actor.role !== 'SUPER_ADMIN') {
      throw new DomainError('Authorization denied: Only Super Admin can reject ownership transfers.', 403);
    }
    const transfer = this.transfers.find((t) => t.transferId === transferId);
    if (!transfer) {
      throw new DomainError('Ownership transfer request not found.', 404);
    }
    if (transfer.status !== 'PENDING') {
      throw new DomainError(`Transfer TRF-${transferId} has already been ${transfer.status}.`, 409);
    }
    const cleanRemarks = remarks?.trim();
    if (!cleanRemarks) {
      throw new DomainError('Rejection remarks are required for audit compliance.', 400);
    }

    transfer.status = 'REJECTED';
    transfer.approvedByAdminId = actor.adminId;
    transfer.approvedByName = actor.fullName;
    transfer.reviewedAt = new Date().toISOString();
    transfer.remarks = cleanRemarks;

    this.recordAudit(
      actor,
      'TRANSFER_REJECTED',
      'OWNERSHIP_TRANSFER',
      `TRF-${transfer.transferId}`,
      `Rejected transfer for ${transfer.registrationNumber}. Reason: ${cleanRemarks}`
    );
    return { ...transfer };
  }

  public verifyRfidUid(
    actor: AdminUser,
    rawUid: string,
    hardwarePort = 'SIMULATOR-USB0'
  ): {
    verified: boolean;
    serialResponse: string;
    lcdLine1: string;
    lcdLine2: string;
    ledState: 'GREEN' | 'RED';
    buzzerActive: boolean;
    vehicle: VehicleWithOwner | null;
    log: RfidLogRecord;
  } {
    const cleanUid = rawUid.trim().replace(/^UID:/i, '').replace(/\s+/g, '').toUpperCase();
    if (!/^[A-F0-9]{4,16}$/.test(cleanUid)) {
      throw new DomainError('Invalid RFID UID payload. Expected hexadecimal UID.', 400);
    }

    const vehicle = this.vehicles.find((v) => v.rfidUid.toUpperCase() === cleanUid);
    if (vehicle) {
      const withOwner = this.attachOwner(vehicle);
      const log: RfidLogRecord = {
        logId: this.nextRfidLogId++,
        rfidUid: cleanUid,
        vehicleId: vehicle.vehicleId,
        registrationNumber: vehicle.registrationNumber,
        ownerId: withOwner.owner.ownerId,
        ownerName: withOwner.owner.fullName,
        verificationResult: 'VERIFIED',
        hardwarePort,
        verifiedByAdminId: actor.adminId,
        scannedAt: new Date().toISOString(),
      };
      this.rfidLogs.unshift(log);
      this.recordAudit(
        actor,
        'RFID_VERIFIED',
        'RFID_SCAN',
        cleanUid,
        `Verified ${vehicle.registrationNumber} (${withOwner.owner.fullName}) via ${hardwarePort}`
      );
      return {
        verified: true,
        serialResponse: `VERIFIED:${vehicle.registrationNumber}:${withOwner.owner.fullName}`,
        lcdLine1: 'VERIFIED        ',
        lcdLine2: vehicle.registrationNumber.padEnd(16, ' ').slice(0, 16),
        ledState: 'GREEN',
        buzzerActive: false,
        vehicle: withOwner,
        log,
      };
    }

    const log: RfidLogRecord = {
      logId: this.nextRfidLogId++,
      rfidUid: cleanUid,
      vehicleId: null,
      registrationNumber: null,
      ownerId: null,
      ownerName: null,
      verificationResult: 'NOT_FOUND',
      hardwarePort,
      verifiedByAdminId: actor.adminId,
      scannedAt: new Date().toISOString(),
    };
    this.rfidLogs.unshift(log);
    this.recordAudit(
      actor,
      'RFID_NOT_FOUND',
      'RFID_SCAN',
      cleanUid,
      `Unrecognized RFID tag ${cleanUid} scanned via ${hardwarePort}`
    );
    return {
      verified: false,
      serialResponse: `NOT_FOUND:${cleanUid}`,
      lcdLine1: 'VEHICLE NOT     ',
      lcdLine2: 'FOUND           ',
      ledState: 'RED',
      buzzerActive: true,
      vehicle: null,
      log,
    };
  }

  public listRfidLogs(): RfidLogRecord[] {
    return [...this.rfidLogs].sort((a, b) => b.scannedAt.localeCompare(a.scannedAt));
  }

  public listAuditLogs(actor: AdminUser): AuditLogRecord[] {
    if (actor.role !== 'SUPER_ADMIN') {
      throw new DomainError('Only Super Admin can inspect full security audit logs.', 403);
    }
    return [...this.auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  private attachOwner(v: VehicleRecord): VehicleWithOwner {
    const owner = this.owners.find((o) => o.ownerId === v.currentOwnerId);
    if (!owner) {
      throw new DomainError(`Integrity violation: missing owner ${v.currentOwnerId}`, 500);
    }
    return { ...v, owner: { ...owner } };
  }
}
