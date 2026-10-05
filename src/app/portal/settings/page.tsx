'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import { DEFAULT_SCHOOL_SETTINGS } from '@/types';
import type { UserRole, SchoolSettings } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { loadPackages, savePackages, loadIslamiyyaFee, saveIslamiyyaFee, type FeePkg } from '@/lib/fee-settings';
import { Save, Loader2 } from 'lucide-react';

const SETTINGS_KEY = 'uba_school_settings_v1';

export default function SettingsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [packages, setPackages] = useState<FeePkg[]>([]);
  const [islamiyyaFee, setIslamiyyaFee] = useState(5000);
  const [tab, setTab] = useState<'school' | 'fees' | 'academic' | 'payroll'>('school');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) router.replace('/login');
        else if (!['super_admin', 'school_admin'].includes(d.role)) router.replace('/portal/dashboard');
        else {
          setSession(d);
          try {
            const sRes = await fetch('/api/school-data?resource=settings');
            const sData = await sRes.json();
            if (sData.data && sData.data.name) {
              setSettings({ ...DEFAULT_SCHOOL_SETTINGS, ...sData.data });
            } else {
              const raw = localStorage.getItem(SETTINGS_KEY);
              if (raw) setSettings({ ...DEFAULT_SCHOOL_SETTINGS, ...JSON.parse(raw) });
            }
          } catch {
            try {
              const raw = localStorage.getItem(SETTINGS_KEY);
              if (raw) setSettings({ ...DEFAULT_SCHOOL_SETTINGS, ...JSON.parse(raw) });
            } catch {}
          }
          try {
            const fRes = await fetch('/api/school-data?resource=fees');
            const fData = await fRes.json();
            if (fData.data?.packages?.length) {
              setPackages(fData.data.packages);
              setIslamiyyaFee(Number(fData.data.islamiyyaFee) || 5000);
            } else {
              setPackages(loadPackages());
              setIslamiyyaFee(loadIslamiyyaFee());
            }
          } catch {
            setPackages(loadPackages());
            setIslamiyyaFee(loadIslamiyyaFee());
          }
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function save() {
    setSaving(true);
    setSavedMsg('');
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
      savePackages(packages);
      saveIslamiyyaFee(islamiyyaFee);

      const [sRes, fRes] = await Promise.all([
        fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resource: 'settings', data: settings }),
        }),
        fetch('/api/school-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resource: 'fees',
            data: { packages, islamiyyaFee },
          }),
        }),
      ]);
      const sJson = await sRes.json();
      const fJson = await fRes.json();
      const ok = sJson.backend === 'firestore' && fJson.backend === 'firestore';
      setSavedMsg(ok ? 'Settings saved permanently.' : 'Saved (check Firebase if this does not stick after redeploy).');
      setTimeout(() => setSavedMsg(''), 3500);
    } catch {
      setSavedMsg('Could not reach server — saved on this device only.');
    }
    setSaving(false);
  }

  function updatePackageAmount(id: string, amount: number) {
    setPackages((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        if (p.section === 'islamiyya') {
          const fee = amount;
          setIslamiyyaFee(fee);
          return {
            ...p,
            components: [{ name: 'Islamiyya Fees', amount: fee }],
            totalAmount: fee,
          };
        }
        const comps =
          p.components.length === 1
            ? [{ ...p.components[0], amount }]
            : p.components.map((c, i) => (i === 0 ? { ...c, amount } : c));
        const total = comps.reduce((s, c) => s + (Number(c.amount) || 0), 0);
        return { ...p, components: comps, totalAmount: total };
      })
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="School Settings">
      <div className="max-w-4xl space-y-6">
        <div className="flex gap-1 bg-white rounded-lg border p-1 overflow-x-auto">
          {(['school', 'fees', 'academic', 'payroll'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-md text-sm font-medium capitalize ${
                tab === t ? 'bg-school-navy text-white' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t === 'school' ? 'School info' : t === 'fees' ? 'Fee pricing' : t === 'academic' ? 'Academic' : 'Payroll'}
            </button>
          ))}
        </div>

        {tab === 'school' && (
          <div className="bg-white rounded-xl border p-6 space-y-4">
            <h3 className="font-semibold text-school-navy text-lg">School identity</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Name</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.phone} onChange={(e) => setSettings({ ...settings, phone: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1">Address</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.address} onChange={(e) => setSettings({ ...settings, address: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Motto</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.motto} onChange={(e) => setSettings({ ...settings, motto: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Tagline</label>
                <input className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.tagline} onChange={(e) => setSettings({ ...settings, tagline: e.target.value })} />
              </div>
            </div>
          </div>
        )}

        {tab === 'fees' && (
          <div className="bg-white rounded-xl border p-6 space-y-4">
            <h3 className="font-semibold text-school-navy text-lg">Fee pricing</h3>
            <p className="text-sm text-slate-600">
              Adjust fee package totals. Past payments are not changed. For detailed components use{' '}
              <Link href="/portal/finance/fees" className="text-school-navy font-medium underline">
                Finance → School Fees
              </Link>
              .
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-slate-500">
                    <th className="pb-2">Category</th>
                    <th className="pb-2">Class</th>
                    <th className="pb-2">Covers</th>
                    <th className="pb-2 text-right">Total (₦)</th>
                  </tr>
                </thead>
                <tbody>
                  {packages.map((f) => (
                    <tr key={f.id} className="border-b border-slate-100">
                      <td className="py-2 capitalize font-medium">{f.category.replace('_', ' ')}</td>
                      <td className="py-2">{f.classRange}</td>
                      <td className="py-2 text-xs text-slate-500">{f.components.map((c) => c.name).join(' + ')}</td>
                      <td className="py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          className="w-28 border rounded-lg px-2 py-1 text-sm text-right font-semibold"
                          value={f.totalAmount}
                          onChange={(e) => updatePackageAmount(f.id, Number(e.target.value) || 0)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500">
              Islamiyya flat rate: <strong>{formatCurrency(islamiyyaFee)}</strong>
            </p>
          </div>
        )}

        {tab === 'academic' && (
          <div className="bg-white rounded-xl border p-6 space-y-4">
            <h3 className="font-semibold text-school-navy text-lg">Academic</h3>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={!!settings.positionEnabled} onChange={(e) => setSettings({ ...settings, positionEnabled: e.target.checked })} className="w-4 h-4" />
              Show position on report cards
            </label>
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={!!settings.resultFeeRestriction} onChange={(e) => setSettings({ ...settings, resultFeeRestriction: e.target.checked })} className="w-4 h-4" />
              Restrict results if fees are outstanding
            </label>
          </div>
        )}

        {tab === 'payroll' && (
          <div className="bg-white rounded-xl border p-6 space-y-4">
            <h3 className="font-semibold text-school-navy text-lg">Attendance deductions</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Late (₦)</label>
                <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.lateDeductionDefault || 0} onChange={(e) => setSettings({ ...settings, lateDeductionDefault: Number(e.target.value) })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Absence (₦)</label>
                <input type="number" className="w-full border rounded-lg px-3 py-2 text-sm" value={settings.absenceDeductionDefault || 0} onChange={(e) => setSettings({ ...settings, absenceDeductionDefault: Number(e.target.value) })} />
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3">
          <button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-6 py-2.5 rounded-lg disabled:opacity-60">
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            Save settings
          </button>
          {savedMsg && <span className="text-sm text-green-700 font-medium">{savedMsg}</span>}
        </div>
      </div>
    </PortalShell>
  );
}
