import { useEffect, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { AdminUser, OwnerRecord } from '../shared/types';
import { ConfirmDialog } from './ConfirmDialog';

interface OwnersViewProps {
  currentAdmin: AdminUser;
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

const emptyForm = {
  fullName: '',
  fatherName: '',
  phone: '',
  email: '',
  address: '',
};

export function OwnersView({ currentAdmin, onNotify }: OwnersViewProps) {
  const [owners, setOwners] = useState<OwnerRecord[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingOwnerId, setEditingOwnerId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedOwner, setSelectedOwner] = useState<OwnerRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OwnerRecord | null>(null);

  async function loadOwners(search = query) {
    setLoading(true);
    try {
      const { owners: list } = await rtoApi.listOwners(search);
      setOwners(list);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load owners.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOwners('');
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingOwnerId) {
        await rtoApi.updateOwner(editingOwnerId, form);
        onNotify('success', `Updated owner ${editingOwnerId}.`);
      } else {
        const { owner } = await rtoApi.createOwner(form);
        onNotify('success', `Registered new owner ${owner.ownerId} (${owner.fullName}).`);
      }
      setForm(emptyForm);
      setEditingOwnerId(null);
      await loadOwners();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save owner.');
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(owner: OwnerRecord) {
    setEditingOwnerId(owner.ownerId);
    setForm({
      fullName: owner.fullName,
      fatherName: owner.fatherName,
      phone: owner.phone,
      email: owner.email,
      address: owner.address,
    });
  }

  function cancelEdit() {
    setEditingOwnerId(null);
    setForm(emptyForm);
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await rtoApi.deleteOwner(deleteTarget.ownerId);
      onNotify('success', `Deleted owner ${deleteTarget.ownerId}.`);
      setDeleteTarget(null);
      if (selectedOwner?.ownerId === deleteTarget.ownerId) {
        setSelectedOwner(null);
      }
      await loadOwners();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Delete blocked.');
      setDeleteTarget(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Vehicle Owner Registry</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Register, edit, search, and audit vehicle owners. Owner IDs are automatically generated in sequence.
        </p>
      </div>

      {/* Registration / Edit Form */}
      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            {editingOwnerId ? `Edit Owner · ${editingOwnerId}` : 'Register New Vehicle Owner'}
          </h2>
          <span className="font-mono text-xs text-slate-500">
            {editingOwnerId ? editingOwnerId : 'Owner ID: Auto-Generated (OWN-XXXX)'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Siddharth Rao"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Father's Name *</label>
            <input
              type="text"
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              placeholder="e.g. Prakash Rao"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Phone Number *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. 9876501234"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.test"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-4">
            <label className="block text-xs font-medium text-slate-700">Residential Address *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House/Flat No, Street, Locality, City, PIN"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            {editingOwnerId ? 'Save Owner Updates' : 'Register Owner'}
          </button>
          {editingOwnerId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      {/* Owner Search & Directory */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Registered Owners <span className="font-mono text-xs text-slate-500">({owners.length})</span>
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadOwners(query);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  loadOwners(e.target.value);
                }}
                placeholder="Search ID, name, phone, email..."
                className="w-64 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Owner ID</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="px-4 py-3">Father's Name</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-slate-500">
                    Loading owner records...
                  </td>
                </tr>
              ) : owners.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No vehicle owners match your search. Register an owner above to begin.
                  </td>
                </tr>
              ) : (
                owners.map((owner) => (
                  <tr key={owner.ownerId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-900 tabular-nums whitespace-nowrap">
                      {owner.ownerId}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{owner.fullName}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{owner.fatherName}</td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs text-slate-800 tabular-nums">{owner.phone}</div>
                      <div className="text-xs text-slate-500">{owner.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs truncate">{owner.address}</td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedOwner(owner)}
                          title="View Details"
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(owner)}
                          title="Edit Owner"
                          className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 hover:text-blue-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {currentAdmin.role === 'SUPER_ADMIN' && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(owner)}
                            title="Delete Owner (Super Admin)"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Owner Details Drawer/Modal */}
      {selectedOwner && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">{selectedOwner.ownerId}</div>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">{selectedOwner.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOwner(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Father's Name</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{selectedOwner.fatherName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone Number</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{selectedOwner.phone}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Email Address</dt>
                <dd className="mt-0.5 text-slate-900">{selectedOwner.email}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Residential Address</dt>
                <dd className="mt-0.5 text-slate-900">{selectedOwner.address}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Created At</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-600">
                  {new Date(selectedOwner.createdAt).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Last Updated</dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-600">
                  {new Date(selectedOwner.updatedAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Vehicle Owner Record"
        description={
          deleteTarget
            ? `Are you sure you want to delete ${deleteTarget.fullName} (${deleteTarget.ownerId})? Deletion is automatically blocked if any vehicle or ownership transfer record references this owner.`
            : ''
        }
        confirmLabel="Delete Owner"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
