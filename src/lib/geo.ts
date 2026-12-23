import { fetchInTime } from "./fetch-in-time";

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

export function saveLocation(location: GeoLocation): void {
  localStorage.setItem(LS_LOCATION, JSON.stringify(location));
}

export function loadSavedLocation(): GeoLocation | null {
  try {
    const s = localStorage.getItem(LS_LOCATION);
    if (s) {
      const loc = JSON.parse(s) as GeoLocation;
      loc.source = "saved";
      loc.name = withoutRegionNumber(loc.name);
      return loc;
    }
  } catch { /* ignore */ }
  return null;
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
    const timeoutId = setTimeout(() => {
      reject(new Error("Geolocation timed out"));
    }, 10_000);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timeoutId);
        resolve(position);
      },
      (error) => {
        clearTimeout(timeoutId);
        reject(error);
      }
    );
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

/** True only when the user already granted geolocation, so reading it shows no prompt. */
async function geolocationAlreadyGranted(): Promise<boolean> {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" });
    return status?.state === "granted";
  } catch {
    return false;
  }
}

async function browserLocation(): Promise<GeoLocation> {
  const position = await getBrowserLocation();
  const { latitude, longitude } = position.coords;
  const name = await reverseGeocode(latitude, longitude);
  return { latitude, longitude, name, source: "browser" };
}

/**
 * Resolve a location without ever prompting: saved, then an already-granted
 * browser fix, then IP, then the Brooklyn default.
 */
export async function getUserLocation(): Promise<GeoLocation> {
  const saved = loadSavedLocation();
  if (saved) return saved;

  if (typeof navigator !== "undefined" && navigator.geolocation && await geolocationAlreadyGranted()) {
    try {
      return await browserLocation();
    } catch {
      // Fall through to IP-based geolocation
    }
  }

  try {
    return await getLocationFromIP();
  } catch {
    // Fall through to hardcoded default
  }

  return BROOKLYN_DEFAULT;
}

/** Ask the browser for a precise fix. This is the only path that may prompt; it rejects on denial. */
export async function requestPreciseLocation(): Promise<GeoLocation> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    throw new Error("Location isn't available in this browser.");
  }
  return browserLocation();
}

export const DEFAULT_LOCATION: GeoLocation = BROOKLYN_DEFAULT;
