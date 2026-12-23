import { afterEach, expect, it, vi } from "vitest";
import { fetchInTime } from "./fetch-in-time";

const silent = (_url: string, init: RequestInit) =>
  new Promise<Response>((_, reject) => init.signal?.addEventListener("abort", () => reject(new Error("gave up"))));

afterEach(() => vi.unstubAllGlobals());

it("tries again when the first request is never answered", async () => {
  const fetch = vi.fn().mockImplementationOnce(silent).mockResolvedValueOnce(new Response("ok"));
  vi.stubGlobal("fetch", fetch);
  expect(await (await fetchInTime("/x", [20, 20])).text()).toBe("ok");
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("fails instead of waiting forever", async () => {
  vi.stubGlobal("fetch", vi.fn(silent));
  await expect(fetchInTime("/x", [20, 20])).rejects.toThrow("gave up");
});
it("asks once when the answer comes", async () => {
  const fetch = vi.fn().mockResolvedValue(new Response("ok"));
  vi.stubGlobal("fetch", fetch);
  await fetchInTime("/x", [20, 20]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
