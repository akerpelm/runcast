/** Loading layout for the Today screen; also server-rendered as the island's fallback. */
export function Skeleton() {
  return (
    <div className="dark bg-background text-foreground" aria-busy="true" aria-label="Loading today's briefing">
      <div className="road-stage">
        <div className="road-ground" data-sky="cloud" />
        <p className="absolute top-1/2 left-4 z-10 -translate-y-1/2 text-3xl font-black sm:left-10 sm:text-5xl">Checking the road…</p>
      </div>
      <div className="road-now min-h-24" />
    </div>
  );
}
