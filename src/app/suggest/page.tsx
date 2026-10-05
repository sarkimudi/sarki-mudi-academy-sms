'use client';
import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';

export default function SuggestPage() {
  const [type, setType] = useState('suggestion');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          title,
          message,
          isAnonymous: anonymous,
          senderContact: contact || undefined,
          publicSubmit: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit at this time');
      setDone(true);
      setTitle('');
      setMessage('');
      setContact('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit at this time');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <Logo size="sm" />
          <Link href="/" className="text-sm text-school-navy font-medium">
            Home
          </Link>
        </div>
      </header>
      <main className="max-w-xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-school-navy mb-2">Suggestions Box</h1>
        <p className="text-sm text-slate-600 mb-6">
          Share a suggestion, enquiry, or concern with school management.
          You may submit anonymously if you prefer.
        </p>

        {done ? (
          <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center space-y-3">
            <p className="font-semibold text-green-800">Thank you for your message.</p>
            <p className="text-sm text-green-700">
              It has been received and will be reviewed by school management in due course.
            </p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="text-sm text-school-navy font-medium underline"
            >
              Submit another message
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="bg-white rounded-xl border p-6 space-y-4 shadow-sm">
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <div>
              <label className="block text-sm font-medium mb-1">Nature of message</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
              >
                <option value="suggestion">Suggestion</option>
                <option value="complaint">Concern</option>
                <option value="request">Enquiry / Request</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Subject *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Brief subject"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Your message *</label>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Please write your message here…"
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="w-4 h-4"
              />
              Submit anonymously
            </label>
            <div>
              <label className="block text-sm font-medium mb-1">Contact (optional)</label>
              <input
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                placeholder="Phone or email, if a reply is needed"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full bg-school-navy text-white font-semibold rounded-lg py-3 text-sm disabled:opacity-60"
            >
              {saving ? 'Submitting…' : 'Submit message'}
            </button>
            <p className="text-xs text-slate-500 text-center">
              Your message will be treated with care and confidentiality by school management.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
