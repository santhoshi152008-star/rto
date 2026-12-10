import type {
  AdminRole,
  AdminUser,
  AuditLogRecord,
  DashboardMetrics,
  DeliverableFile,
  OwnerRecord,
  OwnershipTransferRecord,
  RfidLogRecord,
  RtoOfficeConfig,
  VehicleStatus,
  VehicleWithOwner,
} from '../shared/types';

let inMemoryToken: string | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function setSessionToken(token: string | null): void {
  inMemoryToken = token;
}

export function getSessionToken(): string | null {
  return inMemoryToken;
}

export function setOnUnauthorized(cb: () => void): void {
  onUnauthorizedCallback = cb;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && inMemoryToken) {
    inMemoryToken = null;
    onUnauthorizedCallback?.();
  }

  if (!res.ok) {
    throw new Error((data && data.error) || `Request failed (${res.status})`);
  }
  return data as T;
}

export const rtoApi = {
  login: (username: string, password: string) =>
    request<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  getDashboard: () => request<DashboardMetrics>('/api/rto/dashboard'),

  listOffices: () => request<{ offices: RtoOfficeConfig[] }>('/api/rto/offices'),

  previewNextReg: (code: string) =>
    request<{ nextRegistrationNumber: string }>(`/api/rto/offices/${encodeURIComponent(code)}/next-reg`),

  listOwners: (q = '') =>
    request<{ owners: OwnerRecord[] }>(`/api/rto/owners?q=${encodeURIComponent(q)}`),

  createOwner: (payload: {
    fullName: string;
    fatherName: string;
    phone: string;
    email: string;
    address: string;
  }) =>
    request<{ owner: OwnerRecord }>('/api/rto/owners', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateOwner: (
    ownerId: string,
    payload: {
      fullName: string;
      fatherName: string;
      phone: string;
      email: string;
      address: string;
    }
  ) =>
    request<{ owner: OwnerRecord }>(`/api/rto/owners/${encodeURIComponent(ownerId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteOwner: (ownerId: string) =>
    request<{ ok: boolean }>(`/api/rto/owners/${encodeURIComponent(ownerId)}`, {
      method: 'DELETE',
    }),

  searchVehicles: (q = '', field = 'all') =>
    request<{ vehicles: VehicleWithOwner[] }>(
      `/api/rto/vehicles?q=${encodeURIComponent(q)}&field=${encodeURIComponent(field)}`
    ),

  getVehicleByReg: (regNo: string) =>
    request<{ vehicle: VehicleWithOwner; transferHistory: OwnershipTransferRecord[] }>(
      `/api/rto/vehicles/by-reg/${encodeURIComponent(regNo)}`
    ),

  registerVehicle: (payload: {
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
  }) =>
    request<{ vehicle: VehicleWithOwner }>('/api/rto/vehicles', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateVehicleStatus: (vehicleId: number, status: VehicleStatus) =>
    request<{ vehicle: VehicleWithOwner }>(`/api/rto/vehicles/${vehicleId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  listTransfers: (status = 'ALL') =>
    request<{ transfers: OwnershipTransferRecord[] }>(
      `/api/rto/transfers?status=${encodeURIComponent(status)}`
    ),

  createTransfer: (payload: {
    registrationNumber: string;
    newOwnerId: string;
    transferReason: string;
    remarks?: string;
  }) =>
    request<{ transfer: OwnershipTransferRecord }>('/api/rto/transfers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  approveTransfer: (transferId: number, remarks?: string) =>
    request<{ transfer: OwnershipTransferRecord }>(`/api/rto/transfers/${transferId}/approve`, {
      method: 'POST',
      body: JSON.stringify({ remarks }),
    }),

  rejectTransfer: (transferId: number, remarks: string) =>
    request<{ transfer: OwnershipTransferRecord }>(`/api/rto/transfers/${transferId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ remarks }),
    }),

  verifyRfid: (uid: string, port = 'SIMULATOR-USB0') =>
    request<{
      verified: boolean;
      serialResponse: string;
      lcdLine1: string;
      lcdLine2: string;
      ledState: 'GREEN' | 'RED';
      buzzerActive: boolean;
      vehicle: VehicleWithOwner | null;
      log: RfidLogRecord;
    }>('/api/rto/rfid/verify', {
      method: 'POST',
      body: JSON.stringify({ uid, port }),
    }),

  listRfidLogs: () => request<{ logs: RfidLogRecord[] }>('/api/rto/rfid/logs'),

  listAuditLogs: () => request<{ logs: AuditLogRecord[] }>('/api/rto/audit-logs'),

  listAdmins: () => request<{ admins: AdminUser[] }>('/api/rto/admins'),

  createAdmin: (payload: {
    username: string;
    password: string;
    fullName: string;
    role: AdminRole;
  }) =>
    request<{ admin: AdminUser }>('/api/rto/admins', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleAdmin: (adminId: number) =>
    request<{ admin: AdminUser }>(`/api/rto/admins/${adminId}/toggle`, {
      method: 'PATCH',
    }),

  listDeliverables: () => request<{ files: DeliverableFile[] }>('/api/deliverables'),
};
