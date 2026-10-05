import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ScrollReveal } from '@/components/ScrollReveal';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Sarki Mudi Academy',
  description: 'Education For a Brighter Tomorrow — Kamba, Kebbi State',
  applicationName: 'Sarki Mudi Academy Portal',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/logo-128.png', sizes: '128x128', type: 'image/png' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: [{ url: '/brand/logo-256.png', sizes: '256x256', type: 'image/png' }],
    shortcut: '/favicon.svg',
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
        <ScrollReveal />
        {children}
      </body>
    </html>
  );
}
