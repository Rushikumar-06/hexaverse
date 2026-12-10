import type { Metadata, Viewport } from 'next';
import { Anton, Archivo } from 'next/font/google';
import { MotionProvider } from '@/components/fest/motion';
import { Toaster } from '@/components/ui/sonner';
import './globals.css';

const display = Anton({ subsets: ['latin'], weight: '400', variable: '--font-poster', display: 'swap' });
const body = Archivo({ subsets: ['latin'], variable: '--font-body', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Hexavers — NIAT Sports Fest', template: '%s · Hexavers' },
  description: 'Schedules, results and house standings for the NIAT Sports Fest.',
};

export const viewport: Viewport = { themeColor: '#0A1630', viewportFit: 'cover' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-ground text-white">
        <MotionProvider>{children}</MotionProvider>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
