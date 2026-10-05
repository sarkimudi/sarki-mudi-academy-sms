import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const children = session.role === 'parent' ? ['SMA/STU/0001'] : [];
  if (session.role === 'student') children.push(session.userId);
  if (['super_admin', 'school_admin'].includes(session.role)) {
    children.push('SMA/STU/0001', 'SMA/STU/0002', 'SMA/STU/0003');
  }
  const results = (demoStore as any).getParentResults(children, true);
  return NextResponse.json({ results, children });
}
