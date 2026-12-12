import type { Metadata } from 'next';
import { Inter, Playfair_Display } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-playfair',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Made by Mia — Editorial Video Studio',
  description:
    'Screening room and 1080x1920 editorial MP4 exports for Made by Mia vertical shorts.',
  openGraph: {
    title: 'Made by Mia — Editorial Video Studio',
    description:
      'Screening room and 1080x1920 editorial MP4 exports for Made by Mia vertical shorts.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Made by Mia — Editorial Video Studio',
    description:
      'Screening room and 1080x1920 editorial MP4 exports for Made by Mia vertical shorts.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body
        className="font-sans bg-[#F4F6FA] text-[#151923] antialiased selection:bg-[#2563EB] selection:text-white"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
