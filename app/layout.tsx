import type { Metadata, Viewport } from 'next';
import { Frame } from '@/components/Frame';
import { Motion } from '@/components/Motion';
import { Footer } from '@/components/Footer';
import { codeOf, projects, site } from '@/data/site';
import { display, text, kufi } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}, ${site.role}`, template: `%s | ${site.name}` },
  description: site.description,
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: site.name, title: `${site.name}, ${site.role}`, description: site.description, images: ['/og.png'] },
  twitter: { card: 'summary_large_image', title: `${site.name}, ${site.role}`, description: site.description, images: ['/og.png'] },
};

export const viewport: Viewport = { themeColor: '#eef0ec', width: 'device-width', initialScale: 1 };

// Before first paint: hidden-until-revealed styles only apply when JS and motion are on.
const flags = `(function(){var d=document.documentElement;d.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('motion')})()`;

// Every page has an address on the plan, shown bottom-left.
const places: Record<string, { code: string; label: string }> = {
  '/': { code: 'Home', label: 'The map of fourteen projects' },
  '/about': { code: 'About', label: 'Huzaifa Imran' },
  ...Object.fromEntries(projects.map((p) => [`/work/${p.slug}`, { code: codeOf(p), label: p.name }])),
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: site.name,
  alternateName: site.full,
  jobTitle: site.role,
  url: site.url,
  email: `mailto:${site.email}`,
  address: { '@type': 'PostalAddress', addressLocality: 'Islamabad', addressCountry: 'PK' },
  sameAs: [site.linkedin, site.github],
};

// Survey lines for the loader: the plan's 7 x 2 grid, drawn while the page loads.
const survey = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `M${10 + i * 40} 10V110`),
  'M10 10H290', 'M10 55H290', 'M10 65H290', 'M10 110H290',
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable} ${kufi.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: flags }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div id="gl" aria-hidden="true" />
        <div id="curtain" aria-hidden="true">
          <div className="curtain__panel">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="curtain__img" alt="" data-curtain-img />
            <span className="curtain__label" data-curtain-label />
          </div>
        </div>
        <div id="loader" role="status" aria-label="Loading">
          <svg className="loader__grid" viewBox="0 0 300 120" aria-hidden="true">
            {survey.map((d) => <path key={d} d={d} pathLength={1} />)}
          </svg>
          <div className="loader__meta">
            <span>Surveying</span>
            <span className="loader__count" data-loader-count>000</span>
          </div>
        </div>
        <Frame
          places={places}
          email={site.email}
          work={(['A', 'B'] as const).map((r) => ({
            row: r === 'A' ? 'Row A' : 'Row B',
            note: r === 'A' ? 'Security products for DigiInn360, 2026' : 'Client sites, 2024 and 2025',
            items: projects.filter((p) => p.series === r).map((p) => ({ href: `/work/${p.slug}`, code: codeOf(p), name: p.name, kind: p.kind })),
          }))}
        />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <Motion />
      </body>
    </html>
  );
}
