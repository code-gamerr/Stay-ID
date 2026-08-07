type BrandLogoProps = {
  className?: string;
  alt?: string;
};

export function BrandLogo({ className = 'h-9 w-9 object-contain', alt = 'nexStayIn' }: BrandLogoProps) {
  return <img src="/logo.png" alt={alt} className={className} draggable={false} />;
}

type BrandWordmarkProps = {
  className?: string;
  alt?: string;
};

export function BrandWordmark({
  className = 'h-7 w-auto object-contain',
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

export function BrandLockup({
  className = 'flex min-w-0 items-center gap-2',
  logoClassName = 'h-9 w-9 shrink-0 object-contain',
  wordmarkClassName = 'h-6 w-auto max-w-[9.5rem] object-contain object-left',
  showWordmark = true,
}: BrandLockupProps) {
  return (
    <span className={className}>
      <BrandLogo className={logoClassName} />
      {showWordmark ? <BrandWordmark className={wordmarkClassName} /> : null}
    </span>
  );
}
