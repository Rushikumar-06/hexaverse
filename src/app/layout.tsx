import type { Metadata, Viewport } from 'next';
import { Barlow_Condensed, Source_Sans_3 } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const display = Barlow_Condensed({
  subsets: ['latin'], weight: '800', style: ['normal', 'italic'],
  variable: '--font-festival', display: 'swap',
});
const body = Source_Sans_3({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Hexavers — NIAT Sports Fest', template: '%s · Hexavers' },
  description: 'Schedules, results and house standings for the NIAT Sports Fest.',
};

export const viewport: Viewport = { themeColor: '#051A2B', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
