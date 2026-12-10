import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { appState } from '../../db/schema.js';
import type { AdminRole, AdminUser, VehicleStatus } from '../shared/types.ts';
import { buildDeliverablesZip, listDeliverableFiles } from './deliverablesService.ts';
import { DomainError, RtoStore, type RtoStoreSnapshot } from './rtoStore.ts';

/**
 * Request handler for every /api/* route. It runs inside a Netlify Function, so nothing
 * is kept in memory between requests: the registry and login sessions are loaded from
 * Netlify Database on each request and written back when a request changes them.
 */

const STATE_ID = 'rto';
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

interface SessionEntry {
  adminId: number;
  expiresAt: number;
}

interface PersistedState {
  store: RtoStoreSnapshot;
  sessions: Record<string, SessionEntry>;
  sessionSecret: string;
}

interface RouteContext {
  req: Request;
  url: URL;
  params: Record<string, string>;
  body: Record<string, unknown>;
  store: RtoStore;
  sessions: Record<string, SessionEntry>;
  sessionSecret: string;
  admin: AdminUser | null;
  sessionId: string | null;
}

type RouteHandler = (ctx: RouteContext) => Response | Promise<Response>;

interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  auth: boolean;
  handler: RouteHandler;
}

const routes: Route[] = [];

function route(method: string, path: string, auth: boolean, handler: RouteHandler): void {
  const keys: string[] = [];
  const source = path
    .split('/')
    .map((segment) => {
      if (segment.startsWith(':')) {
        keys.push(segment.slice(1));
        return '([^/]+)';
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    })
    .join('/');
  routes.push({ method, pattern: new RegExp(`^${source}/?$`), keys, auth, handler });
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

function errorResponse(err: unknown): Response {
  if (err instanceof DomainError) {
    return json({ error: err.message }, err.statusCode);
  }
  throw err;
}

// --- Session tokens ---

function signToken(secret: string, payload: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

function issueSessionToken(ctx: RouteContext, admin: AdminUser): string {
  const now = Date.now();
  for (const [id, entry] of Object.entries(ctx.sessions)) {
    if (entry.expiresAt <= now) delete ctx.sessions[id];
  }
  const sessionId = crypto.randomUUID();
  const expiresAt = now + TOKEN_TTL_MS;
  const body = `${sessionId}.${admin.adminId}.${expiresAt}`;
  ctx.sessions[sessionId] = { adminId: admin.adminId, expiresAt };
  return `${body}.${signToken(ctx.sessionSecret, body)}`;
}

function verifyBearerToken(ctx: RouteContext): { admin: AdminUser; sessionId: string } | null {
  const authHeader = ctx.req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const parts = authHeader.slice(7).trim().split('.');
  if (parts.length !== 4) return null;

  const [sessionId, adminIdStr, expiresStr, providedSig] = parts;
  const expectedSig = signToken(ctx.sessionSecret, `${sessionId}.${adminIdStr}.${expiresStr}`);
  const bufA = Buffer.from(providedSig, 'utf-8');
  const bufB = Buffer.from(expectedSig, 'utf-8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;

  const session = ctx.sessions[sessionId];
  if (!session || Date.now() > session.expiresAt) return null;

  const admin = ctx.store.getAdminById(session.adminId);
  if (!admin) return null;
  return { admin, sessionId };
}

// --- Routes (mirrors the original Express server in server.ts) ---

route('POST', '/api/auth/login', false, (ctx) => {
  const { username, password } = ctx.body;
  if (typeof username !== 'string' || typeof password !== 'string') {
    return json({ error: 'Username and password must be strings.' }, 400);
  }
  const admin = ctx.store.authenticate(username, password);
  const token = issueSessionToken(ctx, admin);
  return json({ token, admin });
});

route('GET', '/api/auth/me', true, (ctx) => json({ admin: ctx.admin }));

route('POST', '/api/auth/logout', true, (ctx) => {
  if (ctx.sessionId) delete ctx.sessions[ctx.sessionId];
  return json({ ok: true });
});

route('GET', '/api/rto/dashboard', true, (ctx) => json(ctx.store.getDashboardMetrics()));

route('GET', '/api/rto/offices', true, (ctx) => json({ offices: ctx.store.listOffices() }));

route('GET', '/api/rto/offices/:code/next-reg', true, (ctx) => {
  const code = String(ctx.params.code || '').toUpperCase();
  return json({ nextRegistrationNumber: ctx.store.previewNextRegistrationNumber(code) });
});

route('GET', '/api/rto/owners', true, (ctx) => {
  const q = ctx.url.searchParams.get('q') ?? '';
  return json({ owners: ctx.store.listOwners(q) });
});

route('POST', '/api/rto/owners', true, (ctx) => {
  const owner = ctx.store.createOwner(ctx.admin!, ctx.body as never);
  return json({ owner }, 201);
});

route('PUT', '/api/rto/owners/:ownerId', true, (ctx) => {
  const owner = ctx.store.updateOwner(ctx.admin!, ctx.params.ownerId, ctx.body as never);
  return json({ owner });
});

route('DELETE', '/api/rto/owners/:ownerId', true, (ctx) => {
  ctx.store.deleteOwner(ctx.admin!, ctx.params.ownerId);
  return json({ ok: true });
});

route('GET', '/api/rto/vehicles', true, (ctx) => {
  const q = ctx.url.searchParams.get('q') ?? '';
  const field = ctx.url.searchParams.get('field') ?? 'all';
  const validField = ['all', 'registration', 'rfid', 'owner', 'chassis', 'engine'].includes(field)
    ? (field as 'all' | 'registration' | 'rfid' | 'owner' | 'chassis' | 'engine')
    : 'all';
  return json({ vehicles: ctx.store.searchVehicles(q, validField) });
});

route('GET', '/api/rto/vehicles/by-reg/:regNo', true, (ctx) =>
  json(ctx.store.getVehicleByRegistration(ctx.params.regNo))
);

route('POST', '/api/rto/vehicles', true, (ctx) => {
  const vehicle = ctx.store.registerVehicle(ctx.admin!, ctx.body as never);
  return json({ vehicle }, 201);
});

route('PATCH', '/api/rto/vehicles/:vehicleId/status', true, (ctx) => {
  const status = String(ctx.body.status || '') as VehicleStatus;
  if (!['ACTIVE', 'SUSPENDED', 'TRANSFERRED'].includes(status)) {
    return json({ error: 'Invalid vehicle status.' }, 400);
  }
  const vehicle = ctx.store.updateVehicleStatus(ctx.admin!, Number(ctx.params.vehicleId), status);
  return json({ vehicle });
});

route('GET', '/api/rto/transfers', true, (ctx) => {
  const status = ctx.url.searchParams.get('status') ?? 'ALL';
  return json({ transfers: ctx.store.listTransfers(status) });
});

route('POST', '/api/rto/transfers', true, (ctx) => {
  const transfer = ctx.store.createTransferRequest(ctx.admin!, ctx.body as never);
  return json({ transfer }, 201);
});

route('POST', '/api/rto/transfers/:transferId/approve', true, (ctx) => {
  const remarks = typeof ctx.body.remarks === 'string' ? ctx.body.remarks : undefined;
  const transfer = ctx.store.approveTransfer(ctx.admin!, Number(ctx.params.transferId), remarks);
  return json({ transfer });
});

route('POST', '/api/rto/transfers/:transferId/reject', true, (ctx) => {
  const remarks = typeof ctx.body.remarks === 'string' ? ctx.body.remarks : '';
  const transfer = ctx.store.rejectTransfer(ctx.admin!, Number(ctx.params.transferId), remarks);
  return json({ transfer });
});

route('POST', '/api/rto/rfid/verify', true, (ctx) => {
  const uid = String(ctx.body.uid || '');
  const port =
    typeof ctx.body.port === 'string' && ctx.body.port.trim() ? ctx.body.port.trim() : 'SIMULATOR-USB0';
  return json(ctx.store.verifyRfidUid(ctx.admin!, uid, port));
});

route('GET', '/api/rto/rfid/logs', true, (ctx) => json({ logs: ctx.store.listRfidLogs() }));

route('GET', '/api/rto/audit-logs', true, (ctx) => json({ logs: ctx.store.listAuditLogs(ctx.admin!) }));

route('GET', '/api/rto/admins', true, (ctx) => {
  if (ctx.admin?.role !== 'SUPER_ADMIN') {
    return json({ error: 'Only Super Admin can view administrator accounts.' }, 403);
  }
  return json({ admins: ctx.store.listAdmins() });
});

route('POST', '/api/rto/admins', true, (ctx) => {
  const { username, password, fullName, role } = ctx.body;
  const validRole: AdminRole = role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'RTO_OFFICER';
  const admin = ctx.store.createAdmin(ctx.admin!, {
    username: String(username || ''),
    password: String(password || ''),
    fullName: String(fullName || ''),
    role: validRole,
  });
  return json({ admin }, 201);
});

route('PATCH', '/api/rto/admins/:adminId/toggle', true, (ctx) =>
  json({ admin: ctx.store.toggleAdminStatus(ctx.admin!, Number(ctx.params.adminId)) })
);

// --- State persistence ---

function createInitialState(): PersistedState {
  return {
    store: new RtoStore().toSnapshot(),
    sessions: {},
    sessionSecret: crypto.randomBytes(32).toString('hex'),
  };
}

async function readState(): Promise<PersistedState> {
  const [row] = await db.select().from(appState).where(eq(appState.id, STATE_ID));
  if (row) return row.data as PersistedState;
  await db.insert(appState).values({ id: STATE_ID, data: createInitialState() }).onConflictDoNothing();
  const [created] = await db.select().from(appState).where(eq(appState.id, STATE_ID));
  return created.data as PersistedState;
}

/** Runs `fn` against a row-locked copy of the state and saves it if anything changed. */
async function withLockedState(fn: (state: PersistedState) => Promise<Response>): Promise<Response> {
  return db.transaction(async (tx) => {
    let [row] = await tx.select().from(appState).where(eq(appState.id, STATE_ID)).for('update');
    if (!row) {
      await tx.insert(appState).values({ id: STATE_ID, data: createInitialState() }).onConflictDoNothing();
      [row] = await tx.select().from(appState).where(eq(appState.id, STATE_ID)).for('update');
    }
    const state = row.data as PersistedState;
    const before = JSON.stringify(state);
    const response = await fn(state);
    if (JSON.stringify(state) !== before) {
      await tx.update(appState).set({ data: state, updatedAt: new Date() }).where(eq(appState.id, STATE_ID));
    }
    return response;
  });
}

async function runRoute(
  routeDef: Route,
  req: Request,
  url: URL,
  params: Record<string, string>,
  body: Record<string, unknown>,
  state: PersistedState
): Promise<Response> {
  const store = RtoStore.fromSnapshot(state.store);
  const ctx: RouteContext = {
    req,
    url,
    params,
    body,
    store,
    sessions: state.sessions,
    sessionSecret: state.sessionSecret,
    admin: null,
    sessionId: null,
  };

  if (routeDef.auth) {
    const verified = verifyBearerToken(ctx);
    if (!verified) return json({ error: 'Authentication required. Please sign in.' }, 401);
    ctx.admin = verified.admin;
    ctx.sessionId = verified.sessionId;
  }

  let response: Response;
  try {
    response = await routeDef.handler(ctx);
  } catch (err) {
    response = errorResponse(err);
  }
  // Keep changes made before a validation error too (e.g. failed-login audit entries).
  state.store = store.toSnapshot();
  return response;
}

export async function handleApiRequest(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const pathname = url.pathname.replace(/\/+$/, '') || '/';

  try {
    // Source deliverables are static files and don't need the registry state.
    if (req.method === 'GET' && pathname === '/api/deliverables') {
      return json({ files: listDeliverableFiles() });
    }
    if (req.method === 'GET' && pathname === '/api/deliverables/bundle.zip') {
      const buffer = await buildDeliverablesZip();
      return new Response(new Uint8Array(buffer), {
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename="smart-rto-java-esp32-bundle.zip"',
        },
      });
    }

    let matched: { route: Route; params: Record<string, string> } | null = null;
    let pathExists = false;
    for (const candidate of routes) {
      const m = candidate.pattern.exec(pathname);
      if (!m) continue;
      pathExists = true;
      if (candidate.method !== req.method) continue;
      const params: Record<string, string> = {};
      candidate.keys.forEach((key, i) => {
        params[key] = decodeURIComponent(m[i + 1]);
      });
      matched = { route: candidate, params };
      break;
    }

    if (!matched) {
      return pathExists ? json({ error: 'Method not allowed.' }, 405) : json({ error: 'Not found.' }, 404);
    }

    const { route: routeDef, params } = matched;

    if (req.method === 'GET') {
      const state = await readState();
      return await runRoute(routeDef, req, url, params, {}, state);
    }

    const parsed = await req.json().catch(() => ({}));
    const body = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
    return await withLockedState((state) => runRoute(routeDef, req, url, params, body, state));
  } catch (err) {
    console.error('Unexpected server error:', err);
    return json({ error: 'An internal server error occurred.' }, 500);
  }
}
