'use client';
import { useState } from 'react';

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);
  return (
    <div className="border-b border-line">
      {items.map(item => {
        const open = openId === item.id;
        return (
          <div key={item.id} className="border-t border-line" data-open={open}>
            <h3>
              <button
                type="button"
                id={'faq-q-' + item.id}
                className="faq__q"
                aria-expanded={open}
                aria-controls={'faq-a-' + item.id}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                <span>{item.question}</span>
                <span className="sign" aria-hidden="true" />
              </button>
            </h3>
            <div id={'faq-a-' + item.id} role="region" aria-labelledby={'faq-q-' + item.id} className="fold" inert={!open}>
              <div className="fold__inner">
                <p className="t-body max-w-[46rem] whitespace-pre-line pb-7 pr-10">{item.answer}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
