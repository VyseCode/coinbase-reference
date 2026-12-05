import mongoose from 'mongoose';
import type { z } from 'zod';
import { connectToDatabase } from './db';
import { Account, Order, Watchlist } from './models';
import { getMarket, MARKETS } from './markets';
import type { orderInputSchema } from './validation';

const ACCOUNT_KEY = 'coinbase-local-demo';
const WATCHLIST_KEY = 'coinbase-local-demo';
const FEE_RATE = 0.001;
const initialHoldings = { BTC: 0.42, ETH: 4.2, SOL: 82, XRP: 1800, ADA: 3200, DOGE: 6500, LTC: 8, AVAX: 62, LINK: 240, DOT: 780 };
type OrderInput = z.infer<typeof orderInputSchema>;
type Wallet = { usdBalance: number; reservedUsd: number; holdings: Record<string, number>; reservedHoldings: Record<string, number>; markModified: (path: string) => void; save: () => Promise<unknown> };

export class ServiceError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export async function ensureAccount() {
  await connectToDatabase();
  const account = await Account.findOneAndUpdate({ key: ACCOUNT_KEY }, { $setOnInsert: { key: ACCOUNT_KEY, usdBalance: 25000, reservedUsd: 0, holdings: initialHoldings, reservedHoldings: {} } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
  return account as unknown as Wallet;
}

export async function getPortfolio() {
  const account = await ensureAccount();
  const positions = MARKETS.map((market) => {
    const quantity = account.holdings[market.base] ?? 0;
    const reservedQuantity = account.reservedHoldings[market.base] ?? 0;
    return { symbol: market.symbol, asset: market.base, name: market.name, quantity, availableQuantity: Math.max(0, quantity - reservedQuantity), value: quantity * market.price, price: market.price, change: market.change, reservedQuantity };
  }).filter((position) => position.quantity > 0);
  const total = account.usdBalance + positions.reduce((sum, position) => sum + position.value, 0);
  return { currency: 'USD', total: Number(total.toFixed(2)), cash: Number(account.usdBalance.toFixed(2)), availableCash: Number(Math.max(0, account.usdBalance - account.reservedUsd).toFixed(2)), reservedCash: Number(account.reservedUsd.toFixed(2)), change24h: Number((total * 0.0184).toFixed(2)), changePercent24h: 1.84, positions };
}

export async function getOrders() {
  await connectToDatabase();
  return Order.find().sort({ createdAt: -1 }).limit(100).lean();
}

export async function getWatchlist() {
  await connectToDatabase();
  const list = await Watchlist.findOneAndUpdate({ key: WATCHLIST_KEY }, { $setOnInsert: { key: WATCHLIST_KEY, symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD'] } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }).lean();
  return list?.symbols ?? [];
}

const roundMoney = (value: number) => Number(value.toFixed(2));

export async function createOrder(input: OrderInput) {
  const market = getMarket(input.symbol);
  if (!market) throw new ServiceError('That market is not available in this demo.');
  const account = await ensureAccount();
  const quantity = Number(input.quantity.toFixed(8));
  const requestedPrice = input.type === 'LIMIT' ? input.limitPrice! : market.price;
  const marketable = input.type === 'LIMIT' && (input.side === 'BUY' ? requestedPrice >= market.price : requestedPrice <= market.price);
  const fillsNow = input.type === 'MARKET' || marketable;
  const fillPrice = fillsNow ? market.price : requestedPrice;
  const notional = quantity * (fillsNow ? fillPrice : requestedPrice);
  const fee = roundMoney(notional * FEE_RATE);

  if (fillsNow && input.side === 'BUY') {
    const debit = notional + fee;
    if (account.usdBalance - account.reservedUsd < debit) throw new ServiceError('Insufficient available USD for this paper order.');
    account.usdBalance = roundMoney(account.usdBalance - debit);
    account.holdings[market.base] = Number(((account.holdings[market.base] ?? 0) + quantity).toFixed(8));
  } else if (fillsNow) {
    const available = (account.holdings[market.base] ?? 0) - (account.reservedHoldings[market.base] ?? 0);
    if (available < quantity) throw new ServiceError('Insufficient available ' + market.base + ' for this paper order.');
    account.holdings[market.base] = Number((account.holdings[market.base]! - quantity).toFixed(8));
    account.usdBalance = roundMoney(account.usdBalance + notional - fee);
  } else if (input.side === 'BUY') {
    const reserveCash = roundMoney(notional + fee);
    if (account.usdBalance - account.reservedUsd < reserveCash) throw new ServiceError('Insufficient available USD to reserve this limit order.');
    account.reservedUsd = roundMoney(account.reservedUsd + reserveCash);
  } else {
    const available = (account.holdings[market.base] ?? 0) - (account.reservedHoldings[market.base] ?? 0);
    if (available < quantity) throw new ServiceError('Insufficient available ' + market.base + ' to reserve this limit order.');
    account.reservedHoldings[market.base] = Number(((account.reservedHoldings[market.base] ?? 0) + quantity).toFixed(8));
  }

  let order;
  try {
    order = await Order.create({ symbol: input.symbol, side: input.side, type: input.type, quantity, limitPrice: input.type === 'LIMIT' ? requestedPrice : null, fillPrice: fillsNow ? fillPrice : null, fee: fillsNow ? fee : 0, status: fillsNow ? 'FILLED' : 'OPEN' });
    account.markModified('holdings');
    account.markModified('reservedHoldings');
    await account.save();
  } catch (error) {
    if (order) await order.deleteOne();
    throw error;
  }
  return order.toObject();
}

export async function cancelOrder(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new ServiceError('Order not found.', 404);
  const order = await Order.findById(id);
  if (!order || order.status !== 'OPEN') throw new ServiceError('Only open paper orders can be canceled.', 409);
  const account = await ensureAccount();
  const market = getMarket(order.symbol);
  if (!market) throw new ServiceError('Order market no longer exists.');
  if (order.side === 'BUY') {
    const release = roundMoney(order.quantity * order.limitPrice! * (1 + FEE_RATE));
    account.reservedUsd = roundMoney(Math.max(0, account.reservedUsd - release));
  } else {
    account.reservedHoldings[market.base] = Number(Math.max(0, (account.reservedHoldings[market.base] ?? 0) - order.quantity).toFixed(8));
  }
  account.markModified('reservedHoldings');
  await account.save();
  order.status = 'CANCELED';
  await order.save();
  return order.toObject();
}

export async function toggleWatchlist(symbol: string) {
  await connectToDatabase();
  const list = await Watchlist.findOneAndUpdate({ key: WATCHLIST_KEY }, { $setOnInsert: { key: WATCHLIST_KEY, symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD'] } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
  const current = list?.symbols ?? [];
  list!.symbols = current.includes(symbol) ? current.filter((item: string) => item !== symbol) : [...current, symbol];
  await list!.save();
  return list!.symbols;
}
