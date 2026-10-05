import { NextRequest, NextResponse } from 'next/server';
import {
  isEmailConfigured,
  recoveryEmailAddress,
  sendEmail,
} from '@/lib/email';
import {
  allowRecoveryRequest,
  createRecoveryCode,
  SUPER_ADMIN_ID,
} from '@/lib/recovery';
import { findAccount } from '@/lib/account-store';

const GENERIC_OK =
  'If that email is on file, a verification code has been sent. Check your inbox.';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '')
    .trim()
    .toLowerCase();

  if (!email || !email.includes('@')) {
    return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: 'This option is not available right now. Contact the school office.' },
      { status: 503 }
    );
  }

  const expected = recoveryEmailAddress();
  if (email !== expected) {
    return NextResponse.json({ ok: true, message: GENERIC_OK });
  }

  if (!allowRecoveryRequest(email)) {
    return NextResponse.json(
      { error: 'Too many attempts. Please try again later.' },
      { status: 429 }
    );
  }

  const acc = await findAccount(SUPER_ADMIN_ID);
  if (!acc || acc.role !== 'super_admin') {
    return NextResponse.json({ ok: true, message: GENERIC_OK });
  }

  const { code, expiresAt } = await createRecoveryCode();

  const sent = await sendEmail({
    to: email,
    subject: 'Sarki Mudi Academy — verification code',
    text: [
      'Your verification code is:',
      '',
      code,
      '',
      'This code expires in 15 minutes.',
      'If you did not request this, you can ignore this email.',
      '',
      'Sarki Mudi Academy',
    ].join('\n'),
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:420px;line-height:1.5">
        <p>Your verification code is:</p>
        <p style="font-size:28px;letter-spacing:0.2em;font-weight:700">${code}</p>
        <p style="color:#64748b;font-size:14px">Expires in 15 minutes.</p>
        <p style="color:#64748b;font-size:13px">If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });

  if (!sent.ok) {
    return NextResponse.json(
      { error: 'Could not send the code. Please try again later.' },
      { status: 502 }
    );
  }

  void expiresAt;
  return NextResponse.json({ ok: true, message: GENERIC_OK });
}
