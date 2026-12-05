import { z } from 'zod';
import { MARKETS } from './markets';

const symbolSchema = z.string().refine((value) => MARKETS.some((market) => market.symbol === value), 'Choose a supported market.');
export const orderInputSchema = z.object({
  symbol: symbolSchema,
  side: z.enum(['BUY', 'SELL']),
  type: z.enum(['MARKET', 'LIMIT']),
  quantity: z.number().finite().positive().max(1000000),
  limitPrice: z.number().finite().positive().max(100000000).optional(),
}).refine((value) => value.type !== 'LIMIT' || value.limitPrice !== undefined, { message: 'A limit price is required.', path: ['limitPrice'] });
export const watchlistInputSchema = z.object({ symbol: symbolSchema });
