type Advice = "fine" | "soften" | "sharpen" | "give-up";

const WINDOW_FRAMES = 90;
const WINDOW_MS = 2000;
const SMOOTH_MS = 18.5; // 60 frames a second, with a little slack
const SLOW_MS = 40; // 25 frames a second
const HOPELESS_MS = 150;
const LONG_GAP_MS = 250;
export const SOFTEST = 0.7;

/**
 * Watches the time between frames and says what to do about it. Drawing fewer pixels comes first; if that didn't help,
 * the limit is elsewhere, so the pixels come back. Slow for two windows with nothing left to try means give up.
 */
export function frameWatch(): (ms: number, sharpness: number) => Advice {
  let frames = 0, total = 0, before = 0, slowWindows = 0;
  let tuned = false, afterGap = false;

  return (ms, sharpness) => {
    // One long gap is a hiccup or a hidden tab. Two in a row are slow frames.
    const gap = ms > LONG_GAP_MS;
    const hiccup = gap && !afterGap;
    afterGap = gap;
    if (hiccup) return "fine";

    total += ms;
    if (++frames < WINDOW_FRAMES && total < WINDOW_MS) return "fine";
    const average = total / frames;
    frames = total = 0;

    const nothingLeft = tuned || sharpness <= SOFTEST || average > HOPELESS_MS;
    slowWindows = average > SLOW_MS && nothingLeft ? slowWindows + 1 : 0;
    if (slowWindows === 2) return "give-up";
    if (tuned) return "fine";

    if (before && average > before * 0.9) {
      tuned = true;
      return "sharpen";
    }
    if (average < SMOOTH_MS || sharpness <= SOFTEST) {
      before = 0;
      return "fine";
    }
    before = average;
    return "soften";
  };
}
