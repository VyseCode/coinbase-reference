# Coinbase Advanced Reference

A Coinbase Advanced-inspired, local-only paper trading terminal built for UI and application architecture reference. All quote, order book, and recent trade data is deterministic fixture data. Orders only affect the local demo portfolio.

## Run locally

Requirements: Node.js 22+, npm, and MongoDB running on `127.0.0.1:27017`.

```sh
npm install
cp .env.example .env.local
npm run seed
npm run dev
```

Open [http://127.0.0.1:4006](http://127.0.0.1:4006). Production mode uses `npm run build` followed by `npm run start`; both app scripts bind to loopback.

The default MongoDB database is `coinbase_ref`. The seed script is idempotent: it inserts the demo account and starter watchlist only when they are missing, and never clears or replaces existing records.

## Included workflows

- Search and switch between ten seeded USD markets; add or remove markets from the persistent watchlist.
- Switch deterministic price chart ranges, inspect fixture order books and recent trades.
- Submit paper market orders and limit orders for buys or sells. Immediate orders fill against the fixed fixture price; non-marketable limit orders remain open and reserve the required demo balance or asset amount until canceled.
- Review the demo portfolio, available and reserved balances, open orders, positions, and filled/canceled order history.

The order simulator applies a 0.1% demo fee. It is not an exchange, does not use live prices, and cannot move real money. No exchange credentials or external market APIs are used. This reference app does not provide investment advice.

## Architecture

- Next.js App Router with focused client UI components and original CSS/SVG icons.
- Mongoose models for the local demo account, paper orders, and watchlist; a cached database connection; Zod request validation; and a service layer behind thin route handlers.
- API routes: `/api/markets`, `/api/portfolio`, `/api/orders`, `/api/orders/[id]/cancel`, and `/api/watchlist`.
- Stack: Next.js 16.4.6, React 19.3, TypeScript, Tailwind CSS 4.3.3, Mongoose 9.13, and Zod 4.6.
