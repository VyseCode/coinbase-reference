import { NextResponse } from 'next/server';
import { getWatchlist, toggleWatchlist } from '@/lib/services';
import { watchlistInputSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json({ symbols: await getWatchlist() }); }
  catch { return NextResponse.json({ error: 'Local database is unavailable.' }, { status: 503 }); }
}
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = watchlistInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid market.' }, { status: 400 });
  try { return NextResponse.json({ symbols: await toggleWatchlist(parsed.data.symbol) }); }
  catch { return NextResponse.json({ error: 'Unable to update the watchlist.' }, { status: 500 }); }
}
