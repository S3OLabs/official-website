import type { ReactNode } from 'react';
import { SmartLink } from './links';

/* Long text from the editor is plain text with a few marks: "## " and "### " start a heading,
   "- " a bullet and "1. " a numbered step; inside a line, **bold** and [text](link) are understood.
   Nothing is ever treated as HTML, so content cannot inject markup into a page. */

export type ProseBlock =
  | { type: 'h2' | 'h3'; text: string; id: string }
  | { type: 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] };

const anchor = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'section';

export function parseProse(source: string | null | undefined): ProseBlock[] {
  const blocks: ProseBlock[] = [];
  const ids = new Set<string>();
  let paragraph: string[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;
  const closeParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'p', text: paragraph.join('\n') });
    paragraph = [];
  };
  const closeList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of (source || '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      closeParagraph();
      closeList();
      continue;
    }
    const heading = /^(#{2,3})\s+(.+)$/.exec(line);
    if (heading) {
      closeParagraph();
      closeList();
      const text = heading[2].replace(/\s+#+$/, '');
      let id = anchor(text);
      for (let copy = 2; ids.has(id); copy++) id = anchor(text) + '-' + copy;
      ids.add(id);
      blocks.push({ type: heading[1].length === 2 ? 'h2' : 'h3', text, id });
      continue;
    }
    const bullet = /^[-*•]\s+(.+)$/.exec(line);
    const step = bullet ? null : /^\d{1,2}[.)]\s+(.+)$/.exec(line);
    const item = bullet || step;
    if (item) {
      closeParagraph();
      const type = bullet ? 'ul' : 'ol';
      if (list && list.type !== type) closeList();
      list ??= { type, items: [] };
      list.items.push(item[1]);
      continue;
    }
    closeList();
    paragraph.push(line);
  }
  closeParagraph();
  closeList();
  return blocks;
}

const INLINE = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
const safeLink = (href: string) => /^(https:\/\/|\/(?!\/)|#|mailto:)/i.test(href);

function inline(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(INLINE)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    if (match[1]) parts.push(<strong key={index}>{match[1]}</strong>);
    else if (safeLink(match[3])) parts.push(<SmartLink key={index} href={match[3]}>{match[2]}</SmartLink>);
    else parts.push(match[2]);
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

const plain = (text: string) => text.replace(INLINE, (_match, bold, label) => bold || label);

/* lead: set the opening paragraph larger, as the short answer the rest of the text expands on. */
export function Prose({ blocks, lead = false, className = '' }: { blocks: ProseBlock[]; lead?: boolean; className?: string }) {
  return (
    <div className={'longform ' + className}>
      {blocks.map((block, index) => {
        if (block.type === 'h2') return <h2 key={index} id={block.id}>{block.text}</h2>;
        if (block.type === 'h3') return <h3 key={index} id={block.id}>{block.text}</h3>;
        if ('items' in block) {
          const List = block.type;
          return <List key={index}>{block.items.map((item, position) => <li key={position}>{inline(item)}</li>)}</List>;
        }
        return <p key={index} className={(lead && index === 0 ? 'longform__lead ' : '') + 'whitespace-pre-line'}>{inline(block.text)}</p>;
      })}
    </div>
  );
}

export function proseHeadings(blocks: ProseBlock[]) {
  return blocks.flatMap(block => (block.type === 'h2' ? [{ id: block.id, text: block.text }] : []));
}

const blockText = (block: ProseBlock) => ('items' in block ? block.items.map(plain).join('. ') : plain(block.text));

/* Headings written as questions, each with the text that answers it, for FAQ structured data. */
export function proseQuestions(blocks: ProseBlock[]) {
  const questions: { question: string; answer: string }[] = [];
  blocks.forEach((block, index) => {
    if ((block.type !== 'h2' && block.type !== 'h3') || !block.text.trim().endsWith('?')) return;
    const answer: string[] = [];
    for (const next of blocks.slice(index + 1)) {
      if (next.type === 'h2' || next.type === 'h3') break;
      answer.push(blockText(next));
    }
    if (answer.length) questions.push({ question: block.text, answer: answer.join(' ').replace(/\s+/g, ' ') });
  });
  return questions;
}

export function readingMinutes(blocks: ProseBlock[]) {
  const words = blocks.map(blockText).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}
