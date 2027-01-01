type LogoVariant = 'icon' | 'wordmark' | 'full';

/* The two wide logos are saved in three widths (scripts/prepare-brand-assets.cjs). sizes is the
   widest each is ever shown, so a screen downloads the smallest file that is still sharp on it. */
const widths = (name: string) => `/brand/s3olabs-${name}-480.webp 480w, /brand/s3olabs-${name}-720.webp 720w, /brand/s3olabs-${name}.webp 1200w`;

const logos = {
  icon: { src: '/brand/s3olabs-icon.webp', width: 220, height: 256 },
  wordmark: { src: '/brand/s3olabs-wordmark.webp', width: 1200, height: 267, srcSet: widths('wordmark'), sizes: '160px' },
  full: { src: '/brand/s3olabs-full.webp', width: 1200, height: 282, srcSet: widths('full'), sizes: '320px' },
};

export function BrandLogo({
  variant = 'wordmark',
  className = '',
  decorative = false,
  priority = false,
}: {
  variant?: LogoVariant;
  className?: string;
  decorative?: boolean;
  priority?: boolean;
}) {
  const logo = logos[variant];
  return (
    <span className={`brand-logo brand-logo--${variant} ${className}`}>
      <img
        {...logo}
        alt={decorative ? '' : 'S3O Labs'}
        className="brand-logo-image"
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
      />
    </span>
  );
}
