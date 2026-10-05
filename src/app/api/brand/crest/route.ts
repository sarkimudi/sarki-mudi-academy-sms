import { NextResponse } from 'next/server';

/** Redirect to static crest in public/brand */
export async function GET() {
  return NextResponse.redirect(new URL('/brand/logo.png', process.env.NEXT_PUBLIC_SITE_URL || 'https://uthmanbinaffan.vercel.app'), 308);
}
