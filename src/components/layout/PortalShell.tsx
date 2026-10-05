'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Sidebar } from './Sidebar';
import { Menu, Bell } from 'lucide-react';
import type { UserRole, Section } from '@/types';
import type { ElevatedPower } from '@/lib/permissions';

interface PortalShellProps {
  role: UserRole;
  fullName: string;
  userId: string;
  children: React.ReactNode;
  title?: string;
  section?: Section | null;
  grantedPowers?: ElevatedPower[];
}

export function PortalShell({
  role,
  fullName,
  userId,
  children,
  title,
  section: sectionProp,
  grantedPowers: powersProp,
}: PortalShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [section, setSection] = useState<Section | null>(sectionProp ?? null);
  const [grantedPowers, setGrantedPowers] = useState<ElevatedPower[]>(powersProp || []);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith('/change-password')) return;
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated && d.mustChangePassword) {
          router.replace('/change-password');
        }
        if (d.authenticated) {
          if (d.section === 'conventional' || d.section === 'islamiyya') setSection(d.section);
          if (Array.isArray(d.grantedPowers)) setGrantedPowers(d.grantedPowers);
        }
      })
      .catch(() => {});
  }, [router, pathname]);

  useEffect(() => {
    let cancelled = false;
    async function loadUnread() {
      try {
        const seenRaw =
          typeof window !== 'undefined' ? localStorage.getItem('uba_notif_seen') || '' : '';
        const seen = seenRaw ? Date.parse(seenRaw) : 0;
        let count = 0;

        if (['super_admin', 'proprietor', 'school_admin'].includes(role)) {
          const res = await fetch('/api/requests');
          const data = await res.json();
          const reqs = Array.isArray(data.requests) ? data.requests : [];
          count += reqs.filter((r: { status: string; createdAt?: string }) => {
            if (r.status !== 'new') return false;
            if (!seen) return true;
            const t = r.createdAt ? Date.parse(r.createdAt) : 0;
            return !t || t > seen;
          }).length;
        }

        const aRes = await fetch('/api/announcements');
        const aData = await aRes.json();
        const anns = Array.isArray(aData.announcements) ? aData.announcements : [];
        count += anns.filter((a: { createdAt?: string }) => {
          if (!a.createdAt) return false;
          const t = Date.parse(a.createdAt);
          if (!t) return false;
          if (!seen) return Date.now() - t < 7 * 24 * 60 * 60 * 1000;
          return t > seen;
        }).length;

        if (!cancelled) setUnread(count);
      } catch {
        if (!cancelled) setUnread(0);
      }
    }
    loadUnread();
    return () => {
      cancelled = true;
    };
  }, [role, pathname]);

  /* Mark portal content blocks for scroll reveal after paint */
  useEffect(() => {
    const root = document.getElementById('portal-main');
    if (!root) return;
    const nodes = root.querySelectorAll(
      ':scope > div > *:not(.no-reveal), :scope > section, :scope > article, :scope > form'
    );
    nodes.forEach((el, i) => {
      if (el.classList.contains('reveal')) return;
      el.classList.add('reveal');
      if (i > 0 && i < 5) el.classList.add(`reveal-delay-${Math.min(i, 4)}`);
    });
  }, [pathname, children]);

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      <div className="hidden lg:flex">
        <Sidebar
          role={role}
          fullName={fullName}
          userId={userId}
          section={section}
          grantedPowers={grantedPowers}
        />
      </div>
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-school-navy/40 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-y-0 left-0 shadow-2xl">
            <Sidebar
              role={role}
              fullName={fullName}
              userId={userId}
              section={section}
              grantedPowers={grantedPowers}
              onClose={() => setSidebarOpen(false)}
            />
          </div>
        </div>
      )}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white/90 backdrop-blur-sm border-b border-slate-200/80 px-4 py-2.5 flex items-center gap-3 shrink-0 no-print">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden -ml-1.5 rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 active:scale-95"
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <div className="flex-1 min-w-0">
            {title && (
              <h1 className="text-base md:text-lg font-semibold tracking-tight text-school-navy truncate">
                {title}
              </h1>
            )}
          </div>
          <Link
            href="/portal/notifications"
            className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-school-navy active:scale-95"
            title="Notifications"
            aria-label="Open notifications"
          >
            <Bell size={20} />
            {unread > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </Link>
        </header>
        <main id="portal-main" className="flex-1 overflow-y-auto p-4 md:p-6">
          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
