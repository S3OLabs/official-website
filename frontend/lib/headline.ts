/* A headline can name several audiences in square brackets, separated by a vertical bar:

     We build and maintain the systems behind [iGaming companies | marketing agencies | your business].

   The hero shows them one at a time in the order written, and anything after the bracket (here
   the full stop) stays attached to each one. A title without this pattern is shown as written. */
export type RotatingHeadline = { before: string; options: string[]; phrases: string[] };

const PATTERN = /^([^[\]]*)\[([^[\]]*\|[^[\]]*)\]([^[\]]*)$/;
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

export function parseHeadline(title: string): RotatingHeadline | null {
  const match = title.match(PATTERN);
  if (!match) return null;
  const options = match[2].split('|').map(tidy).filter(Boolean).slice(0, 6);
  if (options.length < 2) return null;
  const tail = tidy(match[3]);
  const joint = /^[\p{L}\p{N}(]/u.test(tail) ? ' ' : '';
  return { before: tidy(match[1]), options, phrases: options.map(option => option + joint + tail) };
}

/* One plain sentence for page titles and link previews. It ends with the last audience, which by
   convention is the most general one. */
export function plainHeadline(title: string) {
  const headline = parseHeadline(title);
  if (!headline) return tidy(title);
  return [headline.before, headline.phrases[headline.phrases.length - 1]].filter(Boolean).join(' ');
}

/* The whole sentence with every audience in it, for screen readers. */
export function spokenHeadline(title: string) {
  const headline = parseHeadline(title);
  if (!headline) return tidy(title);
  const tail = headline.phrases[0].slice(headline.options[0].length);
  const list = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' }).format(headline.options);
  return [headline.before, list + tail].filter(Boolean).join(' ');
}
