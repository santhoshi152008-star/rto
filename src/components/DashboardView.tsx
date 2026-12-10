import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { DashboardMetrics } from '../shared/types';

export type NavSection =
  | 'dashboard'
  | 'owners'
  | 'vehicles'
  | 'transfers'
  | 'rfid'
  | 'reports'
  | 'governance'
  | 'deliverables';

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function DashboardView({ onNavigate, onNotify }: DashboardViewProps) {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    try {
      const data = await rtoApi.getDashboard();
      setMetrics(data);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading && !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-xl border border-slate-200 bg-white animate-pulse" />
      </div>
    );
  }

  if (!metrics) return null;

  const stats = [
    { label: 'Total Registered Vehicles', value: metrics.totalVehicles, action: () => onNavigate('vehicles') },
    { label: 'Total Vehicle Owners', value: metrics.totalOwners, action: () => onNavigate('owners') },
    { label: 'Active Vehicles', value: metrics.activeVehicles, action: () => onNavigate('vehicles') },
    { label: 'Pending Transfers', value: metrics.pendingTransfers, action: () => onNavigate('transfers') },
    { label: 'Approved Transfers', value: metrics.approvedTransfers, action: () => onNavigate('transfers') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">RTO Operations Overview</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Live registry totals, recent vehicle registrations, and ESP32 RFID checkpoint activity.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Metrics
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={stat.action}
            className="flex flex-col items-start rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-blue-300 transition-colors"
          >
            <span className="text-xs font-medium text-slate-500">{stat.label}</span>
            <span className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums">
              {stat.value}
            </span>
          </button>
        ))}
      </div>

      {/* Recent Activity Split */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Vehicle Registrations */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent Vehicle Registrations</h2>
            <button
              type="button"
              onClick={() => onNavigate('vehicles')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Manage Vehicles
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">Reg Number</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.recentRegistrations.map((v) => (
                  <tr key={v.vehicleId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {v.registrationNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <div className="font-medium text-slate-900">{v.manufacturer} {v.model}</div>
                      <div className="font-mono text-xs text-slate-500">UID {v.rfidUid}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <div>{v.owner.fullName}</div>
                      <div className="font-mono text-xs text-slate-500">{v.owner.ownerId}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {v.registrationDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent RFID Verification Activities */}
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Recent RFID Verification Activities</h2>
            <button
              type="button"
              onClick={() => onNavigate('rfid')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Open RFID Workbench
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3">RFID UID</th>
                  <th className="px-4 py-3">Vehicle / Owner</th>
                  <th className="px-4 py-3">Result</th>
                  <th className="px-4 py-3">Scanned At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {metrics.recentRfidLogs.map((log) => (
                  <tr key={log.logId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {log.rfidUid}
                    </td>
                    <td className="px-4 py-3">
                      {log.registrationNumber ? (
                        <div>
                          <div className="font-mono text-xs font-medium text-slate-900">{log.registrationNumber}</div>
                          <div className="text-xs text-slate-500">{log.ownerName}</div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unregistered Tag</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {log.verificationResult === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      ) : log.verificationResult === 'NOT_FOUND' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          Not Found
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Error
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(log.scannedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
