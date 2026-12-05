import { NextResponse } from 'next/server';
import { getPortfolio } from '@/lib/services';

export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json(await getPortfolio()); }
  catch { return NextResponse.json({ error: 'Local database is unavailable.' }, { status: 503 }); }
}
