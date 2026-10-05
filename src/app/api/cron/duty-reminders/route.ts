import { NextRequest, NextResponse } from 'next/server';
import { dutyStore } from '@/lib/duty-store';

/**
 * Vercel Cron: duty reminders for tomorrow.
 * Schedule: 0 17 * * * (17:00 UTC ≈ 18:00 Africa/Lagos).
 * Protect with CRON_SECRET.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization');
  if (secret && auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const date = tomorrow.toISOString().slice(0, 10);
  const list = dutyStore
    .list({ date })
    .filter((a) => a.status === 'scheduled' || a.status === 'confirmed');

  const keys = list.map((a) => `dutyReminder:${a.id}:${date}`);

  return NextResponse.json({
    ok: true,
    date,
    reminders: list.length,
    dedupeKeys: keys,
    message: 'Duty reminder job ran (wire push/SMS/email in production).',
  });
}
