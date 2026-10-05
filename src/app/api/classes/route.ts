import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { demoStore } from '@/lib/demo-store';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ classes: (demoStore as any).getClasses() });
}
