type Limits = {
  /** Send a second request if the first hasn't answered by now. The first may still win. */
  againMs?: number;
  /** Give up on each request after this long. */
  limitMs: number;
};

/**
 * Fetch for servers that sometimes never answer. Without a limit, one silent request leaves the page loading forever.
 */
export async function fetchInTime(url: string, { againMs, limitMs }: Limits): Promise<Response> {
  const first = fetch(url, { signal: AbortSignal.timeout(limitMs) });
  if (againMs === undefined) return first;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const second = new Promise<Response>((resolve, reject) => {
    timer = setTimeout(() => {
      // "no-store", or the browser holds this one back to share the first one's answer.
      fetch(url, { signal: AbortSignal.timeout(limitMs), cache: "no-store" }).then(resolve, reject);
    }, againMs);
  });
  try {
    return await Promise.any([first, second]);
  } finally {
    clearTimeout(timer);
  }
}
