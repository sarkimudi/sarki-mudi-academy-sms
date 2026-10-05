'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { Loader2, KeyRound, Mail } from 'lucide-react';

export default function RecoverPage() {
  const router = useRouter();
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/recover/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send code');
      } else {
        setMsg(data.message || 'If that email is on file, a code has been sent.');
        setStep('code');
      }
    } catch {
      setError('Unable to connect. Try again.');
    }
    setLoading(false);
  }

  async function confirmReset(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMsg('');
    if (newPassword !== confirm) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/recover/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update password');
      } else {
        setMsg(data.message || 'Password updated. You can sign in now.');
        setTimeout(() => router.push('/login'), 1800);
      }
    } catch {
      setError('Unable to connect. Try again.');
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex flex-col bg-school-navy">
      <header className="py-8 px-4 flex justify-center">
        <Link href="/" className="rounded-xl hover:opacity-95 active:scale-[0.98]">
          <Logo size="lg" variant="light" />
        </Link>
      </header>

      <main className="flex-1 flex items-start sm:items-center justify-center px-4 pb-12">
        <div className="w-full max-w-[400px]">
          <div className="overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/20">
            <div className="border-b border-slate-100 px-6 pt-6 pb-5 text-center">
              <h1 className="text-lg font-bold text-school-navy tracking-tight">Account recovery</h1>
              <p className="mt-1 text-sm text-slate-500">
                Enter the email linked to your account to continue
              </p>
            </div>

            <div className="p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}
              {msg && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800">
                  {msg}
                </div>
              )}

              {step === 'email' ? (
                <form onSubmit={requestCode} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-field"
                      placeholder="Email address"
                      disabled={loading}
                      autoComplete="email"
                    />
                  </div>
                  <button type="submit" disabled={loading} className="btn-navy w-full">
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" /> Sending…
                      </>
                    ) : (
                      <>
                        <Mail size={18} /> Continue
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={confirmReset} className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Verification code
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="input-field tracking-[0.3em] font-mono text-center text-lg"
                      placeholder="000000"
                      disabled={loading}
                      autoComplete="one-time-code"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      New password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-field"
                      disabled={loading}
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Confirm password
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className="input-field"
                      disabled={loading}
                      autoComplete="new-password"
                    />
                  </div>
                  <button type="submit" disabled={loading} className="btn-navy w-full">
                    {loading ? (
                      <>
                        <Loader2 size={18} className="animate-spin" /> Saving…
                      </>
                    ) : (
                      <>
                        <KeyRound size={18} /> Update password
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="w-full text-sm text-slate-500 hover:text-school-navy"
                    onClick={() => {
                      setStep('email');
                      setCode('');
                      setError('');
                      setMsg('');
                    }}
                    disabled={loading}
                  >
                    Start over
                  </button>
                </form>
              )}
            </div>

            <div className="border-t border-slate-100 px-6 py-4 text-center">
              <Link href="/login" className="text-sm font-medium text-school-navy hover:text-school-gold">
                ← Back to login
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
