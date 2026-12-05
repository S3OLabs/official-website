import {
  Box,
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  Hexagon,
  Layers,
  Server,
  Smartphone,
  Terminal,
  Wind,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { SectionHeader } from './SectionHeader';
import type { Section } from '@/types/content';

const ICON_MAP: Record<string, LucideIcon> = {
  react: Hexagon, 'next.js': Globe, nextjs: Globe, 'node.js': Server, nodejs: Server,
  typescript: Code2, postgresql: Database, postgres: Database, docker: Box,
  aws: Cloud, python: Terminal, kubernetes: Layers, graphql: Zap,
  mongodb: Database, redis: Cpu, 'tailwind css': Wind, tailwind: Wind,
  flutter: Smartphone,
};

// Next.js has no entry: its brand colour is near-white, so it inherits the text colour instead.
const COLOR_MAP: Record<string, string> = {
  react: '#38bdf8', 'node.js': '#68a063', nodejs: '#68a063',
  typescript: '#3178c6', postgresql: '#4f7fb5', postgres: '#4f7fb5', docker: '#2496ed',
  aws: '#ff9900', python: '#3776ab', kubernetes: '#326ce5', graphql: '#e10098',
  mongodb: '#47a248', redis: '#dc382d', 'tailwind css': '#06b6d4', tailwind: '#06b6d4',
  flutter: '#0ea5e9',
};

const DEFAULT_TECHS = [
  'React', 'Next.js', 'Node.js', 'TypeScript', 'PostgreSQL', 'Docker', 'AWS',
  'Python', 'Kubernetes', 'GraphQL', 'MongoDB', 'Redis', 'Tailwind CSS', 'Flutter',
];

function TechRow({ names, reverse, hidden }: { names: string[]; reverse?: boolean; hidden?: boolean }) {
  // Enough copies per half that the loop never runs out on very wide screens.
  const copies = Math.max(1, Math.ceil(18 / names.length));
  const half = Array.from({ length: copies }, () => names).flat();
  return (
    <div
      aria-hidden={hidden}
      className={`marquee ${reverse ? 'marquee-reverse' : ''}`}
      style={{ '--marquee-duration': `${half.length * 3.2}s` } as CSSProperties}
    >
      {[...half, ...half].map((name, i) => {
        const key = name.toLowerCase();
        const Icon = ICON_MAP[key] || Code2;
        const color = key in ICON_MAP ? COLOR_MAP[key] : '#6366f1';
        return (
          <div
            key={`${name}-${i}`}
            aria-hidden={i >= names.length}
            className="mr-4 flex shrink-0 items-center gap-3 rounded-full border border-gray-200/80 bg-white px-5 py-3 text-gray-900 dark:border-white/10 dark:bg-white/[0.03] dark:text-white"
          >
            <Icon size={18} style={color ? { color } : undefined} />
            <span className="whitespace-nowrap text-sm font-medium text-gray-700 dark:text-gray-200">{name}</span>
          </div>
        );
      })}
    </div>
  );
}

export function TechStack({ section }: { section?: Section }) {
  if (section?.visible === false) return null;

  const names = section?.cards?.length ? section.cards.map((card) => card.title) : DEFAULT_TECHS;

  return (
    <section className="overflow-hidden bg-white pb-24 transition-colors dark:bg-gray-900 md:pb-32">
      <div className="px-6 md:px-10">
        <SectionHeader
          eyebrow="Tech stack"
          title={section?.title || 'Our Technology Stack'}
          description={section?.description || 'Technologies we use to build world-class software'}
          align="center"
        />
      </div>
      <div className="marquee-wrap fade-x flex flex-col gap-4">
        <TechRow names={names} />
        <TechRow names={[...names].reverse()} reverse hidden />
      </div>
    </section>
  );
}
