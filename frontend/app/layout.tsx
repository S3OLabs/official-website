import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import '../styles/globals.css';
import { UiProvider } from '@/contexts/UiProvider';
import { BRAND_SLOGAN } from '@/lib/brand';

const inter = Inter({ subsets: ['latin'], variable: '--font-dm' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-space', weight: ['500', '600', '700', '800'] });
export const metadata: Metadata = {
  title: { template: '%s | S3O Labs', default: `S3O Labs — ${BRAND_SLOGAN}` },
  description: `${BRAND_SLOGAN}. S3O Labs turns business strategy into software solutions that deliver meaningful results.`,
  keywords: ['software development', 'web design', 'digital agency', 'S3O Labs'],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: 'S3O Labs',
    title: `S3O Labs — ${BRAND_SLOGAN}`,
    description: BRAND_SLOGAN,
  },
};

const themeScript = `(function(){try{var t=localStorage.getItem('s3olabs-theme');if(t!=='light')document.documentElement.setAttribute('data-theme','dark')}catch(e){document.documentElement.setAttribute('data-theme','dark')}})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.variable} ${jakarta.variable}`}>
        <UiProvider>{children}</UiProvider>
      </body>
    </html>
  );
}
