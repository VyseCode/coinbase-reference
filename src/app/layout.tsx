import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'Advanced Trade · Coinbase Reference', description: 'A local-only paper trading reference terminal with deterministic market fixtures.' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
