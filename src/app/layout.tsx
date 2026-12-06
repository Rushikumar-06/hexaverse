import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Hanken_Grotesk } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const display = Big_Shoulders({ subsets: ['latin'], weight: ['700', '800', '900'], variable: '--font-display', display: 'swap', adjustFontFallback: false });
const body = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Hexaverse — NIAT Sports Fest', template: '%s · Hexaverse' },
  description: 'Schedules, results and house standings for the NIAT Sports Fest.',
};

export const viewport: Viewport = { themeColor: '#011931' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
