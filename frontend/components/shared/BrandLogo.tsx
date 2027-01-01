type LogoVariant = 'icon' | 'wordmark' | 'full';

const logos = {
  icon: { src: '/brand/s3olabs-icon.webp', width: 220, height: 256 },
  wordmark: { src: '/brand/s3olabs-wordmark.webp', width: 1200, height: 267 },
  full: { src: '/brand/s3olabs-full.webp', width: 1200, height: 282 },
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
