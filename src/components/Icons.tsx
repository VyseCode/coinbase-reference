import type { ReactNode } from 'react';

type IconName = 'trade' | 'chart' | 'portfolio' | 'orders' | 'search' | 'chevron' | 'star' | 'close' | 'arrowUp' | 'arrowDown' | 'dots' | 'menu' | 'plus' | 'refresh' | 'external' | 'wallet';
const drawings: Record<IconName, ReactNode> = {
  trade: <><path d="M4 17.5 9.2 12l3.4 3.2L20 7.5"/><path d="M15.5 7.5H20v4.5"/></>, chart: <><path d="M4 19.5h16"/><path d="M6 16V9m4 7V5m4 11v-4m4 4V8"/></>, portfolio: <><rect x="3.5" y="6" width="17" height="14" rx="2"/><path d="M8 6V4.5h8V6m-12 5h16m-8 0v2"/></>, orders: <><path d="M7 5h13M7 10h13M7 15h13M4 5h.01M4 10h.01M4 15h.01"/><path d="M7 20h13"/></>, search: <><circle cx="10.8" cy="10.8" r="6.4"/><path d="m16 16 4 4"/></>, chevron: <path d="m7 10 5 5 5-5"/>, star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>, close: <path d="m6 6 12 12M18 6 6 18"/>, arrowUp: <path d="M12 19V5m-6 6 6-6 6 6"/>, arrowDown: <path d="M12 5v14m6-6-6 6-6-6"/>, dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>, menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>, plus: <path d="M12 5v14m-7-7h14"/>, refresh: <><path d="M20 7v5h-5"/><path d="M19 12a7 7 0 0 0-12-4L4 11m0 6v-5h5m-4 0a7 7 0 0 0 12 4l3-3"/></>, external: <><path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/></>, wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18m-5 5h2"/><path d="M6 5V3h12v2"/></>,
};

export default function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{drawings[name]}</svg>;
}
