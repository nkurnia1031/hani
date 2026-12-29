import { NextResponse } from 'next/server';
import { addGuestWishToStore } from '@/lib/server-store';
import type { DoodleStamp, PaperStyle } from '@/types/board';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  let body: { author?: string; message?: string; style?: PaperStyle; stamp?: DoodleStamp };
  try {
    body = (await req.json()) as { author?: string; message?: string; style?: PaperStyle; stamp?: DoodleStamp };
  } catch {
    return NextResponse.json({ error: 'Body JSON tidak valid.' }, { status: 400 });
  }
  const result = await addGuestWishToStore({
    author: String(body?.author ?? ''),
    message: String(body?.message ?? ''),
    style: body?.style ?? 'blush',
    stamp: body?.stamp ?? 'cherry',
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, wish: result.wish });
}
