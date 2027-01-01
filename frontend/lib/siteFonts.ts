import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google';

/* Public website type: Bricolage Grotesque for display, Geist for reading, Geist Mono for labels and data. */
export const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display', axes: ['opsz'], display: 'swap' });
export const body = Geist({ subsets: ['latin'], variable: '--font-body', display: 'swap' });
export const code = Geist_Mono({ subsets: ['latin'], variable: '--font-code', display: 'swap' });

export const siteFontClass = `${display.variable} ${body.variable} ${code.variable}`;
/* Dialogs and toasts render outside the .site wrapper, so the reading face is also exposed at :root. */
export const siteFontCss = `:root{--font-dm:${body.style.fontFamily}}`;
