/** The React twin of brand/Logo.astro. */
export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <path d="M2 28 9.5 18l4 4L19 13l11 15Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        <path d="M19 14V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 2.5 29 6l-9 3.5Z" fill="var(--flag)" />
      </svg>
      <span className="whitespace-nowrap font-(family-name:--face-display) text-lg leading-none font-semibold tracking-[-0.02em] max-[399px]:sr-only sm:text-xl">
        Should I Run
      </span>
    </span>
  );
}
