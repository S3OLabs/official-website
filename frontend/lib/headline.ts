/* A headline can name several audiences in square brackets, separated by a vertical bar:

     We build and maintain the systems behind [iGaming companies | marketing agencies | your business].

   The hero shows them one at a time in the order written, and anything after the bracket (here
   the full stop) stays attached to each one. A list with one audience, or none, is shown as an
   ordinary sentence, and a title without brackets is shown as written. In the admin the list is
   edited row by row under the heading field (SiteEditor.tsx), so nobody has to type the brackets. */
export type RotatingHeadline = { before: string; options: string[]; phrases: string[] };

/* The most audiences one headline shows. */
export const MAX_AUDIENCES = 6;

const PATTERN = /^([^[\]]*)\[([^[\]]*)\]([^[\]]*)$/;
const tidy = (text: string) => text.replace(/\s+/g, ' ').trim();

/* The headline as one sentence, with one audience (or none) where the list was. */
function sentence(before: string, audience: string, after: string) {
  const tail = tidy(after);
  const spaced = /^[\p{L}\p{N}(]/u.test(tail);
  return [tidy(before), audience ? audience + (spaced ? ' ' : '') + tail : tail].filter(Boolean).join(audience || spaced ? ' ' : '');
}

export function parseHeadline(title: string): RotatingHeadline | null {
  const match = title.match(PATTERN);
  if (!match) return null;
  const options = match[2].split('|').map(tidy).filter(Boolean).slice(0, MAX_AUDIENCES);
  if (options.length < 2) return null;
  const tail = tidy(match[3]);
  const joint = /^[\p{L}\p{N}(]/u.test(tail) ? ' ' : '';
  return { before: tidy(match[1]), options, phrases: options.map(option => option + joint + tail) };
}

/* One plain sentence for page titles and link previews. It ends with the last audience, which by
   convention is the most general one. */
export function plainHeadline(title: string) {
  const headline = parseHeadline(title);
  if (headline) return [headline.before, headline.phrases[headline.phrases.length - 1]].filter(Boolean).join(' ');
  /* A list with one audience, or none, reads as an ordinary sentence without the brackets. */
  const match = title.match(PATTERN);
  return match ? sentence(match[1], match[2].split('|').map(tidy).find(Boolean) ?? '', match[3]) : tidy(title);
}

/* The whole sentence with every audience in it, for screen readers. */
export function spokenHeadline(title: string) {
  const headline = parseHeadline(title);
  if (!headline) return plainHeadline(title);
  const tail = headline.phrases[0].slice(headline.options[0].length);
  const list = new Intl.ListFormat('en-GB', { style: 'long', type: 'conjunction' }).format(headline.options);
  return [headline.before, list + tail].filter(Boolean).join(' ');
}

/* For the editor: the audiences as written, blank rows included. A headline without brackets has
   none. The answer is null when the brackets do not form one list, which the rows cannot edit. */
export function headlineOptions(title: string): string[] | null {
  const match = title.match(PATTERN);
  if (match) return match[2].split('|').map(tidy);
  return /[[\]]/.test(title) ? null : [];
}

/* For the editor: the same headline with another list of audiences. A headline without a list gets
   one at its end, in front of the closing punctuation, and an empty list takes the brackets away. */
export function withHeadlineOptions(title: string, options: string[]) {
  const list = options.map(option => option.replace(/[[\]|]/g, '')).join(' | ');
  const match = title.match(PATTERN);
  if (match) return options.length ? `${match[1]}[${list}]${match[3]}` : sentence(match[1], '', match[3]);
  if (!options.length || /[[\]]/.test(title)) return title;
  const [, body, stop] = title.match(/^([\s\S]*?)\s*([.!?…]*)\s*$/) as RegExpMatchArray;
  return `${body}${body ? ' ' : ''}[${list}]${stop}`;
}
