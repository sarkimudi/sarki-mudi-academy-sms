'use client';
import { useEffect, useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PortalShell } from '@/components/layout/PortalShell';
import { formatDate } from '@/lib/utils';
import type { UserRole, RequestSubmission, RequestType } from '@/types';
import { Plus, MessageSquare, X } from 'lucide-react';

const STATUS_COLOR: Record<string, string> = {
  new: 'bg-blue-100 text-blue-700',
  under_review: 'bg-yellow-100 text-yellow-800',
  responded: 'bg-green-100 text-green-700',
  resolved: 'bg-green-100 text-green-700',
  closed: 'bg-slate-100 text-slate-500',
};

const STATUS_LABEL: Record<string, string> = {
  new: 'New',
  under_review: 'Under review',
  responded: 'Responded',
  resolved: 'Resolved',
  closed: 'Closed',
};

export default function RequestsPage() {
  const router = useRouter();
  const [session, setSession] = useState<{ userId: string; role: UserRole; fullName: string } | null>(null);
  const [list, setList] = useState<RequestSubmission[]>([]);
  const [show, setShow] = useState(false);
  const [respondId, setRespondId] = useState<string | null>(null);
  const [response, setResponse] = useState('');
  const [form, setForm] = useState({
    type: 'suggestion' as RequestType,
    title: '',
    message: '',
    isAnonymous: false,
    senderContact: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else {
          setSession(d);
          load();
        }
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  function load() {
    fetch('/api/requests')
      .then((r) => r.json())
      .then((d) => setList(d.requests || []));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch('/api/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setShow(false);
    setForm({ type: 'suggestion', title: '', message: '', isAnonymous: false, senderContact: '' });
    setSaving(false);
    load();
  }

  async function respond(id: string) {
    if (!response.trim()) return;
    await fetch('/api/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, response }),
    });
    setRespondId(null);
    setResponse('');
    load();
  }

  if (!session) return <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-400">Loading...</div>;

  const canRespond = ['super_admin', 'proprietor'].includes(session.role);
  const canSubmit = ['super_admin', 'school_admin', 'staff_admin', 'teacher', 'proprietor'].includes(session.role);

  return (
    <PortalShell role={session.role} fullName={session.fullName} userId={session.userId} title="Feedback inbox">
      <div className="space-y-4 max-w-3xl">
        <p className="text-sm text-slate-600">
          Messages submitted through the public feedback form and internal submissions appear here for
          review by school management.
        </p>

        {canSubmit && (
          <button
            type="button"
            onClick={() => setShow(true)}
            className="inline-flex items-center gap-2 bg-school-navy text-white font-semibold px-4 py-2 rounded-lg text-sm"
          >
            <Plus size={18} /> New message
          </button>
        )}

        <div className="space-y-3">
          {list.length === 0 && (
            <p className="text-center text-slate-400 py-8">No messages in the inbox yet.</p>
          )}
          {list.map((r) => (
            <div key={r.id} className="bg-white rounded-xl border p-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-school-navy/10 text-school-navy flex items-center justify-center shrink-0">
                  <MessageSquare size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-school-navy">{r.title}</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 capitalize">{r.type}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS_COLOR[r.status] || ''}`}>
                      {STATUS_LABEL[r.status] || r.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1 whitespace-pre-wrap">{r.message}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {r.isAnonymous ? 'Anonymous' : r.senderName || 'Staff'} · {formatDate(r.createdAt)}
                    {r.isAnonymous && r.senderContact && canRespond ? ` · ${r.senderContact}` : ''}
                  </p>
                  {r.response && (
                    <div className="mt-3 bg-green-50 border border-green-100 rounded-lg px-3 py-2 text-sm">
                      <p className="font-medium text-green-800 text-xs mb-0.5">Management response</p>
                      <p className="text-green-900">{r.response}</p>
                      <p className="text-xs text-green-600 mt-1">
                        {r.respondedAt && formatDate(r.respondedAt)}
                      </p>
                    </div>
                  )}
                  {canRespond && !r.response && (
                    <div className="mt-3">
                      {respondId === r.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={response}
                            onChange={(e) => setResponse(e.target.value)}
                            rows={2}
                            placeholder="Write the official response…"
                            className="w-full border rounded-lg px-3 py-2 text-sm"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => respond(r.id)}
                              className="bg-school-navy text-white px-3 py-1.5 rounded-lg text-sm font-medium"
                            >
                              Send response
                            </button>
                            <button
                              type="button"
                              onClick={() => setRespondId(null)}
                              className="border px-3 py-1.5 rounded-lg text-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setRespondId(r.id)}
                          className="text-sm text-school-navy font-medium hover:underline"
                        >
                          Reply
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShow(false)} />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-school-navy text-lg">Message to management</h2>
              <button type="button" onClick={() => setShow(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={submit} className="space-y-3">
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as RequestType })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="suggestion">Suggestion</option>
                <option value="request">Enquiry / Request</option>
                <option value="complaint">Concern</option>
                <option value="other">Other</option>
              </select>
              <input
                required
                placeholder="Subject"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={4}
                placeholder="Your message"
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.isAnonymous}
                  onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                  className="w-4 h-4"
                />
                Submit anonymously
              </label>
              {form.isAnonymous && (
                <input
                  placeholder="Optional contact number"
                  value={form.senderContact}
                  onChange={(e) => setForm({ ...form, senderContact: e.target.value })}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              )}
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-school-navy text-white rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Submitting…' : 'Submit message'}
              </button>
            </form>
            <p className="text-xs text-slate-500">
              Your message will be reviewed by school management. You may follow up on the status of
              submissions made under your account.
            </p>
          </div>
        </div>
      )}
    </PortalShell>
  );
}
