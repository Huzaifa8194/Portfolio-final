import type { Metadata, Viewport } from 'next';
import { Frame } from '@/components/Frame';
import { Motion } from '@/components/Motion';
import { Footer } from '@/components/Footer';
import { projects, site } from '@/data/site';
import { display, text, mono, kufi } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}, ${site.role}`, template: `%s | ${site.name}` },
  description: site.description,
  alternates: { canonical: './' },
  openGraph: { type: 'website', siteName: site.name, title: `${site.name}, ${site.role}`, description: site.description, images: ['/og.png'] },
  twitter: { card: 'summary_large_image', title: `${site.name}, ${site.role}`, description: site.description, images: ['/og.png'] },
};

export const viewport: Viewport = { themeColor: '#e4e5dc', width: 'device-width', initialScale: 1 };

// Before first paint: hidden-until-revealed styles only apply when JS and motion are on.
// The lights setting is restored here too, so a returning visitor never sees a flash of daylight.
const flags = `(function(){var d=document.documentElement;d.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('motion');try{if(localStorage.getItem('lights')==='uv')d.dataset.light='uv'}catch(e){}})()`;

// Every page carries a serial, shown bottom-left like a banknote's.
const serials: Record<string, { no: string; label: string }> = {
  '/': { no: 'No. HI 000001', label: 'Index' },
  '/about': { no: 'No. HI 000002', label: 'About' },
  ...Object.fromEntries(projects.map((p) => [`/work/${p.slug}`, { no: `No. ${p.serial}`, label: p.name }])),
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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-light="day" className={`${display.variable} ${text.variable} ${mono.variable} ${kufi.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: flags }} />
      </head>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div id="gl" aria-hidden="true" />
        <div id="curtain" aria-hidden="true">
          <div className="curtain__panel">
            <span className="curtain__label" data-curtain-label />
          </div>
        </div>
        <div id="torch" aria-hidden="true"><span /></div>
        <div id="loader" role="status" aria-label="Loading">
          <canvas className="loader__rosette" data-loader-rosette aria-hidden="true" />
          <div className="loader__meta">
            <span>Printing</span>
            <span className="loader__count" data-loader-count>No. 000000</span>
          </div>
        </div>
        <Frame serials={serials} email={site.email} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
        <Motion />
      </body>
    </html>
  );
}
