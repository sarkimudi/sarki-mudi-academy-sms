/**
 * Outbound email via Resend HTTP API (no extra npm package).
 * Set RESEND_API_KEY in Vercel. Optional: EMAIL_FROM, SUPERADMIN_RECOVERY_EMAIL.
 */

import { SCHOOL } from '@/lib/school';

export function recoveryEmailAddress(): string {
  return (
    process.env.SUPERADMIN_RECOVERY_EMAIL ||
    SCHOOL.email ||
    'sarkimudiacademykamba@gmail.com'
  )
    .trim()
    .toLowerCase();
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export async function sendEmail(opts: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) {
    return {
      ok: false,
      error: 'Email is not configured. Add RESEND_API_KEY in Vercel environment variables.',
    };
  }

  const from =
    process.env.EMAIL_FROM?.trim() ||
    'Sarki Mudi Academy <onboarding@resend.dev>';

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [opts.to],
        subject: opts.subject,
        text: opts.text,
        html: opts.html || undefined,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('[email] Resend failed', res.status, body);
      return { ok: false, error: 'Could not send email. Check RESEND_API_KEY and EMAIL_FROM.' };
    }
    return { ok: true };
  } catch (e) {
    console.error('[email] send failed', e);
    return { ok: false, error: 'Could not send email' };
  }
}
