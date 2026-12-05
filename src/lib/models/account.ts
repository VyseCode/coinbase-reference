import { model, models, Schema } from 'mongoose';

const accountSchema = new Schema({
  key: { type: String, unique: true, required: true },
  usdBalance: { type: Number, required: true, default: 25000 },
  reservedUsd: { type: Number, required: true, default: 0 },
  holdings: { type: Schema.Types.Mixed, required: true, default: () => ({}) },
  reservedHoldings: { type: Schema.Types.Mixed, required: true, default: () => ({}) },
}, { timestamps: true, minimize: false });

export const Account = models.DemoAccount || model('DemoAccount', accountSchema);
