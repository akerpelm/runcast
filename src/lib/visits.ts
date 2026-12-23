/**
 * Anonymous visit counts. The server adds one to a daily total; no ID, cookie or IP is stored.
 * The day of the last visit stays on the device, so one person isn't counted twice in a day.
 */
const ENDPOINT = "https://runcast-feedback-sync.akerpelm.workers.dev/visit";
const LS_LAST_VISIT = "runcast-last-visit";

export type VisitKind = "view" | "log_open" | "log_done";
export type Visitor = "new" | "back" | "again";

/** "new" has never been here, "back" is a first visit today, "again" is already counted today. */
export function visitorType(lastVisit: string | null, today: string): Visitor {
  if (!lastVisit) return "new";
  return lastVisit === today ? "again" : "back";
}

/** The site a visitor came from, never the full address. */
export function visitSource(referrer: string, ownHost: string): string {
  if (!URL.canParse(referrer)) return "direct";
  const host = new URL(referrer).hostname.replace(/^www\./, "");
  if (!host) return "direct";
  return host === ownHost ? "internal" : host;
}

export function countVisit(kind: VisitKind): void {
  // Local servers and automated browsers aren't visitors.
  if (location.hostname !== "shouldirun.today" || navigator.webdriver) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    const visitor = visitorType(localStorage.getItem(LS_LAST_VISIT), today);
    localStorage.setItem(LS_LAST_VISIT, today);
    fetch(ENDPOINT, {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      body: JSON.stringify({
        kind,
        path: location.pathname,
        source: visitSource(document.referrer, location.hostname),
        device: innerWidth < 768 ? "phone" : "larger",
        visitor,
      }),
    }).catch(() => {});
  } catch {
    // Counting must never break the page.
  }
}
