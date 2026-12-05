'use client';
import { ScrollReveal } from './ScrollReveal';
import { SectionHeader } from './SectionHeader';

export type TeamMember = { id: string; name: string; role: string; image: string };

const FALLBACK: TeamMember[] = [
  { id: 'f1', name: 'Alexander Chen', role: 'CEO & Co-Founder', image: '/images/team/ceo.jpg' },
  { id: 'f2', name: 'Sarah Mitchell', role: 'CTO & Co-Founder', image: '/images/team/cto.jpg' },
  { id: 'f3', name: 'James Rivera', role: 'VP of Engineering', image: '/images/team/vp-eng.jpg' },
  { id: 'f4', name: 'Emily Nakamura', role: 'Head of Design', image: '/images/team/design.jpg' },
];

function TeamImage({ name, src }: { name: string; src: string }) {
  const initials = name.split(' ').map((w) => w[0]).join('');
  return (
    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100 dark:bg-white/5">
      <span className="absolute inset-0 flex items-center justify-center text-4xl font-semibold text-gray-300 dark:text-white/20">
        {initials}
      </span>
      {src && (
        <img
          src={src}
          alt={name}
          loading="lazy"
          className="relative h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-gray-950/60 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
    </div>
  );
}

export function Leadership({ members }: { members?: TeamMember[] }) {
  const team = members?.length ? members : FALLBACK;
  return (
    <section className="bg-white px-6 py-24 transition-colors dark:bg-gray-900 md:px-10 md:py-32">
      <div className="mx-auto max-w-7xl">
        <SectionHeader eyebrow="Leadership" title="Our leadership team" align="center" />
        <div className="flex flex-wrap justify-center gap-6">
          {team.map((m, i) => (
            <ScrollReveal key={m.id} delay={i * 110} duration={900} className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]">
              <div className="group">
                <TeamImage name={m.name} src={m.image} />
                <div className="mt-5 text-center">
                  <h3 className="text-base font-semibold text-gray-950 dark:text-white">{m.name}</h3>
                  {m.role && <p className="mt-1 text-sm font-medium text-indigo-600 dark:text-indigo-400">{m.role}</p>}
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
