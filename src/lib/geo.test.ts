import { describe, expect, it } from "vitest";
import { placeName, withoutRegionNumber } from "./geo";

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

describe("withoutRegionNumber", () => {
  it("cleans up names saved with a region number", () => {
    expect(withoutRegionNumber("Rome, 62")).toBe("Rome");
    expect(withoutRegionNumber("Paris, 75C")).toBe("Paris");
  });
  it("leaves good names alone", () => {
    for (const name of ["Brooklyn, NY", "Rome, Italy", "Rome", "Paris, Île-de-France"]) expect(withoutRegionNumber(name)).toBe(name);
  });
});
