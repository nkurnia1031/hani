import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  OWNER_SESSION_COOKIE,
  initializeOwnerAndWipePresets,
  readStore,
  sessionCookieOptions,
  verifySessionToken,
} from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await readStore();
  const cookieStore = await cookies();
  const token = cookieStore.get(OWNER_SESSION_COOKIE)?.value;
  const authedEmail = verifySessionToken(token, store);
  return NextResponse.json({
    initialized: store.initialized,
    isOwner: Boolean(authedEmail),
    ownerEmail: authedEmail ?? null,
  });
}

export async function POST(req: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await req.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(OWNER_SESSION_COOKIE)?.value;
  const result = await initializeOwnerAndWipePresets({
    email: String(body?.email ?? ''),
    password: String(body?.password ?? ''),
    sessionToken: token,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  const res = NextResponse.json({
    ok: true,
    initialized: true,
    email: result.email,
    board: result.board,
  });
  res.cookies.set({ ...sessionCookieOptions(), value: result.token });
  return res;
}
