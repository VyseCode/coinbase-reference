'use client';

import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import Icon from './Icons';
import MarketChart from './MarketChart';
import { OrderBook, RecentTrades } from './OrderBook';
import { MARKETS, getMarketFixtures, type Market } from '@/lib/markets';

type Side = 'BUY' | 'SELL';
type OrderType = 'MARKET' | 'LIMIT';
type DemoOrder = { _id: string; symbol: string; side: Side; type: OrderType; quantity: number; limitPrice: number | null; fillPrice: number | null; fee: number; status: 'OPEN' | 'FILLED' | 'CANCELED'; createdAt: string };
type Position = { symbol: string; asset: string; name: string; quantity: number; availableQuantity: number; reservedQuantity: number; price: number; value: number; change: number };
type Portfolio = { total: number; cash: number; availableCash: number; reservedCash: number; change24h: number; changePercent24h: number; positions: Position[] };
type Fixtures = ReturnType<typeof getMarketFixtures>;
const initialMarket = MARKETS[0]!;
const initialPortfolio: Portfolio = { total: 0, cash: 0, availableCash: 0, reservedCash: 0, change24h: 0, changePercent24h: 0, positions: [] };
const currency = (value: number, decimals = 2) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
const quantityText = (value: number, digits = 6) => value.toLocaleString('en-US', { maximumFractionDigits: digits });

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: 'no-store', ...init });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? 'Request could not be completed.');
  return payload as T;
}

export default function TradeTerminal() {
  const [markets, setMarkets] = useState<Market[]>(MARKETS);
  const [selectedSymbol, setSelectedSymbol] = useState(initialMarket.symbol);
  const [fixtures, setFixtures] = useState<Fixtures>(() => getMarketFixtures(initialMarket.symbol));
  const [portfolio, setPortfolio] = useState<Portfolio>(initialPortfolio);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [watchlist, setWatchlist] = useState<string[]>(['BTC-USD', 'ETH-USD', 'SOL-USD']);
  const [range, setRange] = useState('1D');
  const [side, setSide] = useState<Side>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('MARKET');
  const [quantity, setQuantity] = useState('0.01');
  const [limitPrice, setLimitPrice] = useState(String(initialMarket.price));
  const [activeTab, setActiveTab] = useState<'open' | 'positions' | 'history'>('open');
  const [activeNav, setActiveNav] = useState('trade');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [accountLoaded, setAccountLoaded] = useState(false);
  const market = markets.find((item) => item.symbol === selectedSymbol) ?? initialMarket;
  const watched = watchlist.includes(selectedSymbol);
  const numericQuantity = Number(quantity) || 0;
  const executionPrice = orderType === 'LIMIT' && Number(limitPrice) > 0 ? Number(limitPrice) : market.price;
  const estimatedTotal = numericQuantity * executionPrice;
  const feeEstimate = estimatedTotal * 0.001;
  const currentPosition = portfolio.positions.find((position) => position.symbol === selectedSymbol);
  const available = side === 'BUY' ? portfolio.availableCash : (currentPosition?.availableQuantity ?? 0);
  const filteredMarkets = useMemo(() => markets.filter((item) => (item.name + item.symbol).toLowerCase().includes(search.toLowerCase().trim())), [markets, search]);
  const openOrders = orders.filter((order) => order.status === 'OPEN');
  const historyOrders = orders.filter((order) => order.status !== 'OPEN');

  async function refreshAccount() {
    const [portfolioData, orderData, watchlistData] = await Promise.all([
      requestJson<Portfolio>('/api/portfolio'),
      requestJson<{ orders: DemoOrder[] }>('/api/orders'),
      requestJson<{ symbols: string[] }>('/api/watchlist'),
    ]);
    setPortfolio(portfolioData);
    setOrders(orderData.orders);
    setWatchlist(watchlistData.symbols);
    setAccountLoaded(true);
  }

  useEffect(() => {
    let active = true;
    void requestJson<{ markets: Market[] }>('/api/markets').then((data) => {
      if (active) setMarkets(data.markets);
    }).catch(() => undefined);
    void Promise.all([
      requestJson<Portfolio>('/api/portfolio'),
      requestJson<{ orders: DemoOrder[] }>('/api/orders'),
      requestJson<{ symbols: string[] }>('/api/watchlist'),
    ]).then(([portfolioData, orderData, watchlistData]) => {
      if (!active) return;
      setPortfolio(portfolioData);
      setOrders(orderData.orders);
      setWatchlist(watchlistData.symbols);
      setAccountLoaded(true);
    }).catch(() => {
      if (active) setError('MongoDB is not available. Start the local database and reload to persist demo activity.');
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    void requestJson<Fixtures>('/api/markets?symbol=' + encodeURIComponent(selectedSymbol)).then((data) => setFixtures(data)).catch(() => setFixtures(getMarketFixtures(selectedSymbol)));
  }, [selectedSymbol, markets]);

  function selectMarket(symbol: string) {
    setSelectedSymbol(symbol);
    setLimitPrice(String((markets.find((item) => item.symbol === symbol) ?? initialMarket).price));
    setPickerOpen(false);
    setSearch('');
    setActiveNav('trade');
  }

  async function toggleWatch() {
    setError('');
    try {
      const data = await requestJson<{ symbols: string[] }>('/api/watchlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol: selectedSymbol }) });
      setWatchlist(data.symbols);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update watchlist.'); }
  }

  function setPercentage(percent: number) {
    if (side === 'BUY') {
      const spendable = Math.max(0, portfolio.availableCash * percent / 100 / 1.001);
      setQuantity((spendable / executionPrice).toFixed(6));
    } else {
      setQuantity((((currentPosition?.availableQuantity ?? 0) * percent) / 100).toFixed(6));
    }
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) { setError('Enter an amount greater than zero.'); return; }
    if (orderType === 'LIMIT' && (!Number.isFinite(Number(limitPrice)) || Number(limitPrice) <= 0)) { setError('Enter a valid limit price.'); return; }
    setLoading(true);
    try {
      const response = await requestJson<{ order: DemoOrder }>('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ symbol: selectedSymbol, side, type: orderType, quantity: numericQuantity, ...(orderType === 'LIMIT' ? { limitPrice: Number(limitPrice) } : {}) }) });
      const statusText = response.order.status === 'FILLED' ? 'filled in the local simulator' : 'placed as an open paper order';
      setNotice(side + ' ' + quantityText(response.order.quantity) + ' ' + market.base + ' ' + statusText + '.');
      setQuantity('');
      await refreshAccount();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to submit paper order.'); }
    finally { setLoading(false); }
  }

  async function cancelOrder(id: string) {
    setError('');
    try {
      await requestJson<{ order: DemoOrder }>('/api/orders/' + id + '/cancel', { method: 'POST' });
      setNotice('Paper order canceled. Reserved demo balance released.');
      await refreshAccount();
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to cancel paper order.'); }
  }

  function navigate(section: string, target: string) {
    setActiveNav(section);
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const assetLetter = market.base.slice(0, 1);
  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Coinbase reference home"><span className="brand-mark">c</span><span className="brand-name">coinbase</span></a>
      <nav className="top-navigation" aria-label="Main navigation"><button className={activeNav === 'trade' ? 'top-nav-link active' : 'top-nav-link'} onClick={() => navigate('trade', 'top')}>Trade</button><button className={activeNav === 'markets' ? 'top-nav-link active' : 'top-nav-link'} onClick={() => navigate('markets', 'market-watchlist')}>Markets</button><button className={activeNav === 'portfolio' ? 'top-nav-link active' : 'top-nav-link'} onClick={() => navigate('portfolio', 'portfolio-card')}>Portfolio</button></nav>
      <div className="topbar-right"><button className="search-trigger" onClick={() => setPickerOpen(true)}><Icon name="search" size={17}/><span>Search markets</span><kbd>⌘ K</kbd></button><button className="top-icon-button" aria-label="Help and support"><span className="help-mark">?</span></button><span className="top-divider"/><button className="profile-chip" aria-label="Local demo profile"><span className="avatar">A</span><span>Demo</span><Icon name="chevron" size={14}/></button></div>
    </header>
    <div className="terminal-layout" id="top">
      <aside className="left-sidebar" aria-label="Market navigation">
        <div className="sidebar-primary"><button className={activeNav === 'trade' ? 'sidebar-item active' : 'sidebar-item'} onClick={() => navigate('trade', 'top')}><Icon name="trade"/><span>Trade</span></button><button className={activeNav === 'markets' ? 'sidebar-item active' : 'sidebar-item'} onClick={() => navigate('markets', 'market-watchlist')}><Icon name="chart"/><span>Markets</span></button><button className={activeNav === 'portfolio' ? 'sidebar-item active' : 'sidebar-item'} onClick={() => navigate('portfolio', 'portfolio-card')}><Icon name="portfolio"/><span>Portfolio</span></button><button className={activeNav === 'orders' ? 'sidebar-item active' : 'sidebar-item'} onClick={() => navigate('orders', 'activity-panel')}><Icon name="orders"/><span>Orders</span></button></div>
        <div className="sidebar-section" id="market-watchlist"><div className="sidebar-heading"><span>Watchlist</span><button aria-label="Add market to watchlist" onClick={() => setPickerOpen(true)}><Icon name="plus" size={15}/></button></div>{watchlist.length ? watchlist.map((symbol) => { const item = markets.find((entry) => entry.symbol === symbol); if (!item) return null; return <button className={symbol === selectedSymbol ? 'watch-row selected' : 'watch-row'} key={symbol} onClick={() => selectMarket(symbol)}><span className="coin-mini" style={{ '--coin-color': item.color } as React.CSSProperties}>{item.base.slice(0, 1)}</span><span className="watch-name"><strong>{item.base}</strong><small>{item.symbol}</small></span><span className={item.change >= 0 ? 'watch-change positive' : 'watch-change negative'}>{item.change > 0 ? '+' : ''}{item.change.toFixed(2)}%</span></button>; }) : <p className="empty-watchlist">Your saved markets show up here.</p>}
          <button className="browse-markets" onClick={() => setPickerOpen(true)}>Browse markets <Icon name="external" size={13}/></button>
        </div>
        <div className="sidebar-footer"><div className="connection-indicator"><span/>Local demo mode</div><span>Advanced Trade</span></div>
      </aside>

      <main className="market-workspace">
        <section className="market-header" aria-label="Selected market">
          <button className="pair-selector" onClick={() => setPickerOpen(true)}><span className="coin-large" style={{ '--coin-color': market.color } as React.CSSProperties}>{assetLetter}</span><span className="pair-name"><strong>{market.base}<span className="pair-separator">/</span>USD</strong><small>{market.name}</small></span><Icon name="chevron" size={16}/></button>
          <div className="market-price-block"><strong>{currency(market.price, market.price < 1 ? 4 : 2)}</strong><span className={market.change >= 0 ? 'positive' : 'negative'}>{market.change >= 0 ? '+' : ''}{market.change.toFixed(2)}% <small>24h</small></span></div>
          <div className="market-stats"><div><span>24H HIGH</span><strong>{currency(market.high, market.price < 1 ? 4 : 2)}</strong></div><div><span>24H LOW</span><strong>{currency(market.low, market.price < 1 ? 4 : 2)}</strong></div><div className="volume-stat"><span>24H VOLUME</span><strong>{currency(market.volume / 1_000_000, 1)}M</strong></div></div>
          <button className={watched ? 'watch-toggle watching' : 'watch-toggle'} aria-label={watched ? 'Remove from watchlist' : 'Add to watchlist'} title={watched ? 'Remove from watchlist' : 'Add to watchlist'} onClick={toggleWatch}><Icon name="star" size={19}/></button>
        </section>

        <div className="market-main-grid">
          <div className="market-primary-column">
            <MarketChart market={market} range={range} onRangeChange={setRange}/>
            <div className="market-data-grid"><OrderBook market={market} asks={fixtures.asks} bids={fixtures.bids}/><RecentTrades market={market} trades={fixtures.trades}/></div>
          </div>
          <aside className="trade-sidebar">
            <section className="panel order-panel"><div className="order-panel-heading"><div><h1>Place order</h1><p>Spot trading <span className="demo-chip">PAPER</span></p></div><button className="icon-button" aria-label="More order options"><Icon name="dots"/></button></div>
              <div className="side-tabs" role="group" aria-label="Buy or sell"><button className={side === 'BUY' ? 'side-tab buy active' : 'side-tab'} onClick={() => setSide('BUY')}>Buy</button><button className={side === 'SELL' ? 'side-tab sell active' : 'side-tab'} onClick={() => setSide('SELL')}>Sell</button></div>
              <div className="order-type-row"><span>Order type</span><div className="order-type-switch"><button className={orderType === 'MARKET' ? 'active' : ''} onClick={() => setOrderType('MARKET')}>Market</button><button className={orderType === 'LIMIT' ? 'active' : ''} onClick={() => setOrderType('LIMIT')}>Limit</button></div></div>
              <form className="order-form" onSubmit={submitOrder}>
                {orderType === 'LIMIT' && <label className="field-label">Limit price <span>USD</span><div className="input-shell"><input aria-label="Limit price in USD" type="number" min="0" step="any" value={limitPrice} onChange={(event) => setLimitPrice(event.target.value)} placeholder="0.00" required/><span>USD</span></div></label>}
                <label className="field-label">Amount <span>{market.base}</span><div className="input-shell"><input aria-label={'Amount in ' + market.base} type="number" min="0" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder="0.00" required/><span>{market.base}</span></div></label>
                <div className="percent-row">{[25, 50, 75, 100].map((percent) => <button type="button" key={percent} onClick={() => setPercentage(percent)}>{percent}%</button>)}</div>
                <div className="balance-line"><span>Available to {side.toLowerCase()}</span><strong>{side === 'BUY' ? currency(portfolio.availableCash) : quantityText(available) + ' ' + market.base}</strong></div>
                <div className="order-summary"><div><span>Estimated total</span><strong>{currency(estimatedTotal)}</strong></div><div><span>Estimated fee <span className="info-mark">i</span></span><span>{currency(feeEstimate)}</span></div>{orderType === 'LIMIT' && <small>Limit orders reserve the required demo balance until canceled.</small>}</div>
                <button className={side === 'BUY' ? 'submit-order buy-submit' : 'submit-order sell-submit'} type="submit" disabled={loading}>{loading ? 'Submitting…' : side === 'BUY' ? 'Buy ' + market.base : 'Sell ' + market.base}</button>
                {error && <p className="form-feedback error-feedback" role="alert">{error}</p>}{notice && <p className="form-feedback success-feedback" role="status">{notice}</p>}
              </form>
              <div className="paper-footnote"><span className="paper-shield">✓</span><span>Paper trading only. No real funds or exchange are connected.</span></div>
            </section>
            <section className="panel portfolio-card" id="portfolio-card"><div className="panel-heading"><div><h2>Portfolio balance</h2><p>Local demo account</p></div><button className="icon-button compact" aria-label="Refresh portfolio" onClick={() => void refreshAccount().catch(() => setError('Could not refresh the local portfolio.'))}><Icon name="refresh" size={16}/></button></div><div className="portfolio-total">{currency(portfolio.total)}<span className="positive">+{currency(portfolio.change24h)} ({portfolio.changePercent24h.toFixed(2)}%)</span></div><div className="balance-row"><span><i className="balance-dot cash-dot"/>Cash balance</span><strong>{currency(portfolio.cash)}</strong></div><div className="balance-row"><span><i className="balance-dot assets-dot"/>Crypto assets</span><strong>{currency(Math.max(0, portfolio.total - portfolio.cash))}</strong></div>{portfolio.reservedCash > 0 && <div className="balance-row reserved-row"><span>Reserved for open orders</span><strong>{currency(portfolio.reservedCash)}</strong></div>}<div className="portfolio-divider"/><div className="portfolio-assets-heading"><span>Top assets</span><button onClick={() => navigate('portfolio', 'activity-panel')}>View all</button></div><div className="portfolio-assets">{portfolio.positions.slice(0, 3).map((position) => { const coin = markets.find((entry) => entry.symbol === position.symbol); return <button key={position.symbol} className="asset-row" onClick={() => selectMarket(position.symbol)}><span className="coin-mini" style={{ '--coin-color': coin?.color ?? '#1652f0' } as React.CSSProperties}>{position.asset.slice(0, 1)}</span><span className="asset-label"><strong>{position.asset}</strong><small>{quantityText(position.quantity, 4)} {position.asset}</small></span><span className="asset-value"><strong>{currency(position.value)}</strong><small className={position.change >= 0 ? 'positive' : 'negative'}>{position.change > 0 ? '+' : ''}{position.change.toFixed(2)}%</small></span></button>; })}{!portfolio.positions.length && accountLoaded && <p className="empty-state">No demo assets yet.</p>}</div></section>
          </aside>
        </div>

        <section className="panel activity-panel" id="activity-panel"><div className="activity-heading"><div className="activity-tabs" role="tablist" aria-label="Account activity"><button role="tab" aria-selected={activeTab === 'open'} className={activeTab === 'open' ? 'active' : ''} onClick={() => setActiveTab('open')}>Open orders <span>{openOrders.length}</span></button><button role="tab" aria-selected={activeTab === 'positions'} className={activeTab === 'positions' ? 'active' : ''} onClick={() => setActiveTab('positions')}>Positions</button><button role="tab" aria-selected={activeTab === 'history'} className={activeTab === 'history' ? 'active' : ''} onClick={() => setActiveTab('history')}>Trade history</button></div><button className="text-button" onClick={() => void refreshAccount().catch(() => setError('Could not refresh activity.'))}><Icon name="refresh" size={14}/> Refresh</button></div>
          {activeTab === 'open' && <div className="activity-content">{openOrders.length ? <div className="activity-table"><div className="activity-table-head"><span>Market</span><span>Side / type</span><span>Amount</span><span>Limit price</span><span>Placed</span><span/></div>{openOrders.map((order) => <div className="activity-table-row" key={order._id}><span className="activity-market">{order.symbol.replace('-', ' / ')}</span><span><b className={order.side === 'BUY' ? 'positive' : 'negative'}>{order.side}</b><small>{order.type} · PAPER</small></span><span>{quantityText(order.quantity, 6)}</span><span>{currency(order.limitPrice ?? 0)}</span><span>{new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span><button className="cancel-button" onClick={() => void cancelOrder(order._id)}>Cancel</button></div>)}</div> : <EmptyActivity title="No open orders" message="Your limit orders will appear here until they fill or are canceled."/>}</div>}
          {activeTab === 'positions' && <div className="activity-content">{portfolio.positions.length ? <div className="activity-table"><div className="activity-table-head position-head"><span>Asset</span><span>Quantity</span><span>Available</span><span>Price</span><span>Value</span><span>24h</span></div>{portfolio.positions.map((position) => <div className="activity-table-row position-row" key={position.symbol}><span className="activity-market">{position.asset} <small>{position.name}</small></span><span>{quantityText(position.quantity, 6)}</span><span>{quantityText(position.availableQuantity, 6)}</span><span>{currency(position.price, position.price < 1 ? 4 : 2)}</span><strong>{currency(position.value)}</strong><span className={position.change >= 0 ? 'positive' : 'negative'}>{position.change > 0 ? '+' : ''}{position.change.toFixed(2)}%</span></div>)}</div> : <EmptyActivity title="No positions" message="Paper-traded assets will appear here."/>}</div>}
          {activeTab === 'history' && <div className="activity-content">{historyOrders.length ? <div className="activity-table"><div className="activity-table-head history-head"><span>Market</span><span>Side / type</span><span>Amount</span><span>Fill / limit price</span><span>Fee</span><span>Status</span></div>{historyOrders.map((order) => <div className="activity-table-row history-row" key={order._id}><span className="activity-market">{order.symbol.replace('-', ' / ')}</span><span><b className={order.side === 'BUY' ? 'positive' : 'negative'}>{order.side}</b><small>{order.type} · PAPER</small></span><span>{quantityText(order.quantity, 6)}</span><span>{currency(order.fillPrice ?? order.limitPrice ?? 0)}</span><span>{currency(order.fee)}</span><span className={order.status === 'FILLED' ? 'status-filled' : 'status-canceled'}>{order.status}</span></div>)}</div> : <EmptyActivity title="No trade history" message="Completed and canceled paper orders will be listed here."/>}</div>}
        </section>
        <footer className="demo-disclaimer"><span className="disclaimer-badge">DEMO</span><span>This is a local reference app with deterministic sample market data. Paper orders only — no real trading, exchange connection, or investment advice.</span><span className="footer-separator">·</span><span>Data is not live</span></footer>
      </main>
    </div>
    {pickerOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPickerOpen(false); }}><section className="market-picker" role="dialog" aria-modal="true" aria-labelledby="picker-title"><div className="picker-heading"><div><span className="eyebrow">MARKETS</span><h2 id="picker-title">Choose a market</h2></div><button className="icon-button" onClick={() => setPickerOpen(false)} aria-label="Close market selector"><Icon name="close"/></button></div><label className="picker-search"><Icon name="search" size={18}/><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search assets or pairs"/><kbd>ESC</kbd></label><div className="picker-columns"><span>Asset</span><span>Last price</span><span>24h</span></div><div className="picker-results">{filteredMarkets.map((item) => <button key={item.symbol} className={item.symbol === selectedSymbol ? 'picker-market selected' : 'picker-market'} onClick={() => selectMarket(item.symbol)}><span className="picker-asset"><span className="coin-mini" style={{ '--coin-color': item.color } as React.CSSProperties}>{item.base.slice(0, 1)}</span><span><strong>{item.base}<small>/USD</small></strong><em>{item.name}</em></span></span><strong>{currency(item.price, item.price < 1 ? 4 : 2)}</strong><span className={item.change >= 0 ? 'positive' : 'negative'}>{item.change > 0 ? '+' : ''}{item.change.toFixed(2)}%</span></button>)}{filteredMarkets.length === 0 && <div className="picker-empty">No markets match “{search}”.</div>}</div><div className="picker-footer">All prices and market stats are fixed demo fixtures.</div></section></div>}
  </div>;
}

function EmptyActivity({ title, message }: { title: string; message: string }) {
  return <div className="empty-activity"><span className="empty-activity-icon"><Icon name="orders" size={20}/></span><strong>{title}</strong><p>{message}</p></div>;
}
