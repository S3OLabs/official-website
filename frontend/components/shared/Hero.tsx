'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ScrollReveal } from './ScrollReveal';
import { CountUp } from './CountUp';
import type { Section } from '@/types/content';

const FADE_MS = 500;

export type HeroStat = { end: number; suffix: string; label: string };

function splitTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length < 4) return { lead: title, accent: '' };
  return { lead: words.slice(0, -2).join(' '), accent: words.slice(-2).join(' ') };
}

export function Hero({
  section,
  stats,
}: {
  section: Section;
  stats: HeroStat[];
}) {
  const videos = (section.videos || []).filter(Boolean);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const source = videos.length ? videos[index % videos.length] : "";

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (!source || section.autoplay === false || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.pause(); setStarted(false); setVisible(false); return; }
    el.src = source;
    el.load();
    el.play().catch(() => {});
  }, [source, section.autoplay]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Fade to dark before swapping the source so the next clip never pops in.
  const goTo = useCallback((next: number) => {
    window.clearTimeout(timer.current);
    setVisible(false);
    timer.current = window.setTimeout(() => setIndex(next), FADE_MS);
  }, []);

  const onTimeUpdate = () => {
    const el = videoRef.current;
    if (el && fillRef.current && el.duration) {
      fillRef.current.style.transform = `scaleX(${el.currentTime / el.duration})`;
    }
  };

  const { lead, accent } = splitTitle(section.title);

  return (
    <section className="bg-white px-3 pb-2 pt-3 transition-colors dark:bg-gray-900 sm:px-4 sm:pt-4 lg:px-6">
      <div className="hero-frame relative isolate flex flex-col overflow-clip rounded-[28px] bg-[#050816] shadow-[0_50px_100px_-40px_rgba(15,23,42,0.6)] ring-1 ring-slate-900/10 dark:ring-white/10 lg:rounded-[36px]">
        <img
          src={section.image}
          alt=""
          aria-hidden
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${started ? 'opacity-0' : 'opacity-100'}`}
        />
        <video
          ref={videoRef}
          muted
          playsInline
          preload="auto"
          aria-hidden
          tabIndex={-1}
          onPlaying={() => {
            setVisible(true);
            setStarted(true);
          }}
          onEnded={() => goTo((index + 1) % videos.length)}
          onTimeUpdate={onTimeUpdate}
          className={`hero-video-zoom absolute inset-0 h-full w-full object-cover transition-opacity ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}
          style={{ transitionDuration: `${FADE_MS}ms` }}
        />

        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-r from-[#050816]/95 via-[#050816]/80 to-[#050816]/60 lg:to-[#050816]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050816] via-[#050816]/10 to-[#050816]/50" />
          <div className="hero-glow absolute -left-40 -top-48 h-[620px] w-[620px] rounded-full bg-indigo-600/30 blur-[130px]" />
          <div className="hero-glow hero-glow-alt absolute -bottom-56 left-1/3 h-[520px] w-[520px] rounded-full bg-sky-500/15 blur-[130px]" />
          <div className="hero-grid absolute inset-0" />
        </div>

        <div className="relative z-10 flex flex-1 items-center">
          <div className="mx-auto flex w-full max-w-7xl flex-col justify-center px-6 py-16 sm:px-8 md:px-10 lg:py-14">
            <div>
              <ScrollReveal delay={220} duration={900}>
                <h1 className="mt-7 text-balance text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.035em] text-white sm:text-[3.25rem] lg:text-[3rem] xl:text-[4rem] 2xl:text-[4.5rem]">
                  {lead}
                  {accent && (
                    <>
                      {' '}
                      <span className="hero-accent">{accent}</span>
                    </>
                  )}
                </h1>
              </ScrollReveal>
              <ScrollReveal delay={360} duration={900}>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                  {section.description}
                </p>
              </ScrollReveal>
              <ScrollReveal delay={500} duration={900}>
                <div className="mt-10 flex flex-wrap items-center gap-4">
                  {section.button && section.href && <a
                    href={section.href}
                    className="group inline-flex items-center gap-3 rounded-full bg-white py-2 pl-7 pr-2 text-sm font-semibold text-slate-950 shadow-[0_12px_40px_-12px_rgba(255,255,255,0.45)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-12px_rgba(165,180,252,0.75)]"
                  >
                    {section.button}
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-indigo-600 text-white transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-indigo-500">
                      <ArrowRight size={16} />
                    </span>
                  </a>}
                  {section.secondaryButton && section.secondaryHref && <a
                    href={section.secondaryHref}
                    className="inline-flex items-center rounded-full border border-white/20 bg-white/[0.06] px-7 py-[1.125rem] text-sm font-medium text-white backdrop-blur-md transition-colors duration-300 hover:border-white/40 hover:bg-white/[0.12]"
                  >
                    {section.secondaryButton}
                  </a>}
                </div>
              </ScrollReveal>
            </div>

          </div>
        </div>

        {(stats.length > 0 || (videos.length > 0 && section.autoplay !== false)) && <div className="relative z-10 border-t border-white/10 bg-[#050816]/40 backdrop-blur-md">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6 sm:px-8 md:px-10 lg:flex-row lg:items-center lg:justify-between">
            <ul className="grid grid-cols-2 gap-y-5 sm:grid-cols-4">
              {stats.map((s, i) => (
                <li
                  key={s.label}
                  className={`pr-6 sm:pr-10 ${i > 0 ? 'sm:border-l sm:border-white/10 sm:pl-10' : ''}`}
                >
                  <p className="font-display text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">
                    <CountUp end={s.end} suffix={s.suffix} duration={1800 + i * 250} />
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{s.label}</p>
                </li>
              ))}
            </ul>

            {videos.length > 0 && section.autoplay !== false && <div className="flex items-center gap-4">
              <span className="text-[11px] font-medium tabular-nums text-white/75">
                {String(index + 1).padStart(2, '0')}
                <span className="text-white/30"> / {String(videos.length).padStart(2, '0')}</span>
              </span>
              <div className="flex items-center gap-2">
                {videos.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => i !== index && goTo(i)}
                    aria-label={`Show background video ${i + 1}`}
                    aria-current={i === index}
                    className="group flex h-6 items-center"
                  >
                    <span
                      className={`block h-[2px] overflow-hidden rounded-full bg-white/20 transition-all duration-500 ${i === index ? 'w-14' : 'w-6 group-hover:bg-white/50'}`}
                    >
                      {i === index && (
                        <span
                          ref={fillRef}
                          className="block h-full w-full origin-left bg-white transition-transform duration-300 ease-linear"
                          style={{ transform: 'scaleX(0)' }}
                        />
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </div>}
          </div>
        </div>}
      </div>
    </section>
  );
}
