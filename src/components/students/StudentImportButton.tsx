'use client';

import { useRef, useState } from 'react';
import { Upload, X } from 'lucide-react';

type PreviewRow = {
  fullName: string;
  gender: string;
  section: string;
  conventionalClass?: string;
  islamiyyaClass?: string;
  className: string;
  category: string;
  admissionNumber: string;
  error?: string;
};

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];

  function splitLine(line: string): string[] {
    const out: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQ = !inQ;
      } else if ((ch === ',' || ch === '\t') && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  // Find header row (skip title rows)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(6, lines.length); i++) {
    const low = lines[i].toLowerCase();
    if (low.includes('full name') || (low.includes('name') && low.includes('gender'))) {
      headerIdx = i;
      break;
    }
  }

  const headers = splitLine(lines[headerIdx]).map((h) => h.trim().toLowerCase());
  const keyMap: Record<string, string> = {};
  headers.forEach((h, i) => {
    if (h.includes('full name') || h === 'name') keyMap[i] = 'fullName';
    else if (h.includes('gender')) keyMap[i] = 'gender';
    else if (h === 'section') keyMap[i] = 'section';
    else if (h.includes('conventional')) keyMap[i] = 'conventionalClass';
    else if (h.includes('islamiyya') || h.includes('islamiya')) keyMap[i] = 'islamiyyaClass';
    else if (h === 'class' || h === 'class name') keyMap[i] = 'className';
    else if (h.includes('intake')) keyMap[i] = 'intake';
    else if (h.includes('parent')) keyMap[i] = 'parentName';
    else if (h.includes('phone')) keyMap[i] = 'phone';
    else if (h.includes('admission')) keyMap[i] = 'admissionNumber';
  });

  const rows: Record<string, string>[] = [];
  for (let r = headerIdx + 1; r < lines.length; r++) {
    const cells = splitLine(lines[r]);
    if (cells.every((c) => !c)) continue;
    // skip required/optional marker rows
    const joined = cells.join(' ').toLowerCase();
    if (joined.includes('required') && joined.includes('optional')) continue;
    if (joined.startsWith('required') || joined.includes('leave blank')) continue;

    const obj: Record<string, string> = {};
    cells.forEach((c, i) => {
      const k = keyMap[i];
      if (k && c) obj[k] = c;
    });
    if (obj.fullName) rows.push(obj);
  }
  return rows;
}

export function StudentImportButton({ onDone }: { onDone?: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);

  async function onFile(file: File | null) {
    if (!file) return;
    setMsg('');
    setPreview(null);
    const name = file.name.toLowerCase();
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      setMsg('Save the Excel file as CSV (File → Save As → CSV) then upload the .csv file.');
      return;
    }
    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length === 0) {
      setMsg('No student rows found. Check headers: Full Name, Gender, Section, …');
      return;
    }
    setRawRows(rows);
    setBusy(true);
    try {
      const res = await fetch('/api/students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows, preview: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Preview failed');
        setBusy(false);
        return;
      }
      setPreview(data.rows || []);
      setMsg(`${data.ok} ready, ${data.errors} with issues`);
    } catch {
      setMsg('Network error');
    }
    setBusy(false);
  }

  async function confirmImport() {
    if (!rawRows.length) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch('/api/students/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows: rawRows, preview: false }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || 'Import failed');
        setBusy(false);
        return;
      }
      setMsg(`Imported ${data.imported} student(s)`);
      setPreview(null);
      setRawRows([]);
      onDone?.();
      setTimeout(() => {
        setOpen(false);
        setMsg('');
        window.location.reload();
      }, 1200);
    } catch {
      setMsg('Network error');
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 border border-slate-300 bg-white text-slate-800 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50"
      >
        <Upload size={16} /> Import
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => !busy && setOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b">
              <h3 className="font-bold text-school-navy text-lg">Import students</h3>
              <button type="button" onClick={() => !busy && setOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto">
              <p className="text-sm text-slate-600">
                Upload the template as <strong>CSV</strong> (Excel → Save As → CSV). System assigns free admission numbers when blank.
              </p>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv,.txt"
                className="block w-full text-sm"
                onChange={(e) => onFile(e.target.files?.[0] || null)}
              />
              {msg && <p className="text-sm font-medium text-slate-700">{msg}</p>}
              {preview && preview.length > 0 && (
                <div className="border rounded-lg overflow-x-auto max-h-64">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-left">
                        <th className="px-2 py-1.5">Name</th>
                        <th className="px-2 py-1.5">Gender</th>
                        <th className="px-2 py-1.5">Section</th>
                        <th className="px-2 py-1.5">Class</th>
                        <th className="px-2 py-1.5">ID</th>
                        <th className="px-2 py-1.5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((r, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-2 py-1">{r.fullName}</td>
                          <td className="px-2 py-1">{r.gender}</td>
                          <td className="px-2 py-1">{r.section}</td>
                          <td className="px-2 py-1">
                            {r.section === 'both'
                              ? [r.conventionalClass, r.islamiyyaClass].filter(Boolean).join(' / ')
                              : r.className}
                          </td>
                          <td className="px-2 py-1 font-mono">{r.admissionNumber || '—'}</td>
                          <td className={`px-2 py-1 ${r.error ? 'text-red-600' : 'text-green-700'}`}>
                            {r.error || 'OK'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t flex gap-2 justify-end">
              <button
                type="button"
                disabled={busy}
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-lg border text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !preview?.some((r) => !r.error)}
                onClick={confirmImport}
                className="px-4 py-2 rounded-lg bg-school-navy text-white text-sm font-semibold disabled:opacity-50"
              >
                {busy ? 'Working…' : 'Confirm import'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
