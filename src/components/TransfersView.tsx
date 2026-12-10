import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeftRight, CheckCircle2, Clock, Search, ShieldAlert, XCircle } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { AdminUser, OwnerRecord, OwnershipTransferRecord, VehicleWithOwner } from '../shared/types';
import { ConfirmDialog } from './ConfirmDialog';

interface TransfersViewProps {
  currentAdmin: AdminUser;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function TransfersView({ currentAdmin, onNotify }: TransfersViewProps) {
  const [regSearch, setRegSearch] = useState('SIM-01-AA-0001');
  const [loadedVehicle, setLoadedVehicle] = useState<VehicleWithOwner | null>(null);
  const [vehicleHistory, setVehicleHistory] = useState<OwnershipTransferRecord[]>([]);
  const [owners, setOwners] = useState<OwnerRecord[]>([]);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [remarks, setRemarks] = useState('');
  const [transfers, setTransfers] = useState<OwnershipTransferRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [submitting, setSubmitting] = useState(false);

  const [approveTarget, setApproveTarget] = useState<OwnershipTransferRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<OwnershipTransferRecord | null>(null);
  const [rejectRemarks, setRejectRemarks] = useState('');

  async function loadAll(filter = statusFilter) {
    try {
      const [ownerRes, transferRes] = await Promise.all([
        rtoApi.listOwners(''),
        rtoApi.listTransfers(filter),
      ]);
      setOwners(ownerRes.owners);
      setTransfers(transferRes.transfers);
      if (ownerRes.owners.length > 0 && !newOwnerId) {
        setNewOwnerId(ownerRes.owners[0].ownerId);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load transfer records.');
    }
  }

  useEffect(() => {
    loadAll('ALL');
  }, []);

  async function lookupVehicle(e?: FormEvent) {
    e?.preventDefault();
    if (!regSearch.trim()) return;
    try {
      const data = await rtoApi.getVehicleByReg(regSearch.trim());
      setLoadedVehicle(data.vehicle);
      setVehicleHistory(data.transferHistory);
      const firstOther = owners.find((o) => o.ownerId !== data.vehicle.currentOwnerId);
      if (firstOther) setNewOwnerId(firstOther.ownerId);
    } catch (err) {
      setLoadedVehicle(null);
      setVehicleHistory([]);
      onNotify('error', err instanceof Error ? err.message : 'Vehicle lookup failed.');
    }
  }

  async function handleSubmitTransfer(e: FormEvent) {
    e.preventDefault();
    if (!loadedVehicle) {
      onNotify('error', 'Search and load a vehicle registration number first.');
      return;
    }
    setSubmitting(true);
    try {
      const { transfer } = await rtoApi.createTransfer({
        registrationNumber: loadedVehicle.registrationNumber,
        newOwnerId,
        transferReason,
        remarks,
      });
      onNotify('success', `Transfer request TRF-${transfer.transferId} submitted for Super Admin approval.`);
      setTransferReason('');
      setRemarks('');
      await loadAll();
      await lookupVehicle();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Transfer request validation failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function executeApprove() {
    if (!approveTarget) return;
    try {
      await rtoApi.approveTransfer(approveTarget.transferId, 'Approved by Super Admin after document audit.');
      onNotify('success', `Transfer TRF-${approveTarget.transferId} approved. Vehicle ownership updated atomically.`);
      setApproveTarget(null);
      await loadAll();
      if (loadedVehicle?.registrationNumber === approveTarget.registrationNumber) {
        await lookupVehicle();
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Approval failed.');
      setApproveTarget(null);
    }
  }

  async function executeReject(e: FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      await rtoApi.rejectTransfer(rejectTarget.transferId, rejectRemarks);
      onNotify('success', `Transfer TRF-${rejectTarget.transferId} rejected.`);
      setRejectTarget(null);
      setRejectRemarks('');
      await loadAll();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Rejection failed.');
    }
  }

  const isSuperAdmin = currentAdmin.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Ownership Transfer & Supervisory Approval</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Initiate vehicle ownership transfers, enforce non-self-transfer validation, and maintain an immutable historical ledger.
        </p>
      </div>

      {/* Step 1 & 2: Lookup Vehicle + Submit Request */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <form onSubmit={lookupVehicle} className="flex flex-wrap items-end gap-3 pb-5 border-b border-slate-100">
          <div className="flex-1 min-w-[220px] max-w-sm">
            <label className="block text-xs font-medium text-slate-700">1. Search Vehicle Registration Number</label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={regSearch}
                onChange={(e) => setRegSearch(e.target.value.toUpperCase())}
                placeholder="e.g. SIM-01-AA-0001"
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Retrieve Vehicle & Current Owner
          </button>
        </form>

        {loadedVehicle && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Current Vehicle & Owner Details */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 text-sm">
              <div className="font-mono text-xs font-semibold text-blue-800">
                {loadedVehicle.registrationNumber} · RFID {loadedVehicle.rfidUid}
              </div>
              <div className="font-semibold text-slate-900">
                {loadedVehicle.manufacturer} {loadedVehicle.model} ({loadedVehicle.vehicleType})
              </div>
              <div className="border-t border-slate-200 pt-2.5 space-y-1 text-xs text-slate-700">
                <div><span className="text-slate-500">Current Owner:</span> <strong className="text-slate-900">{loadedVehicle.owner.fullName}</strong> ({loadedVehicle.owner.ownerId})</div>
                <div><span className="text-slate-500">Phone:</span> <span className="font-mono">{loadedVehicle.owner.phone}</span></div>
                <div><span className="text-slate-500">Chassis:</span> <span className="font-mono">{loadedVehicle.chassisNumber}</span></div>
              </div>
              {vehicleHistory.length > 0 && (
                <div className="border-t border-slate-200 pt-2.5">
                  <div className="text-xs font-medium text-slate-500">Prior Transfer Records: {vehicleHistory.length}</div>
                </div>
              )}
            </div>

            {/* New Owner Form */}
            <form onSubmit={handleSubmitTransfer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700">2. Select Proposed New Owner *</label>
                <select
                  required
                  value={newOwnerId}
                  onChange={(e) => setNewOwnerId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                >
                  {owners.map((o) => (
                    <option key={o.ownerId} value={o.ownerId}>
                      {o.ownerId} · {o.fullName} {o.ownerId === loadedVehicle.currentOwnerId ? '(Current Owner — Invalid)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Transfer Reason / Sale Reference *</label>
                <input
                  type="text"
                  required
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g. Sale Deed #SD-2026-410"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Officer Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Document verification notes"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <ArrowLeftRight className="h-4 w-4" />
                {submitting ? 'Submitting...' : 'Create Ownership Transfer Request'}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Transfer Ledger & Approvals */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Ownership Transfer Ledger</h2>
            {!isSuperAdmin && (
              <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs text-amber-700">
                <ShieldAlert className="h-3.5 w-3.5" />
                Signed in as RTO Officer. Super Admin authorization is required to approve or reject pending transfers.
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  loadAll(st);
                }}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Vehicle</th>
                <th className="px-4 py-3">Previous Owner → New Owner</th>
                <th className="px-4 py-3">Reason & Audit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Approval Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transfers.map((t) => (
                <tr key={t.transferId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                    TRF-{t.transferId}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-blue-900">{t.registrationNumber}</div>
                    <div className="text-xs text-slate-500">{t.vehicleLabel}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="text-slate-700">
                      <span className="font-medium">{t.previousOwnerName}</span> ({t.previousOwnerId})
                    </div>
                    <div className="mt-0.5 text-slate-900 font-semibold">
                      → {t.newOwnerName} ({t.newOwnerId})
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                    <div className="text-slate-800">{t.transferReason}</div>
                    <div className="mt-0.5 text-slate-500">
                      Req: {t.requestedByName} {t.approvedByName ? `· Rev: ${t.approvedByName}` : ''}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {t.status === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approved
                      </span>
                    ) : t.status === 'REJECTED' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                        <XCircle className="h-3.5 w-3.5" />
                        Rejected
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <Clock className="h-3.5 w-3.5" />
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    {t.status === 'PENDING' && isSuperAdmin ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setApproveTarget(t)}
                          className="rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(t);
                            setRejectRemarks('');
                          }}
                          className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">
                        {t.status === 'PENDING' ? 'Super Admin Required' : 'Finalized'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(approveTarget)}
        title="Approve Ownership Transfer"
        description={
          approveTarget
            ? `Approve TRF-${approveTarget.transferId} for ${approveTarget.registrationNumber}? This runs inside an atomic transaction: vehicle ownership updates from ${approveTarget.previousOwnerName} to ${approveTarget.newOwnerName} while preserving full transfer history.`
            : ''
        }
        confirmLabel="Confirm & Commit Transfer"
        onConfirm={executeApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={executeReject} className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <h3 className="text-base font-bold text-slate-900">
              Reject Transfer TRF-{rejectTarget.transferId}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Provide mandatory rejection remarks for the immutable audit trail.
            </p>
            <textarea
              required
              rows={3}
              value={rejectRemarks}
              onChange={(e) => setRejectRemarks(e.target.value)}
              placeholder="Reason for rejecting ownership transfer..."
              className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Reject Transfer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
