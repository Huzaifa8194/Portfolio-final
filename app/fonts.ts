import localFont from 'next/font/local';
import { Archivo, Reem_Kufi } from 'next/font/google';

// Display and plan lettering: Archivo, variable in width, set expanded like drawing titles.
export const display = Archivo({ subsets: ['latin'], axes: ['wdth'], variable: '--font-display', display: 'swap' });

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

// The one Arabic word on the site: عمران.
export const kufi = Reem_Kufi({ subsets: ['arabic'], weight: ['600'], variable: '--font-kufi', display: 'swap', preload: false });
