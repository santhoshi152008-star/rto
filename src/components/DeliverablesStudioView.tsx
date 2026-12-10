import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { rtoApi } from '../lib/api';
import type { DeliverableFile } from '../shared/types';

interface DeliverablesStudioViewProps {
  onNotify: (type: 'success' | 'error', msg: string) => void;
}

export function DeliverablesStudioView({ onNotify }: DeliverablesStudioViewProps) {
  const [files, setFiles] = useState<DeliverableFile[]>([]);
  const [category, setCategory] = useState<'all' | DeliverableFile['category']>('all');
  const [search, setSearch] = useState('');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const { files: list } = await rtoApi.listDeliverables();
        setFiles(list);
        if (list.length > 0) {
          setSelectedPath(list[0].path);
        }
      } catch (err) {
        onNotify('error', err instanceof Error ? err.message : 'Failed to load deliverable files.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = files.filter((f) => {
    if (category !== 'all' && f.category !== category) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return f.path.toLowerCase().includes(q) || f.title.toLowerCase().includes(q);
  });

  const activeFile = files.find((f) => f.path === selectedPath) || filtered[0] || null;

  async function copyCurrent() {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      onNotify('success', `Copied ${activeFile.path} to clipboard.`);
    } catch {
      onNotify('error', 'Clipboard copy not permitted by browser.');
    }
  }

  const categories: { id: 'all' | DeliverableFile['category']; label: string }[] = [
    { id: 'all', label: `All (${files.length})` },
    { id: 'java', label: 'Java 17 Swing & JDBC' },
    { id: 'sql', label: 'MySQL 8 SQL' },
    { id: 'firmware', label: 'ESP32 Firmware' },
    { id: 'maven', label: 'Maven pom.xml' },
    { id: 'docs', label: 'Diagrams & Guides' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Java 17, MySQL 8 & ESP32 Source Bundle</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Inspect every deliverable module—Swing UI, JDBC DAOs, Maven pom.xml, MySQL schema, ESP32 Arduino sketch, wiring pinouts, ER & architecture diagrams—or download the full ZIP archive.
          </p>
        </div>
        <a
          href="/api/deliverables/bundle.zip"
          download="smart-rto-java-esp32-bundle.zip"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          Download Complete ZIP Bundle
        </a>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter deliverable files..."
            className="w-60 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm focus:border-blue-700 focus:outline-none"
          />
        </div>
      </div>

      {/* Split File Explorer + Code Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* File List */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col max-h-[640px]">
          <div className="border-b border-slate-200 px-4 py-3 text-xs font-semibold text-slate-600 bg-slate-50">
            Project Files ({filtered.length})
          </div>
          <div className="overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-sm text-slate-500">Loading project files...</div>
            ) : (
              filtered.map((f) => {
                const selected = activeFile?.path === f.path;
                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedPath(f.path)}
                    className={`w-full text-left px-4 py-3 transition-colors ${
                      selected ? 'bg-blue-50/80 text-blue-950' : 'hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <FileCode2 className={`h-4 w-4 shrink-0 ${selected ? 'text-blue-700' : 'text-slate-400'}`} />
                      <span className="font-mono text-xs font-semibold truncate">{f.title}</span>
                    </div>
                    <div className="mt-1 pl-6 font-mono text-[11px] text-slate-500 truncate">{f.path}</div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Code Inspector */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-slate-900 text-slate-100 overflow-hidden flex flex-col max-h-[640px]">
          {activeFile ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-3.5 bg-slate-950/60">
                <div className="min-w-0">
                  <div className="font-mono text-xs font-semibold text-blue-300 truncate">{activeFile.path}</div>
                  <div className="mt-0.5 text-xs text-slate-400 truncate">{activeFile.description}</div>
                </div>
                <button
                  type="button"
                  onClick={copyCurrent}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <pre className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-200">
                <code>{activeFile.content}</code>
              </pre>
            </>
          ) : (
            <div className="p-8 text-sm text-slate-400">Select a file from the explorer to view its source code.</div>
          )}
        </div>
      </div>
    </div>
  );
}
