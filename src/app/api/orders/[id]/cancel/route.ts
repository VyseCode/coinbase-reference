import { NextResponse } from 'next/server';
import { cancelOrder, ServiceError } from '@/lib/services';

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  try { return NextResponse.json({ order: await cancelOrder(id) }); }
  catch (error) {
    if (error instanceof ServiceError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: 'Unable to cancel this paper order.' }, { status: 500 });
  }
}
