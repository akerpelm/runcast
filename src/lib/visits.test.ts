import { describe, expect, it } from "vitest";
import { visitorType, visitSource } from "./visits";

describe("visitorType", () => {
  it("counts a device once a day", () => {
    expect(visitorType(null, "2026-12-23")).toBe("new");
    expect(visitorType("2026-12-20", "2026-12-23")).toBe("back");
    expect(visitorType("2026-12-23", "2026-12-23")).toBe("again");
  });
});

describe("visitSource", () => {
  it("keeps only the site name", () => {
    expect(visitSource("https://www.google.com/search?q=private", "shouldirun.today")).toBe("google.com");
    expect(visitSource("https://shouldirun.today/blog/", "shouldirun.today")).toBe("internal");
    expect(visitSource("", "shouldirun.today")).toBe("direct");
  });
});
