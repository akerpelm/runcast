import { afterEach, expect, it, vi } from "vitest";
import { fetchInTime } from "./fetch-in-time";

const silent = (_url: string, init: RequestInit) =>
  new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(new Error("gave up"))));
const after = (ms: number, body: string) => () => new Promise<Response>((r) => setTimeout(() => r(new Response(body)), ms));
const stub = (...answers: ((url: string, init: RequestInit) => Promise<Response>)[]) => {
  const fetch = vi.fn();
  answers.forEach((a) => fetch.mockImplementationOnce(a));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
const text = async (limits: Parameters<typeof fetchInTime>[1]) => (await fetchInTime("/x", limits)).text();

afterEach(() => vi.unstubAllGlobals());

it("asks once when the answer comes in time", async () => {
  const fetch = stub(after(1, "first"));
  expect(await text({ againMs: 30, limitMs: 100 })).toBe("first");
  await new Promise((r) => setTimeout(r, 50));
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("sends a second request when the first is silent", async () => {
  stub(silent, after(1, "second"));
  expect(await text({ againMs: 10, limitMs: 500 })).toBe("second");
});
it("still takes the first answer if it is only slow", async () => {
  stub(after(40, "first"), silent);
  expect(await text({ againMs: 10, limitMs: 500 })).toBe("first");
});
it("fails instead of waiting forever", async () => {
  stub(silent, silent);
  await expect(fetchInTime("/x", { againMs: 10, limitMs: 30 })).rejects.toThrow();
  stub(silent);
  await expect(fetchInTime("/x", { limitMs: 30 })).rejects.toThrow("gave up");
});
