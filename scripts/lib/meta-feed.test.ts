import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchFeedSet, RANKED_QUEUE } from "./meta-feed";

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchFeedSet", () => {
  it("reads the set from the ranked feed's current patch", async () => {
    const fetchMock = stubFetch(200, { tft_set: "TFTSet19", results: [], games: [], updated: 0 });
    await expect(fetchFeedSet()).resolves.toBe(19);
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(url.pathname).toBe("/tft-stat-api/units");
    expect(url.searchParams.get("queue")).toBe(RANKED_QUEUE);
    expect(url.searchParams.get("patch")).toBe("current");
  });

  it("returns null with a warning when the feed fails or its label cannot be read", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch(500, {});
    await expect(fetchFeedSet()).resolves.toBeNull();
    stubFetch(200, { tft_set: "Set19" });
    await expect(fetchFeedSet()).resolves.toBeNull();
    stubFetch(200, { results: [] });
    await expect(fetchFeedSet()).resolves.toBeNull();
    expect(warn).toHaveBeenCalledTimes(3);
    expect(warn.mock.calls[1]?.[0]).toBe(
      'MetaTFT feed set unavailable (MetaTFT reported the set as "Set19", which this script can\'t read.).',
    );
  });
});
