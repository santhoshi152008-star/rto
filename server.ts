import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { buildDeliverablesZip, listDeliverableFiles } from './src/server/deliverablesService.ts';
import { DomainError, RtoStore } from './src/server/rtoStore.ts';
import type { AdminRole, AdminUser, VehicleStatus } from './src/shared/types.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

interface SessionEntry {
  adminId: number;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionEntry>();
const store = new RtoStore();

function signToken(payload: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
}

function issueSessionToken(admin: AdminUser): string {
  const sessionId = crypto.randomUUID();
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const body = `${sessionId}.${admin.adminId}.${expiresAt}`;
  const sig = signToken(body);
  activeSessions.set(sessionId, { adminId: admin.adminId, expiresAt });
  return `${body}.${sig}`;
}

function verifyBearerToken(authHeader: string | undefined): { admin: AdminUser; sessionId: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 4) return null;

  const [sessionId, adminIdStr, expiresStr, providedSig] = parts;
  const body = `${sessionId}.${adminIdStr}.${expiresStr}`;
  const expectedSig = signToken(body);

  const bufA = Buffer.from(providedSig, 'utf-8');
  const bufB = Buffer.from(expectedSig, 'utf-8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  const session = activeSessions.get(sessionId);
  if (!session || Date.now() > session.expiresAt) {
    activeSessions.delete(sessionId);
    return null;
  }

  const admin = store.getAdminById(session.adminId);
  if (!admin) {
    activeSessions.delete(sessionId);
    return null;
  }

  return { admin, sessionId };
}

interface AuthenticatedRequest extends Request {
  admin?: AdminUser;
  sessionId?: string;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const verified = verifyBearerToken(req.headers.authorization);
  if (!verified) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.admin = verified.admin;
  req.sessionId = verified.sessionId;
  next();
}

function handleError(res: Response, err: unknown): void {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  console.error('Unexpected server error:', err);
  res.status(500).json({ error: 'An internal server error occurred.' });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // --- Auth Endpoints ---
  app.post('/api/auth/login', (req, res) => {
    try {
      const { username, password } = req.body ?? {};
      if (typeof username !== 'string' || typeof password !== 'string') {
        res.status(400).json({ error: 'Username and password must be strings.' });
        return;
      }
      const admin = store.authenticate(username, password);
      const token = issueSessionToken(admin);
      res.json({ token, admin });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ admin: req.admin });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.sessionId) {
      activeSessions.delete(req.sessionId);
    }
    res.json({ ok: true });
  });

  // --- Dashboard & Config ---
  app.get('/api/rto/dashboard', requireAuth, (_req, res) => {
    res.json(store.getDashboardMetrics());
  });

  app.get('/api/rto/offices', requireAuth, (_req, res) => {
    res.json({ offices: store.listOffices() });
  });

  app.get('/api/rto/offices/:code/next-reg', requireAuth, (req, res) => {
    try {
      const code = String(req.params.code || '').toUpperCase();
      const nextRegistrationNumber = store.previewNextRegistrationNumber(code);
      res.json({ nextRegistrationNumber });
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- Owners ---
  app.get('/api/rto/owners', requireAuth, (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json({ owners: store.listOwners(q) });
  });

  app.post('/api/rto/owners', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const owner = store.createOwner(req.admin!, req.body ?? {});
      res.status(201).json({ owner });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.put('/api/rto/owners/:ownerId', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const owner = store.updateOwner(req.admin!, String(req.params.ownerId), req.body ?? {});
      res.json({ owner });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.delete('/api/rto/owners/:ownerId', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      store.deleteOwner(req.admin!, String(req.params.ownerId));
      res.json({ ok: true });
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- Vehicles ---
  app.get('/api/rto/vehicles', requireAuth, (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const field = typeof req.query.field === 'string' ? req.query.field : 'all';
    const validField = ['all', 'registration', 'rfid', 'owner', 'chassis', 'engine'].includes(field)
      ? (field as 'all' | 'registration' | 'rfid' | 'owner' | 'chassis' | 'engine')
      : 'all';
    res.json({ vehicles: store.searchVehicles(q, validField) });
  });

  app.get('/api/rto/vehicles/by-reg/:regNo', requireAuth, (req, res) => {
    try {
      const data = store.getVehicleByRegistration(String(req.params.regNo));
      res.json(data);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/rto/vehicles', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const vehicle = store.registerVehicle(req.admin!, req.body ?? {});
      res.status(201).json({ vehicle });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.patch('/api/rto/vehicles/:vehicleId/status', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const vehicleId = Number(req.params.vehicleId);
      const status = String(req.body?.status || '') as VehicleStatus;
      if (!['ACTIVE', 'SUSPENDED', 'TRANSFERRED'].includes(status)) {
        res.status(400).json({ error: 'Invalid vehicle status.' });
        return;
      }
      const vehicle = store.updateVehicleStatus(req.admin!, vehicleId, status);
      res.json({ vehicle });
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- Ownership Transfers ---
  app.get('/api/rto/transfers', requireAuth, (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'ALL';
    res.json({ transfers: store.listTransfers(status) });
  });

  app.post('/api/rto/transfers', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const transfer = store.createTransferRequest(req.admin!, req.body ?? {});
      res.status(201).json({ transfer });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/rto/transfers/:transferId/approve', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const transferId = Number(req.params.transferId);
      const remarks = typeof req.body?.remarks === 'string' ? req.body.remarks : undefined;
      const transfer = store.approveTransfer(req.admin!, transferId, remarks);
      res.json({ transfer });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/rto/transfers/:transferId/reject', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const transferId = Number(req.params.transferId);
      const remarks = typeof req.body?.remarks === 'string' ? req.body.remarks : '';
      const transfer = store.rejectTransfer(req.admin!, transferId, remarks);
      res.json({ transfer });
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- RFID Verification ---
  app.post('/api/rto/rfid/verify', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const uid = String(req.body?.uid || '');
      const port = typeof req.body?.port === 'string' && req.body.port.trim()
        ? req.body.port.trim()
        : 'SIMULATOR-USB0';
      const result = store.verifyRfidUid(req.admin!, uid, port);
      res.json(result);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/rto/rfid/logs', requireAuth, (_req, res) => {
    res.json({ logs: store.listRfidLogs() });
  });

  // --- Audit Logs & Admin Management (Super Admin Only) ---
  app.get('/api/rto/audit-logs', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const logs = store.listAuditLogs(req.admin!);
      res.json({ logs });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/rto/admins', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.admin?.role !== 'SUPER_ADMIN') {
      res.status(403).json({ error: 'Only Super Admin can view administrator accounts.' });
      return;
    }
    res.json({ admins: store.listAdmins() });
  });

  app.post('/api/rto/admins', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const { username, password, fullName, role } = req.body ?? {};
      const validRole: AdminRole = role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'RTO_OFFICER';
      const admin = store.createAdmin(req.admin!, {
        username: String(username || ''),
        password: String(password || ''),
        fullName: String(fullName || ''),
        role: validRole,
      });
      res.status(201).json({ admin });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.patch('/api/rto/admins/:adminId/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const admin = store.toggleAdminStatus(req.admin!, Number(req.params.adminId));
      res.json({ admin });
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- Java / MySQL / ESP32 Source Deliverables ---
  app.get('/api/deliverables', (_req, res) => {
    try {
      const files = listDeliverableFiles();
      res.json({ files });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/deliverables/bundle.zip', async (_req, res) => {
    try {
      const buffer = await buildDeliverablesZip();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="smart-rto-java-esp32-bundle.zip"');
      res.send(buffer);
    } catch (err) {
      handleError(res, err);
    }
  });

  // --- Vite / Static Frontend Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart RTO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
