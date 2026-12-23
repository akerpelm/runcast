import { Wordmark } from "./wordmark";

/** Names the problem and the recovery, on the same road as the forecast. */
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="road-stage dark min-h-dvh text-foreground">
      <div className="road-ground" data-sky="cloud" aria-hidden="true" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-10">
        <a href="/" className="inline-flex min-h-16 items-center"><Wordmark /></a>
        <h2 className="page-title mt-8">No forecast yet</h2>
        <p className="mt-4 max-w-[32ch] text-lg leading-snug font-bold">We couldn't load the weather. Check your connection and try again.</p>
        <button type="button" onClick={retry} className="mt-6 inline-flex min-h-12 items-center bg-foreground px-6 font-extrabold text-background">Try again</button>
      </div>
    </section>
  );
}
