import widths from './pictureWidths.json';

/* Pictures rendered by scripts/visuals are saved in several widths; pictureWidths.json, written by
   that script, lists them. For those the browser is offered every width and picks the smallest that
   fits. An uploaded picture or an outside address has one file, so it gets no srcset. */
const known = widths as Record<string, number[]>;

export function srcSetFor(src?: string | null): string | undefined {
  const list = src ? known[src] : undefined;
  if (!src || !list || list.length < 2) return undefined;
  const full = list[list.length - 1];
  return list.map(width => `${width === full ? src : src.replace(/\.webp$/, `.w${width}.webp`)} ${width}w`).join(', ');
}

/* srcSet and sizes together, ready to spread onto an img. Empty when the picture has one file. */
export function responsive(src: string | null | undefined, sizes: string): { srcSet?: string; sizes?: string } {
  const srcSet = srcSetFor(src);
  return srcSet ? { srcSet, sizes } : {};
}
