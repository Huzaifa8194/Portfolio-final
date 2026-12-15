import localFont from 'next/font/local';
import { Martian_Mono, Reem_Kufi } from 'next/font/google';

// Display: Panchang, an ultra-wide grotesk with the stance of banknote lettering.
export const display = localFont({
  src: [
    { path: '../fonts/panchang-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/panchang-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-display',
  display: 'swap',
});

// Text and UI: Switzer.
export const text = localFont({
  src: [
    { path: '../fonts/switzer-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/switzer-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/switzer-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-text',
  display: 'swap',
});

// Serial numbers, microprint and data.
export const mono = Martian_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-mono', display: 'swap' });

// The hidden ink: the name in Arabic, in a geometric Kufi.
export const kufi = Reem_Kufi({ subsets: ['arabic'], weight: ['600'], variable: '--font-kufi', display: 'swap', preload: false });
