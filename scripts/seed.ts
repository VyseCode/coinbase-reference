import 'dotenv/config';
import mongoose from 'mongoose';
import { connectToDatabase } from '../src/lib/db';
import { Account, Watchlist } from '../src/lib/models';

async function seed() {
  await connectToDatabase();
  const account = await Account.updateOne({ key: 'coinbase-local-demo' }, { $setOnInsert: { key: 'coinbase-local-demo', usdBalance: 25000, reservedUsd: 0, holdings: { BTC: 0.42, ETH: 4.2, SOL: 82, XRP: 1800, ADA: 3200, DOGE: 6500, LTC: 8, AVAX: 62, LINK: 240, DOT: 780 }, reservedHoldings: {} } }, { upsert: true });
  const watchlist = await Watchlist.updateOne({ key: 'coinbase-local-demo' }, { $setOnInsert: { key: 'coinbase-local-demo', symbols: ['BTC-USD', 'ETH-USD', 'SOL-USD'] } }, { upsert: true });
  console.log(JSON.stringify({ database: 'coinbase_ref', account: { matched: account.matchedCount, inserted: account.upsertedCount }, watchlist: { matched: watchlist.matchedCount, inserted: watchlist.upsertedCount }, safe: 'No existing documents were replaced or deleted.' }, null, 2));
}

seed().catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => mongoose.disconnect());
