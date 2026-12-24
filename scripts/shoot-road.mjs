/**
 * Photographs the 3D road for the simple version of the Today screen: the bare road, the road covered in paint,
 * and, in snow, the ploughed road. Run it after changing how the road looks:
 *   npm run build && npx wrangler dev --port 8797   (leave it running)
 *   node scripts/shoot-road.mjs            (or name scenes: node scripts/shoot-road.mjs sun night)
 * Browsers keep these files for a year, so give the folder a new name when they change.
 */
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const SITE = "http://localhost:8797";
const OUT = "public/road/still";
const only = process.argv.slice(2);
const DAYS = Array.from({ length: 8 }, (_, i) => `2026-12-${String(9 + i).padStart(2, "0")}`);
const HOURS = DAYS.flatMap((d) => Array.from({ length: 24 }, (_, h) => `${d}T${String(h).padStart(2, "0")}:00`));

const RAIN = { rain: 0.08, cloud: 95, code: 63 };
const SNOW = { temp: 27, snow: 0.4, cloud: 95, code: 73 };
/** lift brightens the paint, which turns muddy under heavy cloud. Names match stillOf() in src/lib/road/view.ts. */
const SCENES = {
  sun: { hour: 11 },
  low: { hour: 8 },
  cloud: { hour: 12, cloud: 95 },
  rain: { hour: 12, ...RAIN, lift: 1.3 },
  snow: { hour: 12, ...SNOW, lift: 1.45 },
  night: { hour: 21 },
  "rain-night": { hour: 21, ...RAIN },
  "snow-night": { hour: 21, ...SNOW },
};
const SIZES = { phone: { width: 430, height: 962, scale: 1.5 }, wide: { width: 1800, height: 1000, scale: 1 } };
/** What the whole road is painted with. The colours are the ones paint.js uses. */
const COATS = { ground: { color: null, quality: 0.5 }, paint: { color: "#f4f2ea", quality: 0.4 }, tar: { color: "#33353c", quality: 0.5, snowOnly: true } };

function forecast({ temp = 62, rain = 0, snow = 0, cloud = 5, code = 0 }) {
  const all = (x) => HOURS.map(() => x), each = (x) => DAYS.map(() => x);
  return {
    utc_offset_seconds: -18000,
    current: { temperature_2m: temp, relative_humidity_2m: 60, wind_speed_10m: 5, precipitation: rain, cloud_cover: cloud },
    hourly: { time: HOURS, temperature_2m: all(temp), relative_humidity_2m: all(60), dew_point_2m: all(temp - 12), apparent_temperature: all(temp), precipitation_probability: all(0), precipitation: all(rain || snow / 7), rain: all(rain), snowfall: all(snow), cloud_cover: all(cloud), wind_speed_10m: all(5), wind_gusts_10m: all(9), wind_direction_10m: all(200), uv_index: all(0), visibility: all(50000), weather_code: all(code) },
    daily: { time: DAYS, sunrise: DAYS.map((d) => `${d}T07:16`), sunset: DAYS.map((d) => `${d}T16:32`), temperature_2m_max: each(temp), temperature_2m_min: each(temp), precipitation_sum: each(0), wind_speed_10m_max: each(8) },
  };
}

const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });

async function shoot(name, size) {
  const { width, height, scale } = SIZES[size], scene = SCENES[name];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, timezoneId: "America/New_York", serviceWorkers: "block" });
  await context.route((url) => url.origin !== SITE, (route) => route.abort());
  await context.route("**/api/where", (route) => route.fulfill({ json: { latitude: 40.69, longitude: -73.99, name: "Brooklyn, NY" } }));
  await context.route("https://api.open-meteo.com/**", (route) => route.fulfill({ json: forecast(scene) }));
  // No runners: their clothes follow the hour, and a photograph can't.
  await context.route("**/_astro/engine.*.js", async (route) => {
    const response = await route.fetch(), code = await response.text(), empty = code.replace("[10,7,4,2,0]", "[0,0,0,0,0]");
    // Nor the dark patches behind small lettering: paint.js adds those where the lettering really is.
    const bare = empty.replace(/(quiet\.value\[\w+\]\.set\()/, "$1-9e6,-9e6,-9e6,-9e6,");
    if (empty === code || bare === empty) throw new Error("The built engine has changed: update the two replacements here.");
    await route.fulfill({ response, body: bare });
  });
  const page = await context.newPage();
  await page.clock.setFixedTime("2026-12-10T06:00:00-05:00");
  // The road's paint is drawn on canvases that never join the page: give those one coat instead of the lettering.
  await page.addInitScript(() => {
    const P = CanvasRenderingContext2D.prototype, { clearRect, fillRect, fill, fillText } = P;
    const road = (c) => !c.canvas.isConnected && c.canvas.height > 700;
    P.clearRect = function (...a) {
      clearRect.apply(this, a);
      if (road(this) && window.coat) { this.save(); this.fillStyle = window.coat; fillRect.call(this, 0, 0, 9999, 9999); this.restore(); }
    };
    P.fillRect = function (...a) { if (!road(this)) fillRect.apply(this, a); };
    P.fill = function (...a) { if (!road(this)) fill.apply(this, a); };
    P.fillText = function (...a) { if (!road(this)) fillText.apply(this, a); };
  });
  await page.goto(`${SITE}/?hour=${scene.hour}`);
  await page.waitForSelector(".road-ground[data-live]", { timeout: 30000 });
  await page.addStyleTag({ content: ".road-stage > :not(.road-ground) { visibility: hidden !important }" });
  for (const [coat, { color, quality, snowOnly }] of Object.entries(COATS)) {
    if (snowOnly && !name.startsWith("snow")) continue;
    // A new size repaints the road.
    await page.evaluate((c) => { window.coat = c; }, color);
    await page.setViewportSize({ width: width + 2, height });
    await page.waitForTimeout(250);
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(700);
    await save(page, `${OUT}/${name}-${size}-${coat}.webp`, quality, coat === "paint" ? scene.lift : 1);
  }
  await context.close();
}

async function save(page, file, quality, lift = 1) {
  const png = await page.locator(".road-stage").screenshot();
  const webp = await page.evaluate(async ([png, quality, lift]) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const c = canvas.getContext("2d");
    c.filter = `brightness(${lift})`;
    c.drawImage(image, 0, 0);
    return canvas.toDataURL("image/webp", quality).split(",")[1];
  }, [png.toString("base64"), quality, lift]);
  const bytes = Buffer.from(webp, "base64");
  writeFileSync(file, bytes);
  console.log(file.padEnd(52), `${Math.round(bytes.length / 1024)} KB`);
}

mkdirSync(OUT, { recursive: true });
const jobs = Object.keys(SCENES).filter((name) => !only.length || only.includes(name)).flatMap((name) => Object.keys(SIZES).map((size) => [name, size]));
const worker = async () => {
  for (let job; (job = jobs.shift()); ) await shoot(...job);
};
try {
  await Promise.all([worker(), worker()]);
} finally {
  await browser.close();
}
