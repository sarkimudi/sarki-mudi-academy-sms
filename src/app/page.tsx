import Link from 'next/link';
import Image from 'next/image';
import { Logo } from '@/components/Logo';
import { SCHOOL } from '@/lib/school';
import { HomeGallery } from '@/components/HomeGallery';
import {
  Phone,
  MapPin,
  Mail,
  ArrowRight,
  MessageSquare,
  BookOpen,
  Moon,
} from 'lucide-react';

export default function HomePage() {
  const phones = SCHOOL.phones;

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <div className="bg-school-green-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[13px]">
          <a
            href={`tel:${phones[0]}`}
            className="inline-flex items-center gap-1.5 text-white/90 hover:text-white transition-colors duration-200"
          >
            <Phone size={13} className="shrink-0 opacity-80" />
            <span className="tracking-wide">{phones[0]}</span>
          </a>
          <Link
            href="/login"
            className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-school-green-800 transition duration-150 hover:bg-school-green-50 active:scale-[0.97]"
          >
            Portal Login
          </Link>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-school-green-100/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[4.25rem] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0 rounded-lg focus-visible:ring-2 focus-visible:ring-school-green">
            <Logo size="lg" />
          </Link>
          <nav className="hidden md:flex items-center gap-0.5 text-[13px] font-medium text-slate-600">
            <Link href="/" className="rounded-md px-3 py-2 text-school-green font-semibold">
              Home
            </Link>
            <Link href="/fees" className="rounded-md px-3 py-2 hover:text-school-green transition-colors duration-150">
              Fees
            </Link>
            <Link href="/suggest" className="rounded-md px-3 py-2 hover:text-school-green transition-colors duration-150">
              Suggestions Box
            </Link>
            <Link href="/contact" className="rounded-md px-3 py-2 hover:text-school-green transition-colors duration-150">
              Contact
            </Link>
            <Link
              href="/login"
              className="ml-2 rounded-full border border-school-green/30 bg-school-green-50 px-3.5 py-2 text-school-green-800 font-semibold transition duration-150 hover:bg-school-green-100 active:scale-[0.97]"
            >
              Login
            </Link>
          </nav>
          <Link
            href="/login"
            className="md:hidden rounded-full bg-school-green px-3 py-2 text-xs font-semibold text-white active:scale-[0.97]"
          >
            Login
          </Link>
        </div>
      </header>

      <section
        className="relative isolate overflow-hidden text-white"
        style={{ backgroundImage: 'linear-gradient(to top, #4A0A0A 0%, #2C0404 55%, #1A0202 100%)' }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-50 animate-hero-wave"
          aria-hidden
          style={{
            backgroundImage:
              'radial-gradient(80% 55% at 30% 88%, rgba(255,255,255,0.12), transparent 72%), radial-gradient(circle at 78% 18%, rgba(255,255,255,0.08) 0%, transparent 40%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14] animate-dot-drift"
          aria-hidden
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.55) 1.2px, transparent 1.2px)',
            backgroundSize: '28px 28px',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 md:pt-20 md:pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 text-center lg:text-left">
              <h1 className="text-[2.15rem] sm:text-4xl md:text-5xl font-bold tracking-tight text-white leading-[1.1] animate-fade-up">
                Sarki Mudi Academy
              </h1>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-white/65 animate-fade-up delay-100">
                Kamba · Kebbi State
              </p>
              <p className="mt-4 text-base sm:text-lg text-white/90 max-w-md mx-auto lg:mx-0 leading-relaxed animate-fade-up delay-200">
                Education for a brighter tomorrow.
              </p>
              <p className="mt-2 text-sm text-white/55 animate-fade-up delay-300">Conventional and Islamiyya under one roof</p>
              <p className="mt-1 text-sm text-white/45 italic animate-fade-up delay-300">{SCHOOL.motto}</p>

              <div className="mt-9 flex flex-col sm:flex-row gap-3 justify-center lg:justify-start animate-fade-up delay-400">
                <Link href="/login" className="btn-outline-green min-w-[10.5rem]">
                  Access Portal
                  <ArrowRight size={17} strokeWidth={2.25} />
                </Link>
                <Link href="/suggest" className="btn-ghost-light min-w-[10.5rem]">
                  <MessageSquare size={17} />
                  Suggestions Box
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end animate-fade-up delay-300">
              <div className="relative animate-float">
                <div className="absolute -inset-8 rounded-[2rem] bg-white/10 blur-2xl" aria-hidden />
                <div className="relative rounded-[1.75rem] border border-school-gold-400/40 bg-white p-8 sm:p-11 shadow-2xl shadow-black/30">
                  <Image
                    src={SCHOOL.logoSmall}
                    alt={SCHOOL.name}
                    width={180}
                    height={180}
                    className="object-contain mx-auto"
                    priority
                  />
                  <p className="mt-6 text-center text-lg sm:text-xl font-bold tracking-tight text-school-navy-900">Sarki Mudi Academy</p>
                  <p className="mt-1.5 text-center text-xs uppercase tracking-widest text-school-gold-600">Education · Character · Future</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 md:py-20 bg-[#F7FAF8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-2 gap-5">
            <article className="reveal reveal-delay-1 rounded-2xl border border-slate-200/90 bg-white p-7 md:p-8 shadow-sm transition duration-300 ease-out hover:-translate-y-1.5 hover:border-school-green-200 hover:shadow-lg">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-school-green-50 text-school-green">
                  <BookOpen size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-slate-900">Conventional</h3>
                    <span className="shrink-0 rounded-full bg-school-green-50 px-2.5 py-1 text-[11px] font-semibold text-school-green-800">Mon–Fri</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Nursery and Primary — a full academic programme with discipline and character.
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {['Nursery', 'Primary'].map((label) => (
                      <li key={label} className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>

            <article className="reveal reveal-delay-2 rounded-2xl border border-school-green-100 bg-white p-7 md:p-8 shadow-sm transition duration-300 ease-out hover:-translate-y-1.5 hover:border-school-green-200 hover:shadow-lg">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-school-green-50 text-school-green">
                  <Moon size={22} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-slate-900">Islamiyya</h3>
                    <span className="shrink-0 rounded-full bg-school-green-100 px-2.5 py-1 text-[11px] font-semibold text-school-green-800">Sat–Wed</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Hanan, Rauda and Ibtidaiyyah — Islamic learning with the same care for values and progress.
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {['Hanan', 'Rauda', 'Ibtidaiyyah'].map((label) => (
                      <li key={label} className="rounded-full border border-school-green-100 bg-school-green-50/60 px-2.5 py-1 text-xs font-medium text-school-green-900">
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <HomeGallery />

      <section className="reveal border-y border-slate-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 grid sm:grid-cols-3 gap-6">
          <Link href="/fees" className="group flex flex-col gap-1 rounded-xl p-2 transition-colors duration-150 hover:bg-school-green-50/60">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Fees</span>
            <span className="text-sm font-semibold text-slate-900 group-hover:text-school-green transition-colors">School fee structure</span>
          </Link>
          <Link href="/suggest" className="group flex flex-col gap-1 rounded-xl p-2 transition-colors duration-150 hover:bg-school-green-50/60">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Community</span>
            <span className="text-sm font-semibold text-slate-900 group-hover:text-school-green transition-colors">Suggestions Box</span>
          </Link>
          <Link href="/contact" className="group flex flex-col gap-1 rounded-xl p-2 transition-colors duration-150 hover:bg-school-green-50/60">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Reach us</span>
            <span className="text-sm font-semibold text-slate-900 group-hover:text-school-green transition-colors">Contact details</span>
          </Link>
        </div>
      </section>

      <section className="reveal py-14 md:py-16 bg-school-green-800 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/55 mb-8">Contact</p>
          <div className="grid sm:grid-cols-3 gap-10">
            <div className="flex gap-3 reveal-delay-1">
              <MapPin className="text-school-green-200 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-sm font-semibold">Address</p>
                <p className="mt-1.5 text-sm text-white/70 leading-relaxed">
                  Nahuta Area, Bayan Filin Sukuwa
                  <br />
                  Kamba, Kebbi State
                </p>
              </div>
            </div>
            <div className="flex gap-3 reveal-delay-2">
              <Phone className="text-school-green-200 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-sm font-semibold">Phone</p>
                <ul className="mt-1.5 space-y-1">
                  {phones.map((p) => (
                    <li key={p}>
                      <a href={`tel:${p}`} className="text-sm text-white/70 hover:text-white transition-colors duration-150">{p}</a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="flex gap-3 reveal-delay-3">
              <Mail className="text-school-green-200 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-sm font-semibold">Email</p>
                <a href={`mailto:${SCHOOL.email}`} className="mt-1.5 inline-block text-sm text-white/70 break-all hover:text-white transition-colors duration-150">
                  {SCHOOL.email}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-school-green-900 border-t border-white/5 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-[13px] text-white/45">© {new Date().getFullYear()} Sarki Mudi Academy</p>
          <p className="text-[12px] text-white/35 italic">{SCHOOL.motto}</p>
        </div>
      </footer>
    </div>
  );
}
