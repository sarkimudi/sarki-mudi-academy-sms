import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { generateQuestions, TOPICS, type QType } from '@/lib/question-generator';

const ALLOWED = ['super_admin', 'school_admin', 'staff_admin', 'teacher'];

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!ALLOWED.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  return NextResponse.json({ topics: TOPICS });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!ALLOWED.includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const topicId = String(body.topicId || 'gen_health');
    const customTopic = body.customTopic ? String(body.customTopic).slice(0, 120) : undefined;
    const count = Math.min(20, Math.max(1, Number(body.count) || 5));
    let types: QType[] = Array.isArray(body.types)
      ? body.types.filter((t: string) => ['objective', 'true_false', 'essay'].includes(t))
      : ['objective', 'true_false', 'essay'];
    if (types.length === 0) types = ['objective', 'true_false', 'essay'];

    const questions = generateQuestions({ topicId, types, count, customTopic });
    const topic = TOPICS.find((t) => t.id === topicId);

    return NextResponse.json({
      ok: true,
      topic: topic || { id: topicId, label: customTopic || topicId, subject: 'General' },
      questions,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Could not generate' }, { status: 500 });
  }
}
