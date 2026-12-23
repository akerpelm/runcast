import { fetchInTime } from "./fetch-in-time";

/** "saved" is a city the runner searched for, "browser" is where the device was. */
export type GeoSource = "saved" | "browser" | "ip" | "default";

export interface GeoLocation {
  latitude: number;
  longitude: number;
  name: string; // city/neighborhood name for display
  source: GeoSource;
}

export interface SearchResult {
  name: string;
  country: string;
  admin1: string;
  latitude: number;
  longitude: number;
}

const BROOKLYN_DEFAULT: GeoLocation = {
  latitude: 40.69,
  longitude: -73.99,
  name: "Brooklyn, NY",
  source: "default",
};

const LS_LOCATION = "runcast-location";
const LS_ASKED = "runcast-location-asked";

export function saveLocation(location: GeoLocation): void {
  localStorage.setItem(LS_LOCATION, JSON.stringify(location));
}

export function loadSavedLocation(): GeoLocation | null {
  try {
    const s = localStorage.getItem(LS_LOCATION);
    if (s) {
      const loc = JSON.parse(s) as GeoLocation;
      loc.source = loc.source === "browser" || hasStateCode(loc.name) ? "browser" : "saved";
      loc.name = withoutRegionNumber(loc.name);
      return loc;
    }
  } catch { /* ignore */ }
  return null;
}

/** Device places used to be stored as "saved". Only they end in a state code, "Portland, ME": searches say "Portland, Maine". */
export function hasStateCode(name: string): boolean {
  return /, [A-Z]{2,3}$/.test(name);
}

export function clearSavedLocation(): void {
  localStorage.removeItem(LS_LOCATION);
}

export async function searchLocations(query: string): Promise<SearchResult[]> {
  if (query.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) return [];
  const data = await response.json();
  if (!data.results) return [];
  return data.results.map((r: Record<string, unknown>) => ({
    name: r.name as string,
    country: (r.country as string) ?? "",
    admin1: (r.admin1 as string) ?? "",
    latitude: r.latitude as number,
    longitude: r.longitude as number,
  }));
}

/** Countries whose people write a city with its state or province code. */
const STATE_CODE_COUNTRIES = ["US", "CA", "AU"];

/** "Brooklyn, NY" where state codes are in everyday use, "Rome, Italy" elsewhere: Lazio's code is "IT-62". */
export function placeName(city: string, countryCode: string, subdivisionCode: string): string {
  if (!city) return "Your Location";
  const state = subdivisionCode.split("-")[1];
  if (state && STATE_CODE_COUNTRIES.includes(countryCode)) return `${city}, ${state}`;
  const country = countryCode && new Intl.DisplayNames(["en"], { type: "region" }).of(countryCode);
  return country && country !== city ? `${city}, ${country}` : city;
}

/** Names saved before placeName existed could end in a region number, such as "Rome, 62". */
export function withoutRegionNumber(name: string): string {
  return name.replace(/, \w*\d\w*$/, "");
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
    const response = await fetchInTime(url, { limitMs: 4000 });
    if (!response.ok) {
      return "Your Location";
    }
    const data = await response.json();
    return placeName(data.city ?? "", data.countryCode ?? "", data.principalSubdivisionCode ?? "");
  } catch {
    return "Your Location";
  }
}

function getBrowserLocation(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    // The browser's own limit doesn't count the time someone takes to answer its question.
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10_000 });
  });
}

/** The parts of Cloudflare's `request.cf` that say where a visitor is. Coordinates arrive as text. */
export type CloudflarePlace = {
  latitude?: string;
  longitude?: string;
  city?: string;
  country?: string;
  regionCode?: string;
};

/** Null when Cloudflare has no coordinates for the visitor, which happens on some networks. */
export function placeFromCloudflare(cf: CloudflarePlace | undefined): Pick<GeoLocation, "latitude" | "longitude" | "name"> | null {
  if (!cf?.latitude || !cf.longitude) return null;
  const country = cf.country ?? "";
  return {
    latitude: Number(cf.latitude),
    longitude: Number(cf.longitude),
    name: placeName(cf.city ?? "", country, `${country}-${cf.regionCode ?? ""}`),
  };
}

async function getLocationFromIP(): Promise<GeoLocation> {
  const response = await fetchInTime("/api/where", { limitMs: 4000 });
  if (!response.ok) {
    throw new Error("IP geolocation request failed");
  }
  return { ...await response.json(), source: "ip" };
}

/** Null when the browser can't say. */
async function geolocationPermission(): Promise<PermissionState | null> {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" });
    return status?.state ?? null;
  } catch {
    return null;
  }
}

const NEARBY_KM = 200; // network estimates can be a city or two off

export function isNearby(a: Pick<GeoLocation, "latitude" | "longitude">, b: Pick<GeoLocation, "latitude" | "longitude">): boolean {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.latitude - a.latitude) * rad) / 2) ** 2
    + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(((b.longitude - a.longitude) * rad) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h)) < NEARBY_KM;
}

async function browserLocation(): Promise<GeoLocation> {
  const position = await getBrowserLocation();
  const { latitude, longitude } = position.coords;
  const name = await reverseGeocode(latitude, longitude);
  return { latitude, longitude, name, source: "browser" };
}

/**
 * Resolve a location without prompting: a searched city, then where the device is if that's allowed,
 * then where the device last was if the network agrees, then the network's guess, then Brooklyn.
 */
export async function getUserLocation(): Promise<GeoLocation> {
  const saved = loadSavedLocation();
  if (saved?.source === "saved") return saved;

  if (await geolocationPermission() === "granted") {
    try {
      const here = await browserLocation();
      saveLocation(here);
      return here;
    } catch {
      // Fall through to the network's guess
    }
  }

  const guess = await getLocationFromIP().catch(() => null);
  if (saved && (!guess || isNearby(saved, guess))) return saved;
  return guess ?? BROOKLYN_DEFAULT;
}

/** Shows the browser's location question, unless it was answered before or the runner searched for a city. */
export async function askForLocationOnce(): Promise<GeoLocation | null> {
  const searched = () => loadSavedLocation()?.source === "saved";
  if (searched() || localStorage.getItem(LS_ASKED) || await geolocationPermission() !== "prompt") return null;
  try {
    const here = await browserLocation();
    if (searched()) return null; // they picked a city while the question was open
    saveLocation(here);
    return here;
  } catch {
    return null;
  } finally {
    localStorage.setItem(LS_ASKED, "yes");
  }
}

/** Ask the browser for a precise fix. May prompt; rejects on denial. */
export async function requestPreciseLocation(): Promise<GeoLocation> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error("Location isn't available in this browser.");
  }
  return browserLocation();
}

export const DEFAULT_LOCATION: GeoLocation = BROOKLYN_DEFAULT;
