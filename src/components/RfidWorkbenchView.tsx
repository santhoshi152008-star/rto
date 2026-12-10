import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Cpu, Radio, Usb, Volume2, VolumeX, XCircle } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { RfidLogRecord, VehicleWithOwner } from '../shared/types';

interface RfidWorkbenchViewProps {
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

interface SerialNavigator extends Navigator {
  serial?: {
    requestPort: () => Promise<{
      open: (opts: { baudRate: number }) => Promise<void>;
      close: () => Promise<void>;
      readable: ReadableStream<Uint8Array> | null;
      writable: WritableStream<Uint8Array> | null;
    }>;
  };
}

export function RfidWorkbenchView({ onNotify }: RfidWorkbenchViewProps) {
  const [vehicles, setVehicles] = useState<VehicleWithOwner[]>([]);
  const [logs, setLogs] = useState<RfidLogRecord[]>([]);
  const [manualUid, setManualUid] = useState('A1B2C3D4');
  const [lcdLine1, setLcdLine1] = useState('SMART RTO GATE  ');
  const [lcdLine2, setLcdLine2] = useState('SCAN RFID TAG...');
  const [ledState, setLedState] = useState<'IDLE' | 'GREEN' | 'RED'>('IDLE');
  const [buzzerActive, setBuzzerActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [verifiedVehicle, setVerifiedVehicle] = useState<VehicleWithOwner | null>(null);
  const [serialConsole, setSerialConsole] = useState<string[]>([
    '[SYSTEM] ESP32-RC522 Virtual & WebSerial Bridge ready @ 115200 baud.',
    '[PROTO]  Host expects line-delimited UID:<HEX> and replies VERIFIED:<REG>:<OWNER> or NOT_FOUND:<UID>.',
  ]);

  const [usbConnected, setUsbConnected] = useState(false);
  const serialPortRef = useRef<{
    close: () => Promise<void>;
    writable: WritableStream<Uint8Array> | null;
  } | null>(null);

  async function loadInitial() {
    try {
      const [vRes, lRes] = await Promise.all([
        rtoApi.searchVehicles('', 'all'),
        rtoApi.listRfidLogs(),
      ]);
      setVehicles(vRes.vehicles);
      setLogs(lRes.logs);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load RFID workbench data.');
    }
  }

  useEffect(() => {
    loadInitial();
    return () => {
      serialPortRef.current?.close().catch(() => undefined);
    };
  }, []);

  function playAlertBuzzer() {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      [0, 0.25, 0.5].forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = 1850;
        gain.gain.value = 0.06;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + offset);
        osc.stop(ctx.currentTime + offset + 0.14);
      });
    } catch {
      // Ignore audio autoplay block
    }
  }

  function appendConsole(line: string) {
    setSerialConsole((prev) => [...prev.slice(-24), line]);
  }

  async function processUidScan(uid: string, portLabel = 'SIMULATOR-USB0') {
    const clean = uid.trim().replace(/^UID:/i, '').toUpperCase();
    appendConsole(`RX (${portLabel}) << UID:${clean}`);
    try {
      const res = await rtoApi.verifyRfid(clean, portLabel);
      setLcdLine1(res.lcdLine1);
      setLcdLine2(res.lcdLine2);
      setLedState(res.ledState);
      setBuzzerActive(res.buzzerActive);
      setVerifiedVehicle(res.vehicle);
      appendConsole(`TX (${portLabel}) >> ${res.serialResponse}`);

      if (res.buzzerActive) {
        playAlertBuzzer();
      }

      if (serialPortRef.current?.writable) {
        const writer = serialPortRef.current.writable.getWriter();
        await writer.write(new TextEncoder().encode(res.serialResponse + '\n'));
        writer.releaseLock();
      }

      const { logs: updated } = await rtoApi.listRfidLogs();
      setLogs(updated);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification error';
      appendConsole(`[ERR] ${msg}`);
      onNotify('error', msg);
    }
  }

  function resetHardwareIdle() {
    setLcdLine1('SMART RTO GATE  ');
    setLcdLine2('SCAN RFID TAG...');
    setLedState('IDLE');
    setBuzzerActive(false);
    setVerifiedVehicle(null);
  }

  async function connectRealEsp32() {
    const nav = navigator as SerialNavigator;
    if (!nav.serial) {
      onNotify('error', 'Web Serial API requires Chrome or Edge over HTTPS/localhost. Use the built-in ESP32 simulator below.');
      return;
    }
    try {
      const port = await nav.serial.requestPort();
      await port.open({ baudRate: 115200 });
      serialPortRef.current = port;
      setUsbConnected(true);
      appendConsole('[USB] Connected to physical ESP32 at 115200 baud.');
      onNotify('success', 'Connected to physical ESP32 via USB Serial.');

      if (port.readable) {
        const decoder = new TextDecoderStream();
        port.readable.pipeTo(decoder.writable as unknown as WritableStream<Uint8Array>).catch(() => undefined);
        const reader = decoder.readable.getReader();
        let buffer = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value;
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const raw of lines) {
            const line = raw.trim();
            if (line.startsWith('UID:')) {
              await processUidScan(line.slice(4), 'USB-WEB-SERIAL');
            } else if (line) {
              appendConsole(`RX (USB) << ${line}`);
            }
          }
        }
      }
    } catch (err) {
      setUsbConnected(false);
      onNotify('error', err instanceof Error ? err.message : 'Failed to open USB Serial port.');
    }
  }

  async function disconnectRealEsp32() {
    await serialPortRef.current?.close().catch(() => undefined);
    serialPortRef.current = null;
    setUsbConnected(false);
    appendConsole('[USB] Disconnected physical ESP32 port.');
  }

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    processUidScan(manualUid, usbConnected ? 'USB-WEB-SERIAL' : 'SIMULATOR-USB0');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ESP32 RC522 RFID Hardware Workbench</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Test RFID verification against MySQL/backend records via the interactive ESP32 simulator or connect a physical ESP32 over USB Serial.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {soundEnabled ? 'Buzzer Audio On' : 'Buzzer Muted'}
          </button>
          {!usbConnected ? (
            <button
              type="button"
              onClick={connectRealEsp32}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Usb className="h-4 w-4" />
              Connect Physical ESP32 (USB)
            </button>
          ) : (
            <button
              type="button"
              onClick={disconnectRealEsp32}
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap"
            >
              <Usb className="h-4 w-4" />
              Disconnect USB Serial
            </button>
          )}
        </div>
      </div>

      {/* Hardware Instrument Panel + Tag Trigger Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Dark Metallic Hardware Bezel (16x2 I2C LCD + LEDs + Buzzer) */}
        <div className="lg:col-span-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-white flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-blue-400" />
              <span className="font-mono text-xs font-semibold tracking-wide text-slate-200">
                ESP32 + MFRC522 + PCF8574 I2C LCD
              </span>
            </div>
            <button
              type="button"
              onClick={resetHardwareIdle}
              className="text-xs text-slate-400 hover:text-white underline underline-offset-4"
            >
              Reset Display
            </button>
          </div>

          {/* 16x2 Backlit LCD Screen */}
          <div className="my-5 rounded-lg border-4 border-slate-700 bg-slate-950 p-4">
            <div
              className={`rounded px-4 py-3 font-mono text-lg sm:text-xl font-bold tracking-[0.16em] leading-relaxed select-none ${
                ledState === 'RED'
                  ? 'bg-red-950/80 text-red-300 border border-red-800/70'
                  : 'bg-emerald-950/90 text-emerald-300 border border-emerald-800/70'
              }`}
            >
              <div className="whitespace-pre overflow-hidden">{lcdLine1}</div>
              <div className="whitespace-pre overflow-hidden">{lcdLine2}</div>
            </div>
          </div>

          {/* Physical Indicators: Green LED, Red LED, Buzzer */}
          <div className="grid grid-cols-3 gap-3 border-t border-slate-800 pt-4">
            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3">
              <div className="text-xs text-slate-400">Green LED (GPIO 26)</div>
              <div className="mt-1.5 flex items-center gap-2 font-mono text-xs font-semibold">
                <span
                  className={`h-3 w-3 rounded-full ${
                    ledState === 'GREEN'
                      ? 'bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.9)]'
                      : 'bg-slate-700'
                  }`}
                />
                <span className={ledState === 'GREEN' ? 'text-emerald-300' : 'text-slate-500'}>
                  {ledState === 'GREEN' ? 'HIGH (ON)' : 'LOW (OFF)'}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3">
              <div className="text-xs text-slate-400">Red LED (GPIO 27)</div>
              <div className="mt-1.5 flex items-center gap-2 font-mono text-xs font-semibold">
                <span
                  className={`h-3 w-3 rounded-full ${
                    ledState === 'RED'
                      ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]'
                      : 'bg-slate-700'
                  }`}
                />
                <span className={ledState === 'RED' ? 'text-red-300' : 'text-slate-500'}>
                  {ledState === 'RED' ? 'HIGH (ON)' : 'LOW (OFF)'}
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-800/40 p-3">
              <div className="text-xs text-slate-400">Buzzer (GPIO 25)</div>
              <div className="mt-1.5 flex items-center gap-2 font-mono text-xs font-semibold">
                <span
                  className={`h-3 w-3 rounded-full ${
                    buzzerActive
                      ? 'bg-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                      : 'bg-slate-700'
                  }`}
                />
                <span className={buzzerActive ? 'text-amber-300' : 'text-slate-500'}>
                  {buzzerActive ? 'ALERT 3x' : 'SILENT'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Tag Tap Simulator & Verification Result Card */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Simulate RFID Tag Scan</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tap any registered tag below or enter an unknown UID to verify hardware response and database lookup.
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {vehicles.slice(0, 5).map((v) => (
                <button
                  key={v.vehicleId}
                  type="button"
                  onClick={() => processUidScan(v.rfidUid)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-400 hover:bg-blue-50 transition-colors"
                >
                  <Radio className="h-3.5 w-3.5 text-blue-700" />
                  <span className="font-mono font-semibold">{v.rfidUid}</span>
                  <span className="text-slate-500">({v.registrationNumber})</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => processUidScan('DEADBEEF')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 transition-colors"
              >
                <Radio className="h-3.5 w-3.5 text-red-600" />
                <span className="font-mono font-semibold">DEADBEEF</span>
                <span>(Unregistered)</span>
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="mt-4 flex items-center gap-2">
              <input
                type="text"
                value={manualUid}
                onChange={(e) => setManualUid(e.target.value.toUpperCase())}
                placeholder="Enter Hex UID (e.g. A1B2C3D4)"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase focus:border-blue-700 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
              >
                Scan UID
              </button>
            </form>
          </div>

          {/* Lookup Result Panel */}
          <div className="border-t border-slate-200 pt-4">
            {ledState === 'IDLE' && (
              <div className="text-sm text-slate-500">
                Awaiting RFID scan. Verification details and owner identity will appear here immediately.
              </div>
            )}
            {ledState === 'GREEN' && verifiedVehicle && (
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  VERIFIED VEHICLE RECORD
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 pt-1">
                  <div><span className="text-slate-500">Reg No:</span> <strong className="font-mono text-slate-900">{verifiedVehicle.registrationNumber}</strong></div>
                  <div><span className="text-slate-500">RFID UID:</span> <strong className="font-mono text-slate-900">{verifiedVehicle.rfidUid}</strong></div>
                  <div><span className="text-slate-500">Vehicle:</span> {verifiedVehicle.manufacturer} {verifiedVehicle.model}</div>
                  <div><span className="text-slate-500">Owner:</span> <strong>{verifiedVehicle.owner.fullName}</strong> ({verifiedVehicle.owner.phone})</div>
                </div>
              </div>
            )}
            {ledState === 'RED' && (
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 text-sm font-bold text-red-700">
                  <XCircle className="h-4 w-4" />
                  VEHICLE NOT FOUND — ALERT TRIGGERED
                </div>
                <p className="text-xs text-slate-600">
                  No active vehicle matches the scanned RFID tag. Red LED and buzzer activated on gate hardware, and incident logged.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Serial Console & Verification Log Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-slate-900 p-4 text-slate-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="text-xs font-semibold text-slate-300">USB Serial Protocol Console (115200 baud)</span>
            <button
              type="button"
              onClick={() => setSerialConsole([])}
              className="text-xs text-slate-400 hover:text-white"
            >
              Clear
            </button>
          </div>
          <div className="mt-3 h-56 overflow-y-auto font-mono text-xs space-y-1 text-slate-300">
            {serialConsole.map((line, i) => (
              <div key={i} className={line.includes('VERIFIED:') ? 'text-emerald-400' : line.includes('NOT_FOUND:') ? 'text-red-400' : ''}>
                {line}
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-base font-semibold text-slate-900">RFID Verification History</h2>
          </div>
          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5">RFID UID</th>
                  <th className="px-4 py-2.5">Reg No</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">Result</th>
                  <th className="px-4 py-2.5">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.logId}>
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-900">{log.rfidUid}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{log.registrationNumber || '—'}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-700">{log.ownerName || 'Unregistered'}</td>
                    <td className="px-4 py-2.5 text-xs font-semibold">
                      <span className={log.verificationResult === 'VERIFIED' ? 'text-emerald-700' : 'text-red-700'}>
                        {log.verificationResult}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {new Date(log.scannedAt).toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
