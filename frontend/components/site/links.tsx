import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight } from 'lucide-react';

type LinkProps = {
  href: string;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
  tabIndex?: number;
  'aria-label'?: string;
  'aria-current'?: 'page';
  onClick?: () => void;
  onMouseEnter?: () => void;
  onFocus?: () => void;
};

/* Site routes use the router; page anchors, mail and phone links stay plain; other sites open in a new tab. */
export function SmartLink({ href, children, ...rest }: LinkProps) {
  if (href.startsWith('/')) return <Link href={href} {...rest}>{children}</Link>;
  const external = /^https?:\/\//i.test(href);
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
      {children}
    </a>
  );
}

const ARROWS = { 'up-right': ArrowUpRight, right: ArrowRight, down: ArrowDown, up: ArrowUp } as const;
export type ArrowDirection = keyof typeof ARROWS;

/* Two stacked arrows: on hover or focus of the nearest .btn or .hoverable, one leaves as the other arrives. */
export function ArrowIcon({ dir = 'up-right', ring = false, size = 16 }: { dir?: ArrowDirection; ring?: boolean; size?: number }) {
  const Icon = ARROWS[dir];
  return (
    <span className={'btn__icon' + (ring ? ' btn__icon--ring' : '')} data-dir={dir} aria-hidden="true">
      <Icon size={size} strokeWidth={2} />
      <Icon size={size} strokeWidth={2} />
    </span>
  );
}

type ButtonVariant = 'primary' | 'ink' | 'outline' | 'light' | 'plain';

export function ButtonLink({
  href,
  children,
  variant = 'primary',
  size,
  dir,
  className = '',
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: 'sm';
  dir?: ArrowDirection;
  className?: string;
}) {
  const direction = dir || (href.startsWith('#') ? 'down' : variant === 'plain' ? 'right' : 'up-right');
  return (
    <SmartLink href={href} className={`btn btn--${variant}${size === 'sm' ? ' btn--sm' : ''} ${className}`.trim()}>
      <span>{children}</span>
      <ArrowIcon dir={direction} />
    </SmartLink>
  );
}
