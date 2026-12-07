import { describe, expect, it, vi } from "vitest";

import { toUsd } from "../src/fx.js";

describe("converting amounts into USD totals", () => {
  it("scales foreign-currency amounts by the daily rate and leaves USD untouched", () => {
    const rates = { EUR: 0.9, CAD: 1.35 };
    expect(toUsd(90, "EUR", rates)).toBeCloseTo(100);
    expect(toUsd(135, "CAD", rates)).toBeCloseTo(100);
    expect(toUsd(100, "USD", rates)).toBe(100);
    expect(toUsd(100, "usd", rates)).toBe(100);
  });

  it("passes an amount through unchanged rather than losing it when no rate exists", () => {
    expect(toUsd(500, "XYZ", { EUR: 0.9 })).toBe(500);
    expect(toUsd(500, "EUR", {})).toBe(500);
  });
});

describe("fetching USD rates", () => {
  const ok = (rates: Record<string, number>) => new Response(JSON.stringify({ base: "USD", rates }), { status: 200 });

  it("reads the second host when the first one fails", async () => {
    vi.resetModules();
    const { getUsdRates } = await import("../src/fx.js");
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      if (calls.length === 1) return new Response("down", { status: 503 });
      return ok({ EUR: 0.9 });
    }) as unknown as typeof fetch;
    expect(await getUsdRates(fetchImpl)).toEqual({ EUR: 0.9 });
    expect(calls).toHaveLength(2);
  });

  it("does not call the second host when the first one answers", async () => {
    vi.resetModules();
    const { getUsdRates } = await import("../src/fx.js");
    const calls: string[] = [];
    const fetchImpl = (async (url: string) => {
      calls.push(url);
      return ok({ EUR: 0.9 });
    }) as unknown as typeof fetch;
    expect(await getUsdRates(fetchImpl)).toEqual({ EUR: 0.9 });
    expect(calls).toHaveLength(1);
  });

  it("returns no rates when both hosts fail", async () => {
    vi.resetModules();
    const { getUsdRates } = await import("../src/fx.js");
    const fetchImpl = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await getUsdRates(fetchImpl)).toEqual({});
  });
});
