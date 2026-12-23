/**
 * The time on a clock in the forecast's city, as a Date whose local parts (hours, date) are the city's.
 * Forecast hours come without a time zone and are read the same way, so the two compare correctly.
 */
export function cityNow(utcOffsetSeconds: number | undefined, now = new Date()): Date {
  if (utcOffsetSeconds === undefined) return now; // forecasts saved before the offset was kept
  const c = new Date(now.getTime() + utcOffsetSeconds * 1000);
  return new Date(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate(), c.getUTCHours(), c.getUTCMinutes(), c.getUTCSeconds());
}
