/** Sun position and sky colour for an hour, from the forecast's own sunrise, sunset and cloud. */
export type Rgb = [number, number, number];
export type Light = {
  isDay: boolean;
  skyTop: Rgb;
  skyHorizon: Rgb;
  /** Unit vector toward the sun or moon: x runs along the hours, y is up, z is away from the viewer. */
  direction: Rgb;
  direct: Rgb;
  ambient: Rgb;
};

export const SKY_INK_DAY: Rgb = [22, 35, 63];
export const SKY_INK_NIGHT: Rgb = [255, 255, 255];

const NOON = { top: [126, 180, 208], horizon: [226, 236, 232] } as const;
const LOW_SUN = { top: [142, 178, 202], horizon: [250, 208, 172] } as const;
const OVERCAST = { top: [164, 180, 194], horizon: [216, 222, 226] } as const;
const NIGHT = { top: [16, 26, 58], horizon: [52, 66, 112] } as const;

const mix = (a: readonly number[], b: readonly number[], t: number): Rgb =>
  [0, 1, 2].map((i) => (a[i] ?? 0) + ((b[i] ?? 0) - (a[i] ?? 0)) * t) as Rgb;

const unit = (v: Rgb): Rgb => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};

export function lightFor({ time, sunrise, sunset, cloudCover }: { time: string; sunrise: string; sunset: string; cloudCover: number }): Light {
  const at = new Date(time).getTime() + 30 * 60_000; // the middle of the hour
  const rise = new Date(sunrise).getTime();
  const set = new Date(sunset).getTime();
  const cloud = Math.min(1, Math.max(0, cloudCover / 100));

  if (at < rise || at > set) {
    return {
      isDay: false,
      skyTop: [...NIGHT.top],
      skyHorizon: [...NIGHT.horizon],
      direction: unit([0.45, 0.62, -0.6]),
      direct: mix([0.42, 0.52, 0.86], [0.2, 0.25, 0.42], cloud),
      ambient: [0.2, 0.24, 0.42],
    };
  }

  const angle = Math.PI * ((at - rise) / (set - rise));
  const height = Math.sin(angle);
  const low = 1 - Math.min(1, height / 0.75);
  return {
    isDay: true,
    skyTop: mix(mix(NOON.top, LOW_SUN.top, low), OVERCAST.top, cloud * 0.8),
    skyHorizon: mix(mix(NOON.horizon, LOW_SUN.horizon, low), OVERCAST.horizon, cloud * 0.7),
    direction: unit([-Math.cos(angle), Math.max(0.24, height * 0.6), -0.5]),
    direct: mix(mix([1.02, 0.99, 0.92], [1.12, 0.86, 0.6], low), [0.52, 0.54, 0.56], cloud * 0.85),
    ambient: mix([0.34, 0.41, 0.66], [0.55, 0.58, 0.65], cloud),
  };
}

export const cssRgb = (c: Rgb): string => `rgb(${c.map(Math.round).join(" ")})`;
