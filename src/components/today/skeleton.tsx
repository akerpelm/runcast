/** Loading layout for the Today screen; also server-rendered as the island's fallback. */
export function Skeleton() {
  return (
    <div aria-busy="true" aria-label="Loading today's briefing">
      <p className="sr-only">Loading today's briefing…</p>
      <div className="hero still-sky">
        <div className="mx-auto h-[32.75rem] max-w-6xl px-4 pt-22 sm:px-6 lg:h-[35.5rem]">
          <div className="h-12 w-64 rounded-xl bg-white/45 lg:h-20 lg:w-[28rem]" />
          <div className="mt-4 h-5 w-48 rounded-md bg-white/35" />
          <div className="mt-2 h-4 w-60 rounded-md bg-white/35" />
        </div>
      </div>
      <div className="mx-auto max-w-6xl space-y-3 px-4 pt-20 sm:px-6">
        {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-12 rounded-xl skeleton-pulse" />)}
      </div>
    </div>
  );
}
