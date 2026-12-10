import { useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { AdminRole, AdminUser, AuditLogRecord } from '../shared/types';

interface AdminAuditViewProps {
  currentAdmin: AdminUser;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function AdminAuditView({ currentAdmin, onNotify }: AdminAuditViewProps) {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('RTO_OFFICER');

  async function loadGovernance() {
    try {
      const [admRes, audRes] = await Promise.all([rtoApi.listAdmins(), rtoApi.listAuditLogs()]);
      setAdmins(admRes.admins);
      setAuditLogs(audRes.logs);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load governance records.');
    }
  }

  useEffect(() => {
    if (currentAdmin.role === 'SUPER_ADMIN') {
      loadGovernance();
    }
  }, [currentAdmin.role]);

  if (currentAdmin.role !== 'SUPER_ADMIN') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <ShieldCheck className="mx-auto h-8 w-8 text-slate-400" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">Super Admin Authorization Required</h2>
        <p className="mt-1 text-sm text-slate-500">
          Role-based access control restricts officer account provisioning and full audit trail inspection to Super Administrators.
        </p>
      </div>
    );
  }

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    try {
      await rtoApi.createAdmin({ username, fullName, password, role });
      onNotify('success', `Provisioned ${role} account for ${username}.`);
      setUsername('');
      setFullName('');
      setPassword('');
      await loadGovernance();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to create officer account.');
    }
  }

  async function handleToggle(adminId: number) {
    try {
      await rtoApi.toggleAdmin(adminId);
      await loadGovernance();
      onNotify('success', 'Administrator status updated.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update status.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Super Admin Governance & Audit Trail</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Provision RTO officer accounts with BCrypt password hashing and inspect immutable system audit logs.
        </p>
      </div>

      {/* Create Admin + Accounts List */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleCreateAdmin} className="xl:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Provision Officer Account</h2>
          <div>
            <label className="block text-xs font-medium text-slate-700">Username *</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. officer03"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Officer full name"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Initial Password (min 8 chars) *</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Assigned Role *</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AdminRole)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option value="RTO_OFFICER">RTO_OFFICER</option>
              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <UserPlus className="h-4 w-4" />
            Create Account
          </button>
        </form>

        <section className="xl:col-span-8 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Administrator Accounts</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Username</th>
                  <th className="px-4 py-3">Officer Name</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((a) => (
                  <tr key={a.adminId}>
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">{a.username}</td>
                    <td className="px-4 py-3 text-slate-800">{a.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-blue-800">{a.role}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      <span className={a.isActive ? 'text-emerald-700' : 'text-red-700'}>
                        {a.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {a.adminId !== currentAdmin.adminId ? (
                        <button
                          type="button"
                          onClick={() => handleToggle(a.adminId)}
                          className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          {a.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Current Session</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Immutable Audit Trail */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Immutable System Audit Logs</h2>
        </div>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.auditId}>
                  <td className="px-4 py-2.5 font-mono text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap">
                    {log.adminUsername} · {log.adminRole}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-blue-900 whitespace-nowrap">{log.actionType}</td>
                  <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                    {log.entityType} ({log.entityId})
                  </td>
                  <td className="px-4 py-2.5 text-slate-700">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
