import { describe, expect, it } from "vitest";
import { hasStateCode, isNearby, placeFromCloudflare, placeName, withoutRegionNumber } from "./geo";

describe("placeName", () => {
  it("uses the state code where people do", () => {
    expect(placeName("New York City", "US", "US-NY")).toBe("New York City, NY");
    expect(placeName("Toronto", "CA", "CA-ON")).toBe("Toronto, ON");
    expect(placeName("Sydney", "AU", "AU-NSW")).toBe("Sydney, NSW");
  });
  it("names the country everywhere else", () => {
    expect(placeName("Rome", "IT", "IT-62")).toBe("Rome, Italy");
    expect(placeName("Tokyo", "JP", "JP-13")).toBe("Tokyo, Japan");
    expect(placeName("London", "GB", "GB-ENG")).toBe("London, United Kingdom");
  });
  it("copes with missing parts and city states", () => {
    expect(placeName("Singapore", "SG", "")).toBe("Singapore");
    expect(placeName("Rome", "", "")).toBe("Rome");
    expect(placeName("", "IT", "IT-62")).toBe("Your Location");
  });
});

describe("hasStateCode", () => {
  it("tells old device places from searched cities", () => {
    expect(["Portland, ME", "Sydney, NSW"].every(hasStateCode)).toBe(true);
    expect(["Portland, Maine", "Rome, Italy", "Rome"].some(hasStateCode)).toBe(false);
  });
});

describe("isNearby", () => {
  const portland = { latitude: 43.66, longitude: -70.26 };
  it("accepts a network guess a city away, not one across the sea", () => {
    expect(isNearby(portland, { latitude: 42.36, longitude: -71.06 })).toBe(true);
    expect(isNearby(portland, { latitude: 41.9, longitude: 12.5 })).toBe(false);
  });
});

describe("withoutRegionNumber", () => {
  it("cleans up names saved with a region number", () => {
    expect(withoutRegionNumber("Rome, 62")).toBe("Rome");
    expect(withoutRegionNumber("Paris, 75C")).toBe("Paris");
  });
  it("leaves good names alone", () => {
    for (const name of ["Brooklyn, NY", "Rome, Italy", "Rome", "Paris, Île-de-France"]) expect(withoutRegionNumber(name)).toBe(name);
  });
});

describe("placeFromCloudflare", () => {
  it("turns Cloudflare's text coordinates into a named place", () => {
    expect(placeFromCloudflare({ latitude: "43.15660", longitude: "-77.60880", city: "Rochester", country: "US", regionCode: "NY" }))
      .toEqual({ latitude: 43.1566, longitude: -77.6088, name: "Rochester, NY" });
    expect(placeFromCloudflare({ latitude: "41.9", longitude: "12.5", city: "Rome", country: "IT", regionCode: "62" })?.name).toBe("Rome, Italy");
  });
  it("still gives the weather a place when the city is unknown", () => {
    expect(placeFromCloudflare({ latitude: "43.2", longitude: "-77.6", country: "US" })).toEqual({ latitude: 43.2, longitude: -77.6, name: "Your Location" });
  });
  it("is null without coordinates, so the page falls back to Brooklyn", () => {
    expect(placeFromCloudflare(undefined)).toBeNull();
    expect(placeFromCloudflare({ country: "US" })).toBeNull();
  });
});
