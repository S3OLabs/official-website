'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowIcon } from './links';

/* srcSet lists the smaller copies of a picture, when it has them (see lib/pictures). */
export type ExplorerService = { slug: string; title: string; text: string; image: string; srcSet?: string };
export type ExplorerGroup = { id: string; name: string; services: ExplorerService[] };

/* The home page's view of the catalogue: one group of services open at a time, with a picture
   of whichever service is under the pointer or has keyboard focus. */
export function ServiceExplorer({ groups }: { groups: ExplorerGroup[] }) {
  const all = groups.flatMap(group => group.services);
  const [openId, setOpenId] = useState<string | null>(groups[0]?.id ?? null);
  const [recent, setRecent] = useState<string[]>(all[0] ? [all[0].slug] : []);
  /* Small pictures are only fetched for groups the visitor has opened. */
  const [opened, setOpened] = useState<string[]>(groups[0] ? [groups[0].id] : []);
  const active = all.find(service => service.slug === recent[0]) ?? all[0];
  const showPreview = all.some(service => service.image);

  const activate = (slug: string) => setRecent(previous => (previous[0] === slug ? previous : [slug, ...previous.filter(item => item !== slug)].slice(0, 3)));

  function toggle(group: ExplorerGroup) {
    if (group.id === openId) return setOpenId(null);
    setOpenId(group.id);
    setOpened(previous => (previous.includes(group.id) ? previous : [...previous, group.id]));
    if (group.services[0]) activate(group.services[0].slug);
  }

  /* Only pictures that can be shown soon are in the page: the open group's and the last few viewed. */
  const openGroup = groups.find(group => group.id === openId);
  const pictures = all.filter(service => service.image && (recent.includes(service.slug) || openGroup?.services.includes(service)));

  return (
    <div className="explorer" data-preview={showPreview}>
      <div className="explorer__list">
        {groups.map(group => {
          const open = group.id === openId;
          return (
            <div key={group.id} className="explorer__group" data-open={open}>
              <h3>
                <button type="button" className="explorer__head" aria-expanded={open} aria-controls={'services-' + group.id} onClick={() => toggle(group)}>
                  <span className="explorer__name">{group.name}</span>
                  <span className="explorer__count t-data">{group.services.length} {group.services.length === 1 ? 'service' : 'services'}</span>
                  <span className="sign" aria-hidden="true" />
                </button>
              </h3>
              <div id={'services-' + group.id} className="fold" inert={!open}>
                <ul className="fold__inner">
                  {group.services.map(service => (
                    <li key={service.slug}>
                      <Link
                        href={'/services/' + service.slug}
                        className="explorer__item hoverable"
                        data-active={service.slug === active?.slug}
                        onMouseEnter={() => activate(service.slug)}
                        onFocus={() => activate(service.slug)}
                      >
                        {showPreview && (
                          <span className="explorer__thumb">
                            {service.image && opened.includes(group.id) && (
                              <img src={service.image} srcSet={service.srcSet} sizes={service.srcSet ? '84px' : undefined} alt="" width={96} height={72} loading="lazy" decoding="async" />
                            )}
                          </span>
                        )}
                        <span className="min-w-0">
                          <span className="explorer__item-title">{service.title}</span>
                          <span className="explorer__item-text">{service.text}</span>
                        </span>
                        <ArrowIcon dir="right" ring />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {showPreview && active && (
        <div className="explorer__preview" aria-hidden="true">
          <div className="explorer__frame">
            {pictures.map(service => (
              <img key={service.slug} src={service.image} srcSet={service.srcSet} sizes={service.srcSet ? '(min-width: 1024px) min(33vw, 450px), 1px' : undefined} alt="" width={1600} height={1200} loading="lazy" decoding="async" data-on={service.slug === active.slug} />
            ))}
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-6">
            <p className="font-display text-lg font-semibold tracking-tight">{active.title}</p>
            <p className="t-label shrink-0">Interface concept</p>
          </div>
        </div>
      )}
    </div>
  );
}
