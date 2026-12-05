import { NextResponse } from 'next/server';
import { MARKETS, getMarket, getMarketFixtures } from '@/lib/markets';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const symbol = new URL(request.url).searchParams.get('symbol');
  if (symbol) {
    if (!getMarket(symbol)) return NextResponse.json({ error: 'Market not found.' }, { status: 404 });
    return NextResponse.json(getMarketFixtures(symbol));
  }
  return NextResponse.json({ markets: MARKETS });
}
