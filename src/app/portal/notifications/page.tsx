'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { Bell, MessageSquare, Megaphone } from 'lucide-react';

export default function NotificationsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [items, setItems] = useState<
    { id: string; title: string; body: string; href?: string; when: string }[]
  >([]);

  useEffect(() => {
    try {
      localStorage.setItem('sma_notif_seen', new Date().toISOString());
    } catch {}

    fetch('/api/auth/session')
      .then((r) => r.json())
      .then(async (d) => {
        if (!d.authenticated) {
          router.replace('/login');
          return;
        }
        setSession(d);

        const list: { id: string; title: string; body: string; href?: string; when: string }[] = [];

        if (['super_admin', 'proprietor', 'school_admin'].includes(d.role)) {
          try {
            const res = await fetch('/api/requests');
            const data = await res.json();
            const reqs = data.requests || [];
            const fresh = reqs.filter((r: { status: string }) => r.status === 'new');
            for (const r of fresh.slice(0, 10)) {
              list.push({
                id: r.id,
                title: 'New feedback',
                body: r.title,
                href: '/portal/requests',
                when: r.createdAt ? new Date(r.createdAt).toLocaleString() : '',
              });
            }
          } catch {}
        }

        try {
          const aRes = await fetch('/api/announcements');
          const aData = await aRes.json();
          const anns = Array.isArray(aData.announcements) ? aData.announcements : [];
          for (const a of anns.slice(0, 8)) {
            list.push({
              id: a.id || `a-${list.length}`,
              title: a.title || 'Announcement',
              body: a.message || '',
              href: d.role === 'teacher' ? '/portal/teacher/announcements' : '/portal/announcements',
              when: a.createdAt ? new Date(a.createdAt).toLocaleString() : '',
            });
          }
        } catch {}

        setItems(list);
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>
    );
  }

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Notifications">
      <div className="max-w-2xl space-y-4">
        {items.length === 0 && (
          <div className="bg-white rounded-xl border p-10 text-center text-slate-400">
            <Bell className="mx-auto mb-2 opacity-40" size={32} />
            <p>No notifications</p>
          </div>
        )}

        <div className="space-y-2">
          {items.map((n) => (
            <div key={n.id} className="bg-white rounded-xl border p-4 flex gap-3">
              <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center shrink-0">
                {n.href === '/portal/requests' ? <MessageSquare size={18} /> : <Megaphone size={18} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-school-navy text-sm">{n.title}</p>
                <p className="text-sm text-slate-600 mt-0.5">{n.body}</p>
                <p className="text-xs text-slate-400 mt-1">{n.when}</p>
                {n.href && (
                  <Link href={n.href} className="inline-block mt-2 text-sm text-school-navy font-medium underline">
                    Open
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
