/** The React twin of brand/Logo.astro. */
export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="0 0 32 32" className="h-7 w-7 shrink-0" aria-hidden="true">
        <path d="M3 16h7v13H3zM22 11h7v18h-7z" fill="currentColor" />
        <path d="M12.500 3h7v26h-7z" fill="var(--yellow)" />
      </svg>
      <span className="whitespace-nowrap font-(family-name:--face-display) pt-0.5 text-lg leading-none font-black tracking-[-0.01em] sm:text-xl">Should I Run</span>
    </span>
  );
}
