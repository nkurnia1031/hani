import { NextResponse } from 'next/server';
import { toggleGiftClaimInStore } from '@/lib/server-store';

export const dynamic = 'force-dynamic';

export async function POST(_req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const result = await toggleGiftClaimInStore(id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, claimed: result.claimed });
}
