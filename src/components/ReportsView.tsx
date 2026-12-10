import { useEffect, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { OwnerRecord, OwnershipTransferRecord, RfidLogRecord, VehicleWithOwner } from '../shared/types';

type ReportKind = 'vehicles' | 'owners' | 'transfers' | 'pending' | 'rfid';

interface ReportsViewProps {
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function ReportsView({ onNotify }: ReportsViewProps) {
  const [reportType, setReportType] = useState<ReportKind>('vehicles');
  const [filterText, setFilterText] = useState('');
  const [vehicles, setVehicles] = useState<VehicleWithOwner[]>([]);
  const [owners, setOwners] = useState<OwnerRecord[]>([]);
  const [transfers, setTransfers] = useState<OwnershipTransferRecord[]>([]);
  const [rfidLogs, setRfidLogs] = useState<RfidLogRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [vRes, oRes, tRes, rRes] = await Promise.all([
          rtoApi.searchVehicles('', 'all'),
          rtoApi.listOwners(''),
          rtoApi.listTransfers('ALL'),
          rtoApi.listRfidLogs(),
        ]);
        setVehicles(vRes.vehicles);
        setOwners(oRes.owners);
        setTransfers(tRes.transfers);
        setRfidLogs(rRes.logs);
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to load report datasets.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const q = filterText.trim().toLowerCase();

  function getRowsAndHeaders(): { headers: string[]; rows: string[][] } {
    switch (reportType) {
      case 'vehicles': {
        const filtered = vehicles.filter(
          (v) =>
            !q ||
            v.registrationNumber.toLowerCase().includes(q) ||
            v.rfidUid.toLowerCase().includes(q) ||
            v.owner.fullName.toLowerCase().includes(q) ||
            v.manufacturer.toLowerCase().includes(q)
        );
        return {
          headers: ['Reg Number', 'RFID UID', 'Type', 'Manufacturer', 'Model', 'Chassis', 'Engine', 'Owner', 'Reg Date', 'Status'],
          rows: filtered.map((v) => [
            v.registrationNumber, v.rfidUid, v.vehicleType, v.manufacturer, v.model,
            v.chassisNumber, v.engineNumber, `${v.owner.fullName} (${v.owner.ownerId})`, v.registrationDate, v.status,
          ]),
        };
      }
      case 'owners': {
        const filtered = owners.filter(
          (o) => !q || o.ownerId.toLowerCase().includes(q) || o.fullName.toLowerCase().includes(q) || o.phone.includes(q)
        );
        return {
          headers: ['Owner ID', 'Full Name', "Father's Name", 'Phone', 'Email', 'Address'],
          rows: filtered.map((o) => [o.ownerId, o.fullName, o.fatherName, o.phone, o.email, o.address]),
        };
      }
      case 'transfers':
      case 'pending': {
        const base = reportType === 'pending' ? transfers.filter((t) => t.status === 'PENDING') : transfers;
        const filtered = base.filter(
          (t) =>
            !q ||
            t.registrationNumber.toLowerCase().includes(q) ||
            t.previousOwnerName.toLowerCase().includes(q) ||
            t.newOwnerName.toLowerCase().includes(q)
        );
        return {
          headers: ['Transfer ID', 'Reg Number', 'Previous Owner', 'New Owner', 'Reason', 'Status', 'Requested At', 'Reviewed By'],
          rows: filtered.map((t) => [
            `TRF-${t.transferId}`, t.registrationNumber,
            `${t.previousOwnerName} (${t.previousOwnerId})`,
            `${t.newOwnerName} (${t.newOwnerId})`,
            t.transferReason, t.status, new Date(t.requestedAt).toLocaleString(), t.approvedByName || '—',
          ]),
        };
      }
      case 'rfid': {
        const filtered = rfidLogs.filter(
          (l) => !q || l.rfidUid.toLowerCase().includes(q) || (l.registrationNumber || '').toLowerCase().includes(q)
        );
        return {
          headers: ['Log ID', 'RFID UID', 'Reg Number', 'Owner', 'Result', 'Hardware Port', 'Scanned At'],
          rows: filtered.map((l) => [
            String(l.logId), l.rfidUid, l.registrationNumber || '—', l.ownerName || 'Unregistered',
            l.verificationResult, l.hardwarePort, new Date(l.scannedAt).toLocaleString(),
          ]),
        };
      }
    }
  }

  function exportCsv() {
    const { headers, rows } = getRowsAndHeaders();
    const escape = (val: string) => {
      const s = val.replace(/"/g, '""');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
    };
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart_rto_${reportType}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${rows.length} rows to CSV.`);
  }

  const { headers, rows } = getRowsAndHeaders();

  const tabs: { id: ReportKind; label: string }[] = [
    { id: 'vehicles', label: 'Registered Vehicles' },
    { id: 'owners', label: 'Vehicle Owners' },
    { id: 'transfers', label: 'Ownership Transfers' },
    { id: 'pending', label: 'Pending Approvals' },
    { id: 'rfid', label: 'RFID Verification History' },
  ];

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Operational Reports & Exports</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Generate filtered RTO reports with UTF-8 CSV download and clean print formatting.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Report Tabs + Search */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setReportType(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                reportType === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter report rows..."
            className="w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Report Table */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            {tabs.find((t) => t.id === reportType)?.label} Report
          </h2>
          <span className="font-mono text-xs text-slate-500">
            {rows.length} records · Generated {new Date().toLocaleDateString()}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={headers.length} className="px-5 py-8 text-center text-slate-500">Loading report...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={headers.length} className="px-5 py-8 text-center text-slate-500">No matching records.</td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-slate-700 font-mono text-xs tabular-nums">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
