import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { SCHOOL } from '@/lib/school';
import { Phone, MapPin, Mail, ArrowLeft } from 'lucide-react';

export default function ContactPage() {
  const phones = SCHOOL.phones;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-school-green-100/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[4.25rem] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <Logo size="lg" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-school-green"
          >
            <ArrowLeft size={16} />
            Home
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="bg-school-green-800 text-white py-12 md:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Contact</h1>
            <p className="mt-2 text-white/70 text-sm max-w-lg">
              Reach Sarki Mudi Academy in Kamba.
            </p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="grid md:grid-cols-3 gap-8 md:gap-10">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-school-green-50 text-school-green">
                <MapPin size={20} />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">Address</h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Nahuta Area, Bayan Filin Sukuwa
                <br />
                Kamba, Kebbi State
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-school-green-50 text-school-green">
                <Phone size={20} />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">Phone</h2>
              <ul className="mt-2 space-y-1.5">
                {phones.map((p) => (
                  <li key={p}>
                    <a href={`tel:${p}`} className="text-sm text-slate-600 hover:text-school-green">
                      {p}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-school-green-50 text-school-green">
                <Mail size={20} />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-slate-900">Email</h2>
              <a
                href={`mailto:${SCHOOL.email}`}
                className="mt-2 inline-block text-sm text-slate-600 break-all hover:text-school-green"
              >
                {SCHOOL.email}
              </a>
            </div>
          </div>

          <div className="mt-10 rounded-2xl border border-school-green-100 bg-school-green-50/50 p-6 md:p-8">
            <h2 className="text-sm font-semibold text-slate-900">Bank details</h2>
            <dl className="mt-3 grid sm:grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="text-slate-500">Account name</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{SCHOOL.bank.accountName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Bank</dt>
                <dd className="mt-0.5 font-medium text-slate-800">{SCHOOL.bank.bankName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Account number</dt>
                <dd className="mt-0.5 font-medium text-slate-800 tracking-wide">
                  {SCHOOL.bank.accountNumber}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </main>

      <footer className="bg-school-green-900 border-t border-white/5 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 text-center text-[13px] text-white/45">
          © {new Date().getFullYear()} Sarki Mudi Academy
        </div>
      </footer>
    </div>
  );
}
