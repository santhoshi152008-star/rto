import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Car,
  Code2,
  Cpu,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { AdminAuditView } from './components/AdminAuditView';
import { DashboardView, type NavSection } from './components/DashboardView';
import { DeliverablesStudioView } from './components/DeliverablesStudioView';
import { LoginScreen } from './components/LoginScreen';
import { OwnersView } from './components/OwnersView';
import { ReportsView } from './components/ReportsView';
import { RfidWorkbenchView } from './components/RfidWorkbenchView';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { TransfersView } from './components/TransfersView';
import { VehiclesView } from './components/VehiclesView';
import { rtoApi, setOnUnauthorized, setSessionToken } from './lib/api';
import type { AdminUser } from './shared/types';

export default function App() {
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [guestCodeView, setGuestCodeView] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  function notify(type: 'success' | 'error', message: string) {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    setOnUnauthorized(() => {
      setCurrentAdmin(null);
      notify('error', 'Your session expired. Please sign in again.');
    });
  }, []);

  async function handleLogout() {
    try {
      await rtoApi.logout();
    } catch {
      // Ignore network errors on logout
    }
    setSessionToken(null);
    setCurrentAdmin(null);
    setActiveSection('dashboard');
    notify('success', 'Signed out safely.');
  }

  if (!currentAdmin && guestCodeView) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="border-b border-slate-200 bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
          <div className="text-base font-bold tracking-tight whitespace-nowrap">
            Smart RTO Deliverables Explorer
          </div>
          <button
            type="button"
            onClick={() => setGuestCodeView(false)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Officer Sign In
          </button>
        </header>
        <main className="mx-auto max-w-7xl p-6">
          <DeliverablesStudioView onNotify={notify} />
        </main>
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </div>
    );
  }

  if (!currentAdmin) {
    return (
      <>
        <LoginScreen
          onLoginSuccess={(admin) => {
            setCurrentAdmin(admin);
            setGuestCodeView(false);
            setActiveSection('dashboard');
            notify('success', `Welcome back, ${admin.fullName}.`);
          }}
          onOpenCodeBundle={() => setGuestCodeView(true)}
        />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard; superAdminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'owners', label: 'Owner Registry', icon: Users },
    { id: 'vehicles', label: 'Vehicle Registry', icon: Car },
    { id: 'transfers', label: 'Ownership Transfers', icon: ArrowLeftRight },
    { id: 'rfid', label: 'RFID Verification', icon: Cpu },
    { id: 'reports', label: 'Reports & CSV', icon: BarChart3 },
    { id: 'governance', label: 'Audit & RBAC', icon: ShieldCheck, superAdminOnly: true },
    { id: 'deliverables', label: 'Java & ESP32 Code', icon: Code2 },
  ];

  const activeLabel = navItems.find((item) => item.id === activeSection)?.label ?? 'Dashboard';

  function selectNav(id: NavSection) {
    setActiveSection(id);
    setMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-900 text-white">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <span className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            Smart RTO Console
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            if (item.superAdminOnly && currentAdmin.role !== 'SUPER_ADMIN') {
              return null;
            }
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectNav(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs text-slate-400">
          <div className="font-medium text-slate-200 truncate">{currentAdmin.fullName}</div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-400">
            {currentAdmin.username} · {currentAdmin.role === 'SUPER_ADMIN' ? 'Super Admin' : 'RTO Officer'}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-full bg-slate-900 text-white flex flex-col z-10">
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800">
              <span className="text-base font-bold">Smart RTO Console</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation">
                <X className="h-5 w-5 text-slate-300" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {navItems.map((item) => {
                if (item.superAdminOnly && currentAdmin.role !== 'SUPER_ADMIN') return null;
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectNav(item.id)}
                    className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium whitespace-nowrap ${
                      active ? 'bg-blue-700 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 border-b border-slate-200 bg-white px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-900 whitespace-nowrap">Smart RTO</span>
              <span aria-hidden="true">/</span>
              <span className="truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 whitespace-nowrap">
              <span className="font-medium text-slate-900">{currentAdmin.fullName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-500">
                {currentAdmin.role === 'SUPER_ADMIN' ? 'Super Admin' : 'RTO Officer'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView onNavigate={setActiveSection} onNotify={notify} />
          )}
          {activeSection === 'owners' && (
            <OwnersView currentAdmin={currentAdmin} onNotify={notify} />
          )}
          {activeSection === 'vehicles' && <VehiclesView onNotify={notify} />}
          {activeSection === 'transfers' && (
            <TransfersView currentAdmin={currentAdmin} onNotify={notify} />
          )}
          {activeSection === 'rfid' && <RfidWorkbenchView onNotify={notify} />}
          {activeSection === 'reports' && <ReportsView onNotify={notify} />}
          {activeSection === 'governance' && (
            <AdminAuditView currentAdmin={currentAdmin} onNotify={notify} />
          )}
          {activeSection === 'deliverables' && <DeliverablesStudioView onNotify={notify} />}
        </main>
      </div>

      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
