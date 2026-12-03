import type { ReactNode } from 'react';
import StarrySky from './components/StarrySky/StarrySky';
import './PortfolioPage.css';

export function PortfolioLink({ href, children }: { href: string; children: ReactNode }) {
  return <a className="portfolio-link" href={href} target="_blank" rel="noreferrer">{children}<span aria-hidden="true">↗︎</span></a>;
}

/** Velos de luz que bajan desde la esquina superior derecha, como seda en el espacio. */
function LightRibbons() {
  return (
    <div className="portfolio-ribbons" aria-hidden="true">
      <svg className="portfolio-ribbon portfolio-ribbon--wide" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMin slice">
        <defs>
          <linearGradient id="ribbon-wide" x1="1" y1="0.1" x2="0" y2="0.6">
            <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0.08" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="ribbon-blur-wide" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="22" /></filter>
        </defs>
        <path filter="url(#ribbon-blur-wide)" fill="url(#ribbon-wide)"
          d="M-40 60 C300 40 560 60 700 170 C820 270 900 460 1150 560 C1320 630 1480 660 1640 670 L1640 770 C1400 770 1100 710 930 600 C760 490 700 310 560 220 C420 140 200 140 -40 160 Z" />
      </svg>
      <svg className="portfolio-ribbon portfolio-ribbon--bright" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMin slice">
        <defs>
          <linearGradient id="ribbon-bright" x1="1" y1="0.15" x2="0.1" y2="0.75">
            <stop offset="0" stopColor="#fff" stopOpacity="0.62" />
            <stop offset="0.45" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ribbon-edge" x1="1" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.6" stopColor="#fff" stopOpacity="0.25" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="ribbon-blur-bright" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12" /></filter>
          <filter id="ribbon-blur-edge" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.6" /></filter>
        </defs>
        <path filter="url(#ribbon-blur-bright)" fill="url(#ribbon-bright)"
          d="M760 -20 C980 120 1120 330 1420 470 C1500 505 1560 520 1640 525 L1640 250 C1500 190 1300 90 1180 -20 Z" />
        <path filter="url(#ribbon-blur-edge)" fill="none" stroke="url(#ribbon-edge)" strokeWidth="2.5"
          d="M760 -20 C980 120 1120 330 1420 470 C1500 505 1560 520 1640 525" />
      </svg>
      <svg className="portfolio-ribbon portfolio-ribbon--thin" viewBox="0 0 1600 900" preserveAspectRatio="xMaxYMin slice">
        <defs>
          <linearGradient id="ribbon-thin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id="ribbon-blur-thin" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8" /></filter>
        </defs>
        <path filter="url(#ribbon-blur-thin)" fill="url(#ribbon-thin)"
          d="M300 -20 C520 40 640 90 760 200 C820 255 880 330 960 380 L1000 360 C900 280 820 160 700 80 C600 20 480 -10 400 -20 Z" />
      </svg>
    </div>
  );
}

export default function PortfolioPage({ title, children }: { title: string; children: ReactNode }) {
  return (
      <main className="portfolio-page">
        <LightRibbons />
        <StarrySky look="soft" className="page-sky" />
        <div className="portfolio-shell">
          <header className="portfolio-banner">
            <h1>{title}</h1>
          </header>
          {children}
        </div>
      </main>
  );
}
