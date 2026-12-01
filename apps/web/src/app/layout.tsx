import type { Metadata, Viewport } from 'next';
import { Montserrat } from 'next/font/google';
import { DeferredToaster } from '@/components/layout/deferred-toaster';
import { Providers } from '@/components/providers';
import './globals.css';

const SPLASH_PRECHECK_SCRIPT =
  "try{if(sessionStorage.getItem('trce-splash-seen')==='1'){document.documentElement.dataset.trceSplashSeen='1';}}catch{}";

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  style: ['normal'],
  variable: '--font-montserrat',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#061716',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'Trce',
  description:
    'Identitas digital pakaian untuk pakai ulang, rekomendasi rute akhir masa pakai, dan pemilahan serat di titik kumpul.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={montserrat.variable} suppressHydrationWarning>
      <head>
        <script
          id="trce-splash-precheck"
          dangerouslySetInnerHTML={{ __html: SPLASH_PRECHECK_SCRIPT }}
        />
      </head>
      <body className="min-h-screen trce-page-bg text-[#061716] antialiased selection:bg-[#0F766E] selection:text-white">
        <Providers>{children}</Providers>
        <DeferredToaster />
      </body>
    </html>
  );
}
