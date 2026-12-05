'use client';

import { useMemo } from 'react';
import type { Market } from '@/lib/markets';

const ranges = ['1H', '1D', '1W', '1M', '1Y', 'ALL'];
const volatility: Record<string, number> = { '1H': 0.0018, '1D': 0.008, '1W': 0.024, '1M': 0.061, '1Y': 0.18, ALL: 0.33 };
const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: value < 1 ? 4 : 2, maximumFractionDigits: value < 1 ? 4 : 2 }).format(value);

export default function MarketChart({ market, range, onRangeChange }: { market: Market; range: string; onRangeChange: (range: string) => void }) {
  const chart = useMemo(() => {
    const seed = [...market.symbol].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const spread = volatility[range] ?? volatility['1D']!;
    const raw = Array.from({ length: 72 }, (_, index) => {
      const x = index / 71;
      const wave = Math.sin((index + seed) * 0.31) * 0.34 + Math.sin((index + seed) * 0.77) * 0.18 + Math.cos(index * 0.12 + seed) * 0.25;
      return market.price * (1 + wave * spread + (market.change / 100) * (x - 0.5) * 0.45);
    });
    const shift = market.price - raw[raw.length - 1]!;
    const values = raw.map((value) => value + shift);
    const min = Math.min(...values); const max = Math.max(...values);
    const pad = (max - min) * 0.12 || market.price * 0.002;
    const low = min - pad; const high = max + pad;
    const coords = values.map((value, index) => ({ x: 8 + (index / (values.length - 1)) * 684, y: 12 + ((high - value) / (high - low)) * 176 }));
    const line = coords.map((point, index) => (index ? 'L' : 'M') + point.x.toFixed(2) + ' ' + point.y.toFixed(2)).join(' ');
    return { line, area: line + ' L 692 196 L 8 196 Z', high, low };
  }, [market, range]);
  const labels = range === '1H' ? ['10:00', '10:10', '10:20', '10:30', '10:40', '10:50'] : range === '1D' ? ['12:00 AM', '4:00 AM', '8:00 AM', '12:00 PM', '4:00 PM', 'Now'] : ['Jun 05', 'Jun 12', 'Jun 19', 'Jun 26', 'Jul 03', 'Today'];
  const positive = market.change >= 0;
  return <section className="chart-card panel" aria-label="Market price chart">
    <div className="chart-toolbar"><div className="chart-heading"><span className="eyebrow">PRICE CHART</span><span className="chart-market-label">{market.name} · {range === '1H' ? '1 hour' : range === '1D' ? '24 hours' : range === '1W' ? '1 week' : range === '1M' ? '1 month' : range === '1Y' ? '1 year' : 'all time'}</span></div><div className="range-tabs" role="group" aria-label="Chart time range">{ranges.map((item) => <button key={item} className={range === item ? 'range-button active' : 'range-button'} onClick={() => onRangeChange(item)}>{item}</button>)}</div></div>
    <div className="chart-visual"><div className="chart-y-labels"><span>{money(chart.high)}</span><span>{money((chart.high + chart.low) / 2)}</span><span>{money(chart.low)}</span></div><svg className="price-chart" viewBox="0 0 700 222" preserveAspectRatio="none" role="img" aria-label={market.name + ' deterministic demo price chart'}><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor={positive ? '#1652f0' : '#e55353'} stopOpacity=".15"/><stop offset="100%" stopColor={positive ? '#1652f0' : '#e55353'} stopOpacity="0"/></linearGradient></defs>{[22, 78, 134, 190].map((y) => <line key={y} x1="8" x2="692" y1={y} y2={y} className="chart-grid"/>)}<path d={chart.area} fill="url(#chartFill)"/><path d={chart.line} fill="none" stroke={positive ? '#1652f0' : '#e55353'} strokeWidth="2.3" vectorEffect="non-scaling-stroke"/></svg></div><div className="chart-x-labels">{labels.map((label) => <span key={label}>{label}</span>)}</div>
  </section>;
}
