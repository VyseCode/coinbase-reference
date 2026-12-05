import { NextResponse } from 'next/server';
import { createOrder, getOrders, ServiceError } from '@/lib/services';
import { orderInputSchema } from '@/lib/validation';

export const dynamic = 'force-dynamic';
export async function GET() {
  try { return NextResponse.json({ orders: await getOrders() }); }
  catch { return NextResponse.json({ error: 'Local database is unavailable.' }, { status: 503 }); }
}
export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  const parsed = orderInputSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid paper order.' }, { status: 400 });
  try { return NextResponse.json({ order: await createOrder(parsed.data) }, { status: 201 }); }
  catch (error) {
    if (error instanceof ServiceError) return NextResponse.json({ error: error.message }, { status: error.status });
    return NextResponse.json({ error: 'Unable to save the paper order.' }, { status: 500 });
  }
}
