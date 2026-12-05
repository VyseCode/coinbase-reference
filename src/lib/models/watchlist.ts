import { model, models, Schema } from 'mongoose';

const watchlistSchema = new Schema({ key: { type: String, unique: true, required: true }, symbols: { type: [String], default: ['BTC-USD', 'ETH-USD', 'SOL-USD'] } }, { timestamps: true });
export const Watchlist = models.DemoWatchlist || model('DemoWatchlist', watchlistSchema);
