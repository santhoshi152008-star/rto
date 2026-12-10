import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { rtoApi, setSessionToken } from '../lib/api';
import type { AdminUser } from '../shared/types';

interface LoginScreenProps {
  onLoginSuccess: (admin: AdminUser) => void;
  onOpenCodeBundle: () => void;
}

export function LoginScreen({ onLoginSuccess, onOpenCodeBundle }: LoginScreenProps) {
  const [username, setUsername] = useState('superadmin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { token, admin } = await rtoApi.login(username, password);
      setSessionToken(token);
      onLoginSuccess(admin);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  function fillTestAccount(user: string, pass: string) {
    setUsername(user);
    setPassword(pass);
    setError(null);
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Panel */}
      <div className="bg-slate-900 text-white lg:w-[46%] p-8 lg:p-14 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 text-blue-300">
            <ShieldCheck className="h-6 w-6 shrink-0" />
            <span className="text-sm font-medium tracking-wide">Regional Transport Office · Test Suite</span>
          </div>
          <h1 className="mt-6 text-3xl lg:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Smart RTO Vehicle Registration & Ownership Control
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-300 max-w-md">
            Centralized vehicle registry, role-gated ownership transfer governance, and ESP32 RC522 RFID checkpoint verification with full Java 17, MySQL 8, and Arduino firmware deliverables.
          </p>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 space-y-4">
          <div className="text-xs font-medium text-slate-400">
            Role-Based Access & Safeguards
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-300">
            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3.5">
              <div className="font-semibold text-white">Super Admin</div>
              <div className="mt-1 text-slate-400 leading-relaxed">
                Approves or rejects ownership transfers, manages officer accounts, deletes unlinked owners, and reviews full audit logs.
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3.5">
              <div className="font-semibold text-white">RTO Officer</div>
              <div className="mt-1 text-slate-400 leading-relaxed">
                Registers owners and vehicles, executes multi-field searches, verifies RFID tags, and initiates transfer requests.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCodeBundle}
            className="inline-flex items-center gap-2 text-xs font-medium text-blue-300 hover:text-blue-200 underline underline-offset-4"
          >
            Inspect Java 17, MySQL 8 & ESP32 Source Deliverables without signing in
          </button>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-14">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8">
          <h2 className="text-xl font-bold text-slate-900">Officer Sign In</h2>
          <p className="mt-1 text-sm text-slate-500">
            Authenticate with your assigned RTO credentials to open the administration console.
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="rto-username" className="block text-sm font-medium text-slate-700">
                Officer Username
              </label>
              <input
                id="rto-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <div>
              <label htmlFor="rto-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="rto-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 pr-10 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              <Lock className="h-4 w-4" />
              {submitting ? 'Verifying Credentials...' : 'Sign In'}
            </button>
          </form>

          {/* Development & Testing Dummy Accounts */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="text-xs font-medium text-slate-500">
              Sample Test Credentials (BCrypt Verified)
            </div>
            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => fillTestAccount('superadmin', 'Admin@123')}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <UserCheck className="h-3.5 w-3.5 text-blue-700" />
                  Super Admin
                </span>
                <span className="mt-0.5 font-mono text-xs text-slate-600">superadmin · Admin@123</span>
              </button>
              <button
                type="button"
                onClick={() => fillTestAccount('officer01', 'Officer@123')}
                className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <UserCheck className="h-3.5 w-3.5 text-slate-600" />
                  RTO Officer
                </span>
                <span className="mt-0.5 font-mono text-xs text-slate-600">officer01 · Officer@123</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
