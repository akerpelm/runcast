import { describe, expect, it } from "vitest";
import worker from "./index";

const visit = { kind: "view", path: "/blog/", source: "direct", device: "phone", visitor: "new" };

async function post(path: string, body: unknown, origin = "https://shouldirun.today") {
  const bound: unknown[][] = [];
  const statement = { bind: (...values: unknown[]) => (bound.push(values), statement), run: async () => ({}) };
  const env = { DB: { prepare: () => statement, batch: async () => [] } };
  const request = new Request(`https://sync.test${path}`, {
    method: "POST",
    headers: { Origin: origin, "CF-IPCountry": "US", "CF-Connecting-IP": crypto.randomUUID() },
    body: JSON.stringify(body),
  });
  const { status } = await (worker as unknown as { fetch: (r: Request, e: unknown) => Promise<Response> }).fetch(request, env);
  return { status, bound };
}

describe("feedback worker", () => {
  it("counts a visit without anything that identifies the visitor", async () => {
    expect(await post("/visit", visit)).toEqual({ status: 200, bound: [["view", "/blog/", "direct", "phone", "US", "new"]] });
  });

  it("refuses made-up visits", async () => {
    expect((await post("/visit", { ...visit, kind: "other" })).status).toBe(400);
    expect((await post("/visit", { ...visit, path: "/?q=secret" })).status).toBe(400);
    expect((await post("/visit", visit, "https://elsewhere.test")).status).toBe(400);
  });

  it("saves what was worn", async () => {
    const entry = { id: crypto.randomUUID(), anonId: "a", timestamp: "t", date: "2026-12-23", wornTop: "T-shirt", wornBottom: "Shorts" };
    const { status, bound } = await post("/feedback", [entry]);
    expect(status).toBe(200);
    expect(bound[0].slice(-2)).toEqual(["T-shirt", "Shorts"]);
  });
});
