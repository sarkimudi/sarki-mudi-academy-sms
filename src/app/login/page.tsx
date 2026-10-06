'use client';
import { useState, FormEvent } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';

export default function LoginPage() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId.trim(), password, staySignedIn }),
      });
      let data: {
        error?: string;
        role?: string;
        mustChangePassword?: boolean;
      } = {};
      try {
        data = await res.json();
      } catch {
        setError('Server returned an invalid response. Please try again.');
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setError(data.error || 'Account not found or incorrect password');
        setLoading(false);
        return;
      }
      // Hard navigation avoids client router races after setting the session cookie
      if (data.mustChangePassword) {
        window.location.href = '/change-password';
        return;
      }
      const role = data.role || '';
      if (role === 'parent') window.location.href = '/portal/parent';
      else if (role === 'student') window.location.href = '/portal/student';
      else if (role === 'teacher') window.location.href = '/portal/teacher';
      else window.location.href = '/portal/dashboard';
    } catch {
      setError('Unable to connect. Please check your internet and try again.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-school-navy relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06] animate-dot-drift"
        style={{
          backgroundImage:
            'radial-gradient(circle at 30% 20%, #D4A017 0%, transparent 50%), radial-gradient(circle at 70% 80%, #7192BA 0%, transparent 45%)',
        }}
      />

      <header className="relative z-10 py-8 px-4 flex justify-center animate-fade-up">
        <Link
          href="/"
          className="rounded-xl transition duration-150 hover:opacity-95 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-school-gold focus-visible:ring-offset-2 focus-visible:ring-offset-school-navy"
          title="Back to home"
        >
          <Logo size="lg" variant="light" />
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-start sm:items-center justify-center px-4 pb-12">
        <div className="w-full max-w-[400px] animate-fade-up delay-200">
          <div className="overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/20">
            <div className="border-b border-slate-100 px-6 pt-6 pb-5 text-center">
              <h1 className="text-lg font-bold text-school-navy tracking-tight">Portal Login</h1>
              <p className="mt-1 text-sm text-slate-500">Staff, parents and students</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="userId" className="mb-1.5 block text-sm font-medium text-slate-700">
                  User ID or Email
                </label>
                <input
                  id="userId"
                  type="text"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="SMA/STF/0003 or name@email.com"
                  autoComplete="username"
                  className="input-field"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="input-field pr-11"
                    required
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 active:scale-95"
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none py-0.5">
                <input
                  type="checkbox"
                  checked={staySignedIn}
                  onChange={(e) => setStaySignedIn(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-school-navy focus:ring-school-gold"
                  disabled={loading}
                />
                <span className="text-sm text-slate-600">Stay signed in</span>
              </label>

              <button type="submit" disabled={loading} className="btn-navy w-full mt-1">
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Signing in…
                  </>
                ) : (
                  <>
                    <LogIn size={18} />
                    Sign In
                  </>
                )}
              </button>
            </form>

            <div className="border-t border-slate-100 px-6 py-4 text-center space-y-2">
              <Link
                href="/recover"
                className="block text-sm text-slate-500 hover:text-school-navy transition"
              >
                Forgot password?
              </Link>
              <Link
                href="/"
                className="block text-sm font-medium text-school-navy hover:text-school-gold transition"
              >
                ← Back to home
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
