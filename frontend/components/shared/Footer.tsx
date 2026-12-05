import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';

const linkClass = 'transition-colors duration-300 hover:text-white';
const headingClass = 'mb-1 text-[11px] font-semibold uppercase tracking-[.22em] text-white/40';

export function Footer({ brand, footerText }: { brand: string; footerText: string }) {
  const year = new Date().getFullYear();
  return (
    <footer className="relative isolate overflow-clip bg-[#050816] text-sm text-slate-400">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] bg-[radial-gradient(ellipse_55%_100%_at_50%_0%,rgba(79,70,229,0.22),transparent_72%)]"
      />
      <div className="mx-auto max-w-7xl px-6 pb-12 pt-20 md:px-10 md:pt-24">
        <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          <ScrollReveal className="flex flex-col gap-5 lg:col-span-5">
            <Link
              href="/"
              className="self-start font-[family-name:var(--font-space)] text-base font-bold tracking-[.16em] text-white"
            >
              {brand}
            </Link>
            <p className="max-w-xs leading-relaxed">
              {footerText || 'Building reliable software solutions for businesses that want to grow.'}
            </p>
          </ScrollReveal>

          <ScrollReveal delay={90} className="flex flex-col gap-3 lg:col-span-2">
            <h4 className={headingClass}>Company</h4>
            <Link href="/about" className={linkClass}>About</Link>
            <Link href="/#services" className={linkClass}>Services</Link>
            <Link href="/projects" className={linkClass}>Projects</Link>
            <Link href="/blog" className={linkClass}>Blog</Link>
          </ScrollReveal>

          <ScrollReveal delay={180} className="flex flex-col gap-3 lg:col-span-2">
            <h4 className={headingClass}>Services</h4>
            <Link href="/services" className={linkClass}>Custom Software</Link>
            <Link href="/services" className={linkClass}>Web Applications</Link>
            <Link href="/services" className={linkClass}>Mobile Development</Link>
            <Link href="/services" className={linkClass}>Cloud &amp; DevOps</Link>
          </ScrollReveal>

          <ScrollReveal delay={270} className="flex flex-col gap-3 lg:col-span-3">
            <h4 className={headingClass}>Contact</h4>
            <a href="mailto:hello@s3olabs.studio" className={linkClass}>hello@s3olabs.studio</a>
            <a href="tel:+15550000000" className={linkClass}>+1 (555) 000-0000</a>
            <span>San Francisco, CA</span>
          </ScrollReveal>
        </div>

        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 md:flex-row">
          <span>&copy; {year} {brand}. All rights reserved.</span>
          <div className="flex gap-6">
            <Link href="/login" className={linkClass}>Sign in</Link>
            <Link href="/register" className={linkClass}>Create account</Link>
          </div>
        </div>
      </div>

      <p
        aria-hidden
        className="m-0 -mb-[0.16em] select-none bg-gradient-to-b from-white/[0.16] to-white/0 bg-clip-text text-center font-[family-name:var(--font-space)] text-[clamp(4.5rem,21vw,21rem)] font-bold leading-[0.8] tracking-[-0.04em] text-transparent"
      >
        {brand}
      </p>
    </footer>
  );
}
