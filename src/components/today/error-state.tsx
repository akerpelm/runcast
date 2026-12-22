import { Wordmark } from "./wordmark";

/** Names the problem and the recovery, under the same sky as the forecast. */
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <section role="alert" className="hero still-sky min-h-dvh">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <a href="/" className="inline-flex min-h-16 items-center"><Wordmark /></a>
        <h2 className="verdict mt-2" data-long>No forecast yet</h2>
        <p className="mt-3 max-w-[32ch] text-lg leading-snug font-semibold">We couldn't load the weather. Check your connection and try again.</p>
        <button type="button" onClick={retry} className="press mt-6 inline-flex min-h-12 items-center rounded-full bg-foreground px-6 font-semibold text-background">
          Try again
        </button>
      </div>
    </section>
  );
}
