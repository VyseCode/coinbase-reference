export type Market = { symbol: string; base: string; name: string; price: number; change: number; volume: number; high: number; low: number; color: string };

export const MARKETS: Market[] = [
  { symbol: 'BTC-USD', base: 'BTC', name: 'Bitcoin', price: 67482.16, change: 2.84, volume: 842600000, high: 68114.9, low: 65812.2, color: '#f7931a' },
  { symbol: 'ETH-USD', base: 'ETH', name: 'Ethereum', price: 3524.82, change: 1.76, volume: 396200000, high: 3580.44, low: 3446.1, color: '#627eea' },
  { symbol: 'SOL-USD', base: 'SOL', name: 'Solana', price: 178.43, change: -1.23, volume: 213800000, high: 184.7, low: 175.32, color: '#8b5cf6' },
  { symbol: 'XRP-USD', base: 'XRP', name: 'XRP', price: 0.6248, change: 4.12, volume: 128400000, high: 0.6382, low: 0.5964, color: '#536471' },
  { symbol: 'ADA-USD', base: 'ADA', name: 'Cardano', price: 0.4512, change: 0.62, volume: 42100000, high: 0.459, low: 0.4431, color: '#1769aa' },
  { symbol: 'DOGE-USD', base: 'DOGE', name: 'Dogecoin', price: 0.1643, change: -2.18, volume: 67900000, high: 0.1698, low: 0.1611, color: '#c2a633' },
  { symbol: 'LTC-USD', base: 'LTC', name: 'Litecoin', price: 84.29, change: 0.91, volume: 28500000, high: 85.94, low: 82.4, color: '#345d9d' },
  { symbol: 'AVAX-USD', base: 'AVAX', name: 'Avalanche', price: 36.82, change: -0.78, volume: 36800000, high: 37.91, low: 35.8, color: '#e84142' },
  { symbol: 'LINK-USD', base: 'LINK', name: 'Chainlink', price: 17.64, change: 3.35, volume: 31200000, high: 17.98, low: 16.91, color: '#2a5ada' },
  { symbol: 'DOT-USD', base: 'DOT', name: 'Polkadot', price: 7.24, change: -0.44, volume: 18600000, high: 7.39, low: 7.14, color: '#e6007a' },
];

export const getMarket = (symbol: string) => MARKETS.find((market) => market.symbol === symbol);

export function getMarketFixtures(symbol: string) {
  const market = getMarket(symbol) ?? MARKETS[0]!;
  const digits = market.price < 1 ? 4 : 2;
  const seed = [...symbol].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const trades = Array.from({ length: 14 }, (_, index) => {
    const offset = (index * 17 + seed) % 31;
    const direction = index % 4 === 1 ? -1 : 1;
    return { id: symbol + '-' + index, price: Number((market.price * (1 + direction * offset / 8500)).toFixed(digits)), size: Number((0.014 + ((index * 13 + seed) % 95) / 1000).toFixed(4)), side: direction > 0 ? 'buy' : 'sell', time: new Date(Date.UTC(2026, 11, 5, 15, 58, 42 - index * 19)).toISOString() };
  });
  const asks = Array.from({ length: 12 }, (_, index) => ({ price: Number((market.price * (1 + (index + 1) * 0.00023)).toFixed(digits)), size: Number((0.04 + ((index * 19 + seed) % 160) / 1000).toFixed(4)) })).reverse();
  const bids = Array.from({ length: 12 }, (_, index) => ({ price: Number((market.price * (1 - (index + 1) * 0.00023)).toFixed(digits)), size: Number((0.04 + ((index * 23 + seed) % 170) / 1000).toFixed(4)) }));
  return { market, trades, asks, bids, midpoint: market.price };
}
