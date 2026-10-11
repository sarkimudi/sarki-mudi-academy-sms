import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

/** Cache-bust so phones drop old UBA tab icon */
const ICON_V = 'sma-20261011b';

export const metadata: Metadata = {
  title: 'Sarki Mudi Academy',
  description: 'Education For a Brighter Tomorrow — Kamba, Kebbi State',
  applicationName: 'Sarki Mudi Academy Portal',
  icons: {
    icon: [
      { url: `/favicon.svg?v=${ICON_V}`, type: 'image/svg+xml' },
      { url: `/brand/logo.svg?v=${ICON_V}`, type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: [{ url: `/brand/logo.svg?v=${ICON_V}`, type: 'image/svg+xml' }],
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
