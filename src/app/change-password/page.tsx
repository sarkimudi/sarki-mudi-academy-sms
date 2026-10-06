'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { SCHOOL } from '@/lib/school';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [confirmPassword, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [warning, setWarning] = useState('');
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState('');

  useEffect(() => {
    fetch('/api/auth/session')
      .then((r) => r.json())
      .then((d) => {
        if (!d.authenticated) router.replace('/login');
        else setUserId(d.userId || '');
      })
      .catch(() => router.replace('/login'));
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    setWarning('');
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters'); return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match'); return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not change password'); return;
      }
      if (data.warning) setWarning(data.warning);
      setOk(data.message || 'Password updated successfully.');
      // Hard navigate so portal never hits a client router race after cookie refresh
      const delay = data.warning ? 2200 : 600;
      setTimeout(() => {
        window.location.href = '/portal/dashboard';
      }, delay);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-school-navy to-slate-900 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
        <div className="text-center">
          <Image src={SCHOOL.logoSmall} alt="" width={56} height={56} className="mx-auto object-contain" />
          <h1 className="font-bold text-school-navy mt-2">Set your password</h1>
          <p className="text-xs text-slate-500 mt-1">
            {userId ? `Account ${userId}` : ''} · Choose a password only you know (min. 6 characters)
          </p>
        </div>
        {error && <div className="bg-red-50 text-red-700 text-sm rounded-lg px-3 py-2">{error}</div>}
        {ok && <div className="bg-green-50 text-green-700 text-sm rounded-lg px-3 py-2">{ok}</div>}
        {warning && !error && (
          <div className="bg-amber-50 text-amber-800 text-sm rounded-lg px-3 py-2">{warning}</div>
        )}
        <div>
          <label className="text-xs text-slate-500">Current / temporary password</label>
          <input
            type={show ? 'text' : 'password'}
            required
            value={currentPassword}
            onChange={(e) => setCurrent(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-school-gold"
            autoComplete="current-password"
          />
        </div>
        <div>
          <label className="text-xs text-slate-500">New password</label>
          <input
            type={show ? 'text' : 'password'}
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-school-gold"
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="text-xs text-slate-500">Confirm new password</label>
          <input
            type={show ? 'text' : 'password'}
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirm(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-school-gold"
            autoComplete="new-password"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show passwords
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-school-navy text-white py-2.5 text-sm font-semibold hover:opacity-90 disabled:opacity-60"
        >
          {loading ? 'Saving…' : 'Save password'}
        </button>
      </form>
    </div>
  );
}
