'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check } from 'lucide-react';

/* The picture in the hero: a working sketch of the kind of operations console we build.
   Everything in it is demo data, and the whole block is hidden from assistive technology. */

const TABS = ['Overview', 'Automations', 'Domains', 'Monitoring'];

const JOBS = [
  { name: 'Revenue report consolidation', meta: 'Finance · daily 02:00' },
  { name: 'Expired-domain shortlist', meta: 'SEO · every 6 h' },
  { name: 'Backlink audit refresh', meta: 'SEO · daily 04:30' },
  { name: 'Social posts: schedule and publish', meta: 'Marketing · 09:00' },
  { name: 'Security log review', meta: 'Infrastructure · hourly' },
];

const DOMAINS = [
  { name: 'northfield.example', score: 62, links: '1,284', drop: '2 d', state: 'Shortlist', tone: 'accent' },
  { name: 'harborlane.example', score: 48, links: '731', drop: '3 d', state: 'Watch', tone: 'plain' },
  { name: 'reelweekly.example', score: 55, links: '2,019', drop: '5 d', state: 'Shortlist', tone: 'accent' },
  { name: 'cedarpost.example', score: 37, links: '412', drop: '6 d', state: 'Skip', tone: 'muted' },
  { name: 'tablestakes.example', score: 71, links: '3,377', drop: '9 d', state: 'Bid placed', tone: 'ok' },
  { name: 'brightmill.example', score: 44, links: '598', drop: '11 d', state: 'Watch', tone: 'plain' },
];

const EVENTS = [
  { time: '14:02', text: 'TLS certificate renewed', scope: 'API gateway', tone: 'ok' },
  { time: '13:47', text: 'Unusual sign-in blocked', scope: 'Back office', tone: 'warn' },
  { time: '13:20', text: 'Nightly backup verified', scope: 'Database', tone: 'ok' },
  { time: '12:58', text: 'Patch window completed', scope: '12 hosts', tone: 'ok' },
];

const LATENCY = [46, 44, 47, 41, 43, 39, 42, 38, 40, 45, 37, 36, 39, 34, 38, 33, 36, 41, 35, 31, 34, 30, 33, 29, 32, 35, 28, 31, 27, 30];
const CHART = { width: 300, height: 72 };
const points = LATENCY.map((value, index) => [
  Math.round((index / (LATENCY.length - 1)) * CHART.width * 10) / 10,
  Math.round((CHART.height - 6 - ((value - 24) / 26) * (CHART.height - 14)) * 10) / 10,
]);
const line = points.map(([x, y], index) => (index ? 'L' : 'M') + x + ' ' + y).join(' ');
const STEP = 3400;

export function Console() {
  const root = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(2);
  const [running, setRunning] = useState(false);

  /* The demo only advances while it is on screen, and stays still for visitors who prefer reduced motion. */
  useEffect(() => {
    const element = root.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      window.clearInterval(timer);
      setRunning(entry.isIntersecting);
      if (entry.isIntersecting) timer = window.setInterval(() => setTick(value => value + 1), STEP);
    }, { threshold: 0.15 });
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  const active = tick % JOBS.length;
  const focus = tick % DOMAINS.length;

  return (
    <div ref={root} className="console" data-running={running} aria-hidden="true" style={{ '--step': STEP + 'ms' } as CSSProperties}>
      <div className="console__bar">
        <div className="flex items-center gap-3">
          <img src="/brand/s3olabs-icon.webp" alt="" width={18} height={21} className="h-[21px] w-[18px]" />
          <span className="font-medium text-ink">Operations console</span>
          <span className="console__demo">Demo data</span>
        </div>
        <div className="console__tabs">
          {TABS.map((tab, index) => <span key={tab} className="console__tab" data-on={index === 0}>{tab}</span>)}
        </div>
        <div className="flex items-center gap-2 text-muted">
          <span className="console__dot" />
          <span className="hidden sm:inline">All systems normal</span>
        </div>
      </div>

      <div className="console__grid">
        <section className="console__panel">
          <header className="console__head"><span>Automation runs</span><span className="console__count">{JOBS.length} scheduled</span></header>
          <ul>
            {JOBS.map((job, index) => {
              const state = index < active ? 'done' : index === active ? 'running' : 'queued';
              return (
                <li key={job.name} className="console__job" data-state={state}>
                  <span className="console__status">{state === 'done' && <Check size={11} strokeWidth={3} />}</span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{job.name}</span>
                    <span className="block truncate text-xs text-muted">{job.meta}</span>
                  </span>
                  <span className="console__state">{state === 'done' ? 'Done' : state === 'running' ? 'Running' : 'Queued'}</span>
                  {state === 'running' && <span key={tick} className="console__progress" />}
                </li>
              );
            })}
          </ul>
        </section>

        <section className="console__panel console__panel--table">
          <header className="console__head"><span>Domain watch</span><span className="console__count">Dropping within 14 days</span></header>
          <div className="console__row console__row--head">
            <span>Domain</span><span>Authority</span><span className="console__wide">Ref. domains</span><span className="console__wide">Drops in</span><span>Status</span>
          </div>
          {DOMAINS.map((domain, index) => (
            <div key={domain.name} className="console__row" data-focus={index === focus}>
              <span className="truncate text-ink">{domain.name}</span>
              <span className="flex items-center gap-2">
                <span className="w-5 text-right">{domain.score}</span>
                <span className="console__meter"><span style={{ width: domain.score + '%' }} /></span>
              </span>
              <span className="console__wide">{domain.links}</span>
              <span className="console__wide">{domain.drop}</span>
              <span><span className="console__chip" data-tone={domain.tone}>{domain.state}</span></span>
            </div>
          ))}
        </section>

        <section className="console__panel console__panel--monitor">
          <header className="console__head"><span>Monitoring</span><span className="console__count">24 / 24 checks passing</span></header>
          <div className="console__chart">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted">Response time, last 30 min</span>
              <span className="font-code text-ink">184 ms</span>
            </div>
            <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} preserveAspectRatio="none" className="mt-2 h-[72px] w-full overflow-visible">
              <defs>
                <linearGradient id="console-area" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="rgb(var(--accent))" stopOpacity="0.28" />
                  <stop offset="1" stopColor="rgb(var(--accent))" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line} L${CHART.width} ${CHART.height} L0 ${CHART.height} Z`} fill="url(#console-area)" />
              <path d={line} fill="none" stroke="rgb(var(--accent))" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
          </div>
          <ul className="console__events">
            {EVENTS.map(event => (
              <li key={event.time} data-tone={event.tone}>
                <span className="font-code text-muted">{event.time}</span>
                <span className="min-w-0 truncate text-ink-2">{event.text}</span>
                <span className="truncate text-muted">{event.scope}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
