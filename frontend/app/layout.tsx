import type { Metadata } from 'next';
/* Order matters: the public website's component styles come first so Tailwind utilities can refine them. */
import '../styles/site.css';
import '../styles/globals.css';
import { UiProvider } from '@/contexts/UiProvider';

/* Route groups add their own metadata: the public website in app/(site), the sign-in pages in app/(auth). */
export const metadata: Metadata = {
  title: { template: '%s | S3O Labs', default: 'S3O Labs' },
  applicationName: 'S3O Labs',
};

/* Runs before first paint. It marks that scripts are available (scroll reveals only hide content
   when they can show it again) and restores a saved dark theme for the public website. If the
   page scripts never start, the mark is removed so nothing stays hidden. */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(localStorage.getItem('s3olabs-theme')==='dark')d.setAttribute('data-theme','dark')}catch(e){}setTimeout(function(){if(!window.__s3oReady)d.classList.remove('js')},6000)})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <UiProvider>{children}</UiProvider>
      </body>
    </html>
  );
}
