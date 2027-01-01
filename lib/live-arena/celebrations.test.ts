import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CELEBRATION_PHASE_MS,
  CELEBRATION_TOTAL_MS,
  generateConfetti,
  getCelebrationBannerCopy,
  getCelebrationPhaseSequence,
  getSportBallVisual,
  isReducedMotionPreferred,
  measureWinningSquareOrigin,
  pickMysteryWinner,
  resolveCelebrationKind,
} from "./celebrations";
import type { ContestSport } from "./types";

const ORIGINAL_RANDOM = Math.random;

afterEach(() => {
  Math.random = ORIGINAL_RANDOM;
  vi.unstubAllGlobals();
});

describe("Live Arena celebration helpers", () => {
  it("keeps the phase timeline deterministic for standard and pool wins", () => {
    expect(getCelebrationPhaseSequence("user-square")).toEqual([
      "anticipation",
      "spin",
      "burst",
      "banner",
      "complete",
    ]);
    expect(getCelebrationPhaseSequence("mystery-square")).toEqual([
      "anticipation",
      "spin",
      "burst",
      "banner",
      "complete",
    ]);
    expect(getCelebrationPhaseSequence("quarter-pool")).toEqual([
      "anticipation",
      "pool-highlight",
      "spin",
      "burst",
      "banner",
      "complete",
    ]);
    expect(CELEBRATION_TOTAL_MS).toBe(
      Object.values(CELEBRATION_PHASE_MS).reduce((total, ms) => total + ms, 0)
    );
  });

  it("resolves forced, user-owned, and mystery celebration kinds", () => {
    expect(resolveCelebrationKind(true)).toBe("user-square");
    expect(resolveCelebrationKind(false)).toBe("mystery-square");
    expect(resolveCelebrationKind(false, "quarter-pool")).toBe("quarter-pool");
  });

  it("caps confetti density and derives stable GPU-friendly values", () => {
    Math.random = () => 0.5;

    const desktop = generateConfetti(100, false);
    const mobile = generateConfetti(100, true);

    expect(desktop).toHaveLength(55);
    expect(mobile).toHaveLength(35);
    expect(desktop[0]).toEqual({
      id: 0,
      x: 50,
      y: 35,
      color: "#f6c453",
      rotation: 180,
      scale: 1,
      delay: 0.175,
    });
    expect(desktop[7]?.color).toBe("#f6c453");
  });

  it("keeps masked winners and banner copy safe for non-owner wins", () => {
    expect(pickMysteryWinner(0)).toBe("Player ***47");
    expect(pickMysteryWinner(5)).toBe("Player ***12");
    expect(getCelebrationBannerCopy("mystery-square")).toEqual({
      title: "🎉 SQUARE WON",
      subtitle: "Mystery Winner",
    });
    expect(getCelebrationBannerCopy("mystery-square", "Player ***89")).toEqual({
      title: "🎉 SQUARE WON",
      subtitle: "Player ***89",
    });
    expect(getCelebrationBannerCopy("user-square")).toEqual({
      title: "🏆 YOU WON!",
      subtitle: "Square prize unlocked",
    });
    expect(getCelebrationBannerCopy("quarter-pool")).toEqual({
      title: "🏆 QUARTER POOL WIN!",
      subtitle: "Line prize + square bonus",
    });
  });

  it("maps every supported sport to the intended fly-by visual", () => {
    const expected: Record<ContestSport, ReturnType<typeof getSportBallVisual>> =
      {
        nfl: { emoji: "🏈", label: "Football", variant: "nfl" },
        nba: { emoji: "🏀", label: "Basketball", variant: "nba" },
        mlb: { emoji: "⚾", label: "Baseball", variant: "mlb" },
        pickem: { emoji: "🏆", label: "Trophy", variant: "pickem" },
      };

    for (const sport of Object.keys(expected) as ContestSport[]) {
      expect(getSportBallVisual(sport)).toEqual(expected[sport]);
    }
  });

  it("reads reduced-motion preference only when a browser window exists", () => {
    vi.stubGlobal("window", undefined);
    expect(isReducedMotionPreferred()).toBe(false);

    vi.stubGlobal("window", {
      matchMedia: vi.fn(() => ({ matches: true })),
    });
    expect(isReducedMotionPreferred()).toBe(true);
  });

  it("measures the winning square origin and rejects missing or hidden elements", () => {
    vi.stubGlobal("document", undefined);
    expect(measureWinningSquareOrigin()).toBeNull();

    const querySelector = vi.fn(() => null);
    vi.stubGlobal("document", { querySelector });
    expect(measureWinningSquareOrigin()).toBeNull();
    expect(querySelector).toHaveBeenCalledWith(
      '[data-la-winning-square="true"]'
    );

    vi.stubGlobal("document", {
      querySelector: vi.fn(() => ({
        getBoundingClientRect: () => ({
          left: 20,
          top: 40,
          width: 0,
          height: 48,
        }),
      })),
    });
    expect(measureWinningSquareOrigin()).toBeNull();

    vi.stubGlobal("document", {
      querySelector: vi.fn(() => ({
        getBoundingClientRect: () => ({
          left: 20,
          top: 40,
          width: 64,
          height: 48,
        }),
      })),
    });
    expect(measureWinningSquareOrigin()).toEqual({
      x: 52,
      y: 64,
      size: 64,
    });
  });
});
