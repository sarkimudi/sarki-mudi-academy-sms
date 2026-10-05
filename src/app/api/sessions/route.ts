import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getSingleton, saveSingleton } from '@/lib/school-data';
import type { SessionRecord } from '@/types';

type SessionsData = {
  sessions: SessionRecord[];
  currentSessionName?: string;
  currentTermName?: string;
};

async function load(): Promise<SessionsData> {
  const data = await getSingleton('settings');
  const sessions = (data?.sessions as SessionRecord[]) || [];
  return {
    sessions,
    currentSessionName: (data?.currentSessionName as string) || '',
    currentTermName: (data?.currentTermName as string) || '',
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const data = await load();
  return NextResponse.json({
    sessions: data.sessions,
    currentSessionName: data.currentSessionName,
    currentTermName: data.currentTermName,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const body = await req.json();
  const existing = await getSingleton('settings');
  const base = { ...(existing || {}) };

  if (body.action === 'add_session') {
    const name = String(body.name || '').trim();
    if (!name) return NextResponse.json({ error: 'name required' }, { status: 400 });
    const sessions = Array.isArray(base.sessions) ? [...(base.sessions as SessionRecord[])] : [];
    const id = `sess-${Date.now()}`;
    const rec: SessionRecord = {
      id,
      name,
      startDate: body.startDate || '',
      endDate: body.endDate || '',
      status: 'active',
      isCurrent: sessions.length === 0,
      terms: [
        {
          name: 'First Term',
          order: 1,
          startDate: body.term1Start || '',
          endDate: body.term1End || '',
          isCurrent: sessions.length === 0,
        },
        {
          name: 'Second Term',
          order: 2,
          startDate: body.term2Start || '',
          endDate: body.term2End || '',
          isCurrent: false,
        },
        {
          name: 'Third Term',
          order: 3,
          startDate: body.term3Start || '',
          endDate: body.term3End || '',
          isCurrent: false,
        },
      ],
    };
    if (rec.isCurrent) {
      for (const s of sessions) {
        s.isCurrent = false;
        s.terms = s.terms.map((t) => ({ ...t, isCurrent: false }));
      }
      base.currentSessionName = name;
      base.currentTermName = 'First Term';
    }
    sessions.push(rec);
    base.sessions = sessions;
    await saveSingleton('settings', base);
    return NextResponse.json({ ok: true, session: rec });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!['super_admin', 'school_admin'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { sessionId, termOrder } = await req.json();
  const existing = await getSingleton('settings');
  const base = { ...(existing || {}) };
  const sessions = Array.isArray(base.sessions) ? [...(base.sessions as SessionRecord[])] : [];

  let updated: SessionRecord | null = null;
  for (const s of sessions) {
    const isTarget = s.id === sessionId;
    s.isCurrent = isTarget;
    s.terms = s.terms.map((t) => {
      const cur = isTarget && t.order === termOrder;
      if (cur) {
        base.currentSessionName = s.name;
        base.currentTermName = t.name;
      }
      return { ...t, isCurrent: cur };
    });
    if (isTarget) updated = s;
  }

  base.sessions = sessions;
  await saveSingleton('settings', base);
  return NextResponse.json({ session: updated });
}
