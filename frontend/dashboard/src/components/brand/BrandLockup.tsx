type BrandLogoProps = {
  className?: string;
  alt?: string;
};

/** Official nexStayIn mark — use exact `public/logo.png` asset (transparent). */
export function BrandLogo({ className = 'h-12 w-12 object-contain', alt = 'nexStayIn' }: BrandLogoProps) {
  return <img src="/logo.png?v=2" alt={alt} className={className} draggable={false} />;
}

type BrandWordmarkProps = {
  className?: string;
  alt?: string;
};

/** Official nexStayIn wordmark — use exact `public/comp_name.png` asset. */
export function BrandWordmark({
  className = 'h-9 w-auto object-contain',
  alt = 'nexStayIn',
}: BrandWordmarkProps) {
  return <img src="/comp_name.png" alt={alt} className={className} draggable={false} />;
}

type BrandLockupProps = {
  className?: string;
  logoClassName?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
};

/** Logo + wordmark lockup mirroring previous logo+text layouts. */
export function BrandLockup({
  className = 'flex min-w-0 items-center gap-3',
  logoClassName = 'h-14 w-14 shrink-0 object-contain',
  wordmarkClassName = 'h-10 w-auto max-w-[15rem] object-contain object-left sm:h-11 sm:max-w-[17rem]',
  showWordmark = true,
}: BrandLockupProps) {
  return (
    <span className={className}>
      <BrandLogo className={logoClassName} />
      {showWordmark ? <BrandWordmark className={wordmarkClassName} /> : null}
    </span>
  );
}
