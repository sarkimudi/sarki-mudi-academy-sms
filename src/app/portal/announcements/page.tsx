'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, Announcement } from '@/types';
import { Plus, Megaphone, X } from 'lucide-react';

export default function AnnouncementsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [list, setList] = useState<Announcement[]>([]);
  const [show, setShow] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [target, setTarget] = useState('all');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session').then(r => r.json()).then(d => {
      if (!d.authenticated) router.replace('/login');
      else { setSession(d); load(); }
    }).catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch('/api/announcements').then(r => r.json()).then(d => setList(d.announcements || []));
  }

  async function publish(e: FormEvent) {
    e.preventDefault(); setSaving(true);
    await fetch('/api/announcements', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, message, target }),
    });
    setShow(false); setTitle(''); setMessage(''); setSaving(false); load();
  }

  const canPublish = session && ['super_admin','school_admin','teacher'].includes(session.role);
  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Announcements">
      <div className="space-y-4 max-w-3xl">
        {canPublish && (
          <button onClick={() => setShow(true)} className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm">
            <Plus size={18}/> New Announcement
          </button>
        )}
        <div className="space-y-3">
          {list.length === 0 && <p className="text-slate-400 text-center py-8">No announcements</p>}
          {list.map(a => (
            <div key={a.id} className="bg-white rounded-xl border p-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center shrink-0"><Megaphone size={20}/></div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-school-navy">{a.title}</h3>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{a.message}</p>
                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-400">
                    <span className="px-2 py-0.5 bg-slate-100 rounded-full capitalize">{a.target}</span>
                    <span>{a.publishedByName}</span>
                    <span>{formatDate(a.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)}/>
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center"><h2 className="text-lg font-bold text-school-navy">New Announcement</h2>
              <button onClick={() => setShow(false)}><X size={20}/></button></div>
            <form onSubmit={publish} className="space-y-4">
              <div><label className="block text-sm font-medium mb-1">Title *</label>
                <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
              <div><label className="block text-sm font-medium mb-1">Message *</label>
                <textarea required rows={4} value={message} onChange={e => setMessage(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm"/></div>
              <div><label className="block text-sm font-medium mb-1">Audience</label>
                <select value={target} onChange={e => setTarget(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="all">All users</option>
                  <option value="teachers">Teachers only</option>
                  <option value="parents">Parents only</option>
                  <option value="students">Students only</option>
                </select></div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShow(false)} className="flex-1 border rounded-lg py-2.5 text-sm">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60">{saving?'Publishing...':'Publish'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
