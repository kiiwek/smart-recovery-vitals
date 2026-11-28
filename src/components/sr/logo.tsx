export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M16 25c-5-2-7.5-6-7-11 4 0 7 2 7 6 0-5 3-8 8-9 0 6-3 11-8 14z" className="fill-sage" opacity="0.9" />
      <path d="M4 17h5l2-4 3 8 2.5-6 1.5 2H28" fill="none" className="stroke-primary-foreground" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="font-display text-lg font-bold tracking-tight text-foreground">smart<span className="text-coral">.</span>recovery</span>
    </span>
  );
}
