import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

/** Bump when logo/favicon changes so phones drop cached UBA icon */
const ICON_V = 'sma-crest-20261011';

export const metadata: Metadata = {
  title: 'Sarki Mudi Academy',
  description: 'Education For a Brighter Tomorrow — Kamba, Kebbi State',
  applicationName: 'Sarki Mudi Academy Portal',
  icons: {
    icon: [
      { url: `/favicon.svg?v=${ICON_V}`, type: 'image/svg+xml' },
      { url: `/favicon-32.png?v=${ICON_V}`, sizes: '32x32', type: 'image/png' },
      { url: `/brand/logo-128.png?v=${ICON_V}`, sizes: '128x128', type: 'image/png' },
      { url: `/favicon.ico?v=${ICON_V}`, sizes: 'any' },
    ],
    apple: [{ url: `/brand/logo-256.png?v=${ICON_V}`, sizes: '256x256', type: 'image/png' }],
    shortcut: `/favicon.svg?v=${ICON_V}`,
  },
};

export const viewport: Viewport = {
  themeColor: '#2C0404',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen`}>
        {children}
      </body>
    </html>
  );
}
