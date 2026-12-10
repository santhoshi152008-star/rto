import { useEffect, useState, type FormEvent } from 'react';
import { Car, CheckCircle2, Info, Search, X, XCircle } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { OwnerRecord, OwnershipTransferRecord, RtoOfficeConfig, VehicleWithOwner } from '../shared/types';

interface VehiclesViewProps {
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function VehiclesView({ onNotify }: VehiclesViewProps) {
  const [offices, setOffices] = useState<RtoOfficeConfig[]>([]);
  const [owners, setOwners] = useState<OwnerRecord[]>([]);
  const [vehicles, setVehicles] = useState<VehicleWithOwner[]>([]);
  const [loading, setLoading] = useState(true);

  // Registration Form State
  const [officeCode, setOfficeCode] = useState('SIM-01');
  const [regPreview, setRegPreview] = useState('SIM-01-AA-0006');
  const [rfidUid, setRfidUid] = useState('');
  const [vehicleType, setVehicleType] = useState('Sedan (LMV)');
  const [manufacturer, setManufacturer] = useState('');
  const [model, setModel] = useState('');
  const [chassisNumber, setChassisNumber] = useState('');
  const [engineNumber, setEngineNumber] = useState('');
  const [registrationDate, setRegistrationDate] = useState(new Date().toISOString().slice(0, 10));
  const [currentOwnerId, setCurrentOwnerId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchField, setSearchField] = useState<'all' | 'registration' | 'rfid' | 'owner' | 'chassis' | 'engine'>('all');

  // Dossier Modal
  const [dossier, setDossier] = useState<{
    vehicle: VehicleWithOwner;
    transferHistory: OwnershipTransferRecord[];
  } | null>(null);

  async function loadInitial() {
    setLoading(true);
    try {
      const [officeRes, ownerRes, vehicleRes] = await Promise.all([
        rtoApi.listOffices(),
        rtoApi.listOwners(''),
        rtoApi.searchVehicles('', 'all'),
      ]);
      setOffices(officeRes.offices);
      setOwners(ownerRes.owners);
      setVehicles(vehicleRes.vehicles);
      if (ownerRes.owners.length > 0 && !currentOwnerId) {
        setCurrentOwnerId(ownerRes.owners[0].ownerId);
      }
      if (officeRes.offices.length > 0) {
        const next = await rtoApi.previewNextReg(officeRes.offices[0].officeCode);
        setRegPreview(next.nextRegistrationNumber);
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load vehicle registry.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  async function handleOfficeChange(code: string) {
    setOfficeCode(code);
    try {
      const { nextRegistrationNumber } = await rtoApi.previewNextReg(code);
      setRegPreview(nextRegistrationNumber);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to preview next sequence.');
    }
  }

  async function handleSearch(q = searchQuery, f = searchField) {
    try {
      const { vehicles: list } = await rtoApi.searchVehicles(q, f);
      setVehicles(list);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Search failed.');
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { vehicle } = await rtoApi.registerVehicle({
        rtoOfficeCode: officeCode,
        registrationNumber: regPreview,
        rfidUid,
        vehicleType,
        manufacturer,
        model,
        chassisNumber,
        engineNumber,
        registrationDate,
        currentOwnerId,
      });
      onNotify('success', `Vehicle ${vehicle.registrationNumber} registered to ${vehicle.owner.fullName}.`);
      setRfidUid('');
      setManufacturer('');
      setModel('');
      setChassisNumber('');
      setEngineNumber('');
      await handleOfficeChange(officeCode);
      await handleSearch('', 'all');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Vehicle registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function openDossier(regNo: string) {
    try {
      const data = await rtoApi.getVehicleByReg(regNo);
      setDossier(data);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not load vehicle dossier.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Vehicle Registration & Multi-Field Search</h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Assign RFID tags, bind vehicles to verified owners, and search by registration number, RFID UID, owner, chassis, or engine number.
        </p>
      </div>

      {/* Registration Form */}
      <form onSubmit={handleRegister} className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Register Vehicle</h2>
          <div className="flex items-center gap-1.5 text-xs text-amber-700">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>Generates simulated test identifiers via configurable RTO codes—not official government registrations.</span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">Configurable RTO Office *</label>
            <select
              value={officeCode}
              onChange={(e) => handleOfficeChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              {offices.map((o) => (
                <option key={o.officeCode} value={o.officeCode}>
                  {o.officeCode} ({o.seriesCode}) · {o.officeName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Generated Registration Number *</label>
            <input
              type="text"
              required
              value={regPreview}
              onChange={(e) => setRegPreview(e.target.value.toUpperCase())}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm font-semibold text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">RFID Tag UID (Hex) *</label>
            <input
              type="text"
              required
              value={rfidUid}
              onChange={(e) => setRfidUid(e.target.value.toUpperCase())}
              placeholder="e.g. B2C3D4E5"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Vehicle Type *</label>
            <select
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option>Sedan (LMV)</option>
              <option>SUV (LMV)</option>
              <option>Hatchback (LMV)</option>
              <option>Two-Wheeler (MCWG)</option>
              <option>Commercial Van (LCV)</option>
              <option>Heavy Goods Vehicle (HGV)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Manufacturer *</label>
            <input
              type="text"
              required
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              placeholder="e.g. Hyundai"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Model *</label>
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="e.g. Ioniq 5"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Chassis Number *</label>
            <input
              type="text"
              required
              value={chassisNumber}
              onChange={(e) => setChassisNumber(e.target.value.toUpperCase())}
              placeholder="10-20 alphanumeric chars"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Engine Number *</label>
            <input
              type="text"
              required
              value={engineNumber}
              onChange={(e) => setEngineNumber(e.target.value.toUpperCase())}
              placeholder="8-20 alphanumeric chars"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Registration Date *</label>
            <input
              type="date"
              required
              value={registrationDate}
              onChange={(e) => setRegistrationDate(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700">Assign Vehicle Owner *</label>
            <select
              required
              value={currentOwnerId}
              onChange={(e) => setCurrentOwnerId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
            >
              {owners.map((o) => (
                <option key={o.ownerId} value={o.ownerId}>
                  {o.ownerId} · {o.fullName} ({o.phone})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Car className="h-4 w-4" />
            {submitting ? 'Registering Vehicle...' : 'Register Vehicle'}
          </button>
        </div>
      </form>

      {/* Multi-Field Vehicle Search */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Vehicle Search & Registry <span className="font-mono text-xs text-slate-500">({vehicles.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={searchField}
              onChange={(e) => {
                const nextField = e.target.value as typeof searchField;
                setSearchField(nextField);
                handleSearch(searchQuery, nextField);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
            >
              <option value="all">All Fields</option>
              <option value="registration">Registration Number</option>
              <option value="rfid">RFID UID</option>
              <option value="owner">Owner Name</option>
              <option value="chassis">Chassis Number</option>
              <option value="engine">Engine Number</option>
            </select>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  handleSearch(e.target.value, searchField);
                }}
                placeholder="Search vehicles..."
                className="w-64 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Reg Number</th>
                <th className="px-4 py-3">RFID UID</th>
                <th className="px-4 py-3">Make, Model & Type</th>
                <th className="px-4 py-3">Chassis / Engine</th>
                <th className="px-4 py-3">Current Owner</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500">Loading vehicles...</td>
                </tr>
              ) : vehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No vehicles match the search criteria.
                  </td>
                </tr>
              ) : (
                vehicles.map((v) => (
                  <tr key={v.vehicleId} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-blue-900 tabular-nums whitespace-nowrap">
                      {v.registrationNumber}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                      {v.rfidUid}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{v.manufacturer} {v.model}</div>
                      <div className="text-xs text-slate-500">{v.vehicleType}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                      <div>C: {v.chassisNumber}</div>
                      <div>E: {v.engineNumber}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{v.owner.fullName}</div>
                      <div className="font-mono text-xs text-slate-500">{v.owner.ownerId} · {v.owner.phone}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {v.status === 'ACTIVE' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {v.status}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openDossier(v.registrationNumber)}
                        className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                      >
                        View Dossier
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Vehicle Dossier Modal */}
      {dossier && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <div className="font-mono text-xs font-semibold text-blue-700">
                  {dossier.vehicle.registrationNumber} · RFID {dossier.vehicle.rfidUid}
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                  {dossier.vehicle.manufacturer} {dossier.vehicle.model}
                </h3>
              </div>
              <button type="button" onClick={() => setDossier(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-slate-500">Vehicle Type</span>
                <p className="font-medium text-slate-900">{dossier.vehicle.vehicleType}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Registration Date</span>
                <p className="font-mono text-slate-900">{dossier.vehicle.registrationDate}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Chassis Number</span>
                <p className="font-mono text-slate-900">{dossier.vehicle.chassisNumber}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Engine Number</span>
                <p className="font-mono text-slate-900">{dossier.vehicle.engineNumber}</p>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h4 className="text-sm font-semibold text-slate-900">Current Registered Owner</h4>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700">
                <div><span className="text-slate-500">Name:</span> {dossier.vehicle.owner.fullName} ({dossier.vehicle.owner.ownerId})</div>
                <div><span className="text-slate-500">Phone:</span> <span className="font-mono">{dossier.vehicle.owner.phone}</span></div>
                <div className="sm:col-span-2"><span className="text-slate-500">Address:</span> {dossier.vehicle.owner.address}</div>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h4 className="text-sm font-semibold text-slate-900">Immutable Ownership History</h4>
              {dossier.transferHistory.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No ownership transfer history recorded for this vehicle.</p>
              ) : (
                <div className="mt-2 space-y-2">
                  {dossier.transferHistory.map((t) => (
                    <div key={t.transferId} className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center justify-between font-medium text-slate-900">
                        <span>{t.previousOwnerName} ({t.previousOwnerId}) → {t.newOwnerName} ({t.newOwnerId})</span>
                        <span className="font-mono">{t.status}</span>
                      </div>
                      <div className="mt-1 text-slate-600">{t.transferReason}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
