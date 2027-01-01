import { Inter, Plus_Jakarta_Sans } from 'next/font/google';

/* Type for the admin console and the sign-in pages. Loaded from their layouts so the public
   website does not download it. */
const inter = Inter({ subsets: ['latin'], variable: '--font-dm' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-space', weight: ['500', '600', '700', '800'] });

/* Declared at :root because dialogs and menus render in portals outside the page wrapper. */
export const adminFontCss = `:root{--font-dm:${inter.style.fontFamily};--font-space:${jakarta.style.fontFamily}}`;
