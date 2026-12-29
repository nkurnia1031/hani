import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import {
  OWNER_SESSION_COOKIE,
  readStore,
  saveBoardStateAsOwner,
  verifySessionToken,
} from '@/lib/server-store';
import type { BoardState } from '@/types/board';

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
    board: store.board,
  });
}

export async function PUT(req: Request) {
  let body: { board?: BoardState };
  try {
    body = (await req.json()) as { board?: BoardState };
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(OWNER_SESSION_COOKIE)?.value;
  const result = await saveBoardStateAsOwner(body.board as BoardState, token);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, board: result.board });
}
