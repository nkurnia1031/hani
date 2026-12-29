import { NextResponse } from 'next/server';
import { loginOwner, sessionCookieOptions } from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const result = await loginOwner({
    email: String(body?.email ?? ''),
    password: String(body?.password ?? ''),
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  const res = NextResponse.json({ ok: true, email: result.email });
  res.cookies.set({ ...sessionCookieOptions(), value: result.token });
  return res;
}
