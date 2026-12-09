/** An open orbit that reads as a C, with a planet closing the gap. */
export function Logo({ size = 38, text = true }: { size?: number; text?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="4.5 4.5 24 23" aria-hidden="true">
        <path d="M21.6 10.2a8.2 8.2 0 1 0 0 11.6" fill="none" stroke="var(--color-ink)" strokeWidth="4.8" />
        <circle cx="24.6" cy="16" r="3.4" fill="var(--color-signal)" />
      </svg>
      {text ? <span className="text-left font-display font-extrabold leading-[1.02] tracking-[-0.02em]" style={{ fontSize: size * 0.43 }}>Cosmos<br />Connect</span> : <span className="sr-only">Cosmos Connect</span>}
    </span>
  );
}
