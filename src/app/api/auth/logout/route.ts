import { NextResponse } from 'next/server';
import { sessionCookieOptions } from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ ...sessionCookieOptions(0), value: '' });
  return res;
}
