/**
 * Fetch that gives up on a server that never answers, then tries again with the next limit.
 * Without this, one silent request leaves the page loading forever.
 */
export async function fetchInTime(url: string, limitsMs: [number, ...number[]]): Promise<Response> {
  const [limit, ...later] = limitsMs;
  try {
    return await fetch(url, { signal: AbortSignal.timeout(limit) });
  } catch (error) {
    const [next, ...rest] = later;
    if (next === undefined) throw error;
    return fetchInTime(url, [next, ...rest]);
  }
}
