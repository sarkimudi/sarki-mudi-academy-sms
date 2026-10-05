import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { DEFAULT_FEE_STRUCTURES, ISLAMIYYA_FLAT_FEE, totalWithIslamiyya } from '@/types';
import { formatCurrency } from '@/lib/utils';

export default function FeesPage() {
  const conventionalReturning = DEFAULT_FEE_STRUCTURES.filter(
    (f) => f.section === 'conventional' && f.category === 'returning'
  );
  const conventionalFresh = DEFAULT_FEE_STRUCTURES.filter(
    (f) => f.section === 'conventional' && f.category === 'fresh_intake'
  );
  const islamiyya = DEFAULT_FEE_STRUCTURES.filter((f) => f.section === 'islamiyya');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Logo size="md" />
          <Link href="/" className="text-sm text-school-navy font-medium">Home</Link>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-6 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-school-navy">School Fees</h1>
          <p className="text-slate-600 mt-1">Current fee packages for Sarki Mudi Academy</p>
        </div>

        <section className="bg-indigo-50 border border-indigo-100 rounded-xl p-5">
          <h2 className="text-lg font-semibold text-indigo-900 mb-1">Islamiyya</h2>
          <p className="text-sm text-indigo-800 mb-3">Flat fee for all Islamiyya students (every class).</p>
          <p className="text-3xl font-bold text-indigo-900">{formatCurrency(ISLAMIYYA_FLAT_FEE)}</p>
          <p className="text-xs text-indigo-700 mt-2">
            Returning and fresh intake · {islamiyya.length} package(s)
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-school-navy mb-1">Conventional — Returning</h2>
          <p className="text-xs text-slate-500 mb-3">Totals shown without Islamiyya and with Islamiyya (+{formatCurrency(ISLAMIYYA_FLAT_FEE)}).</p>
          <div className="space-y-3">
            {conventionalReturning.map((f, i) => (
              <div key={i} className="bg-white rounded-xl border p-4">
                <p className="font-semibold text-school-navy">{f.classRange}</p>
                <p className="text-sm text-slate-500 mb-2">{f.components.map((c) => c.name).join(' + ')}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <span className="text-slate-500">Without Islamiyya: </span>
                    <span className="font-bold text-school-navy">{formatCurrency(f.totalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">With Islamiyya: </span>
                    <span className="font-bold text-indigo-700">{formatCurrency(totalWithIslamiyya(f.totalAmount))}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-school-navy mb-1">Conventional — Fresh Intake</h2>
          <p className="text-xs text-slate-500 mb-3">Includes form fee where applicable.</p>
          <div className="space-y-3">
            {conventionalFresh.map((f, i) => (
              <div key={i} className="bg-white rounded-xl border p-4">
                <p className="font-semibold text-school-navy">{f.classRange}</p>
                <p className="text-sm text-slate-500 mb-2">{f.components.map((c) => c.name).join(' + ')}</p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <div>
                    <span className="text-slate-500">Without Islamiyya: </span>
                    <span className="font-bold text-school-navy">{formatCurrency(f.totalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500">With Islamiyya: </span>
                    <span className="font-bold text-indigo-700">{formatCurrency(totalWithIslamiyya(f.totalAmount))}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="bg-white rounded-xl border p-5 max-w-lg mx-auto">
          <h3 className="font-bold text-school-navy mb-2">Payment Details</h3>
          <p className="text-sm text-slate-600">Account Name: <strong>YAHAYA ABUBAKAR AND YAHAYA ABDULLAHI</strong></p>
          <p className="text-sm text-slate-600">Bank: <strong>Fidelity Bank</strong></p>
          <p className="text-sm text-slate-600">Account Number: <strong className="font-mono text-lg">6900099570</strong></p>
          <p className="text-sm text-slate-600 mt-2">Contact: <strong>08082436915</strong></p>
        </div>
      </main>
    </div>
  );
}
