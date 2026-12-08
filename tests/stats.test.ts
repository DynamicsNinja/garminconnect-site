import { describe, expect, it } from "vitest";
import { busiestDay, dayLabel, fetchStats, nextMilestone } from "@/lib/stats";

describe("nextMilestone", () => {
  it("aims for the next round number", () => {
    expect(nextMilestone(0)).toEqual({ target: 5, from: 0, progress: 0 });
    expect(nextMilestone(3)).toMatchObject({ target: 5, from: 0 });
    expect(nextMilestone(5)).toMatchObject({ target: 10, from: 5, progress: 0 });
    expect(nextMilestone(40)).toMatchObject({ target: 50, from: 25, progress: 0.6 });
  });
  it("keeps going past the list", () => {
    expect(nextMilestone(12345).target).toBe(20000);
  });
});

describe("busiestDay", () => {
  it("picks the most people, latest on a tie", () => {
    const d = (day: string, users: number) => ({ day, users, connections: 0, active7d: 0 });
    expect(busiestDay([d("2026-10-12", 2), d("2026-10-13", 1), d("2026-10-14", 2)])?.day).toBe("2026-10-14");
    expect(busiestDay([])).toBeUndefined();
  });
});

describe("dayLabel", () => {
  it("formats the day as given", () => {
    expect(dayLabel("2026-10-14")).toBe("Oct 14");
  });
});

describe("fetchStats", () => {
  it("asks the connector every time, so reloads don't step through older cached counts", async () => {
    const calls: RequestInit[] = [];
    const s = { generatedAt: "2026-12-08T20:00:00.000Z", users: 1, connections: 1, active: { day: 1, week: 1, month: 1 }, clients: [], daily: [] };
    const fetchMock = async (_url: string, init: RequestInit) => (calls.push(init), Response.json(s));
    const original = globalThis.fetch;
    globalThis.fetch = fetchMock as typeof fetch;
    try {
      expect(await fetchStats("https://example.test/stats.json")).toEqual(s);
    } finally {
      globalThis.fetch = original;
    }
    expect(calls[0]).toMatchObject({ cache: "no-store" });
    expect(calls[0]).not.toHaveProperty("next");
  });
});

describe("/stats page", () => {
  it("renders on each request instead of serving a stale prerender", async () => {
    const page = await import("@/app/stats/page");
    expect(page.dynamic).toBe("force-dynamic");
    expect(page).not.toHaveProperty("revalidate");
  });
});
