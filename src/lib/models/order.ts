import { model, models, Schema } from 'mongoose';

const orderSchema = new Schema({
  symbol: { type: String, required: true, index: true },
  side: { type: String, enum: ['BUY', 'SELL'], required: true },
  type: { type: String, enum: ['MARKET', 'LIMIT'], required: true },
  quantity: { type: Number, required: true, min: 0 },
  limitPrice: { type: Number, default: null },
  fillPrice: { type: Number, default: null },
  fee: { type: Number, default: 0 },
  status: { type: String, enum: ['OPEN', 'FILLED', 'CANCELED'], required: true, index: true },
}, { timestamps: true });
orderSchema.index({ createdAt: -1 });

export const Order = models.PaperOrder || model('PaperOrder', orderSchema);
