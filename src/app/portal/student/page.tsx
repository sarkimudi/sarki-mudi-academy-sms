'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import type { UserRole } from '@/types';
import { BookOpen, Clock, FileText } from 'lucide-react';

export default function StudentDashboard() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login'); else setSession(d);
    }).catch(() => router.replace('/login'));
  }, [router]);
  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;
  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Student Portal">
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-school-navy to-school-navy-600 rounded-xl p-6 text-white">
          <h2 className="text-xl font-bold">Welcome, {session.fullName}</h2>
          <p className="text-white/70 text-sm mt-1">{session.userId} · Your academic information</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: 'My Results', href: '/portal/student/results', icon: FileText, desc: 'View approved results' },
            { label: 'Attendance', href: '/portal/student/attendance', icon: Clock, desc: 'Days present / absent' },
            { label: 'Subjects', href: '#', icon: BookOpen, desc: 'Class subjects' },
          ].map(c => (
            <a key={c.label} href={c.href} className="bg-white rounded-xl border p-5 hover:shadow-md transition">
              <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center mb-3"><c.icon size={20}/></div>
              <p className="font-bold text-school-navy">{c.label}</p>
              <p className="text-xs text-slate-500 mt-1">{c.desc}</p>
            </a>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
