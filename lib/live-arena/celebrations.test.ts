import { afterEach, describe, expect, test, vi } from "vitest";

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

describe("Live Arena celebration utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test("keeps the quarter-pool phase timeline distinct from square wins", () => {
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
  });

  test("calculates total duration from the active phase budget", () => {
    const expectedTotal = Object.values(CELEBRATION_PHASE_MS).reduce(
      (total, duration) => total + duration,
      0
    );

    expect(CELEBRATION_TOTAL_MS).toBe(expectedTotal);
    expect(CELEBRATION_TOTAL_MS).toBe(9500);
  });

  test("resolves celebration kind from ownership unless a script forces it", () => {
    expect(resolveCelebrationKind(true)).toBe("user-square");
    expect(resolveCelebrationKind(false)).toBe("mystery-square");
    expect(resolveCelebrationKind(false, "quarter-pool")).toBe("quarter-pool");
    expect(resolveCelebrationKind(true, "mystery-square")).toBe(
      "mystery-square"
    );
  });

  test("caps confetti density on desktop and mobile while preserving deterministic piece data", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const desktopConfetti = generateConfetti(100);
    const mobileConfetti = generateConfetti(100, true);

    expect(desktopConfetti).toHaveLength(55);
    expect(mobileConfetti).toHaveLength(35);
    expect(desktopConfetti[0]).toMatchObject({
      id: 0,
      x: 50,
      y: 35,
      rotation: 180,
      scale: 1,
      delay: 0.175,
    });
    expect(desktopConfetti[0]?.color).toBe("#f6c453");
    expect(desktopConfetti[7]?.color).toBe("#f6c453");
  });

  test("keeps winner copy masked for mystery wins and explicit for user-visible payouts", () => {
    expect(getCelebrationBannerCopy("user-square")).toEqual({
      title: "🏆 YOU WON!",
      subtitle: "Square prize unlocked",
    });
    expect(getCelebrationBannerCopy("mystery-square", "Player ***47")).toEqual(
      {
        title: "🎉 SQUARE WON",
        subtitle: "Player ***47",
      }
    );
    expect(getCelebrationBannerCopy("mystery-square")).toEqual({
      title: "🎉 SQUARE WON",
      subtitle: "Mystery Winner",
    });
    expect(getCelebrationBannerCopy("quarter-pool")).toEqual({
      title: "🏆 QUARTER POOL WIN!",
      subtitle: "Line prize + square bonus",
    });
  });

  test("rotates masked winners by seed and maps every supported sport visual", () => {
    expect(pickMysteryWinner(0)).toBe("Player ***47");
    expect(pickMysteryWinner(5)).toBe("Player ***12");

    expect(getSportBallVisual("nfl")).toEqual({
      emoji: "🏈",
      label: "Football",
      variant: "nfl",
    });
    expect(getSportBallVisual("nba")).toEqual({
      emoji: "🏀",
      label: "Basketball",
      variant: "nba",
    });
    expect(getSportBallVisual("mlb")).toEqual({
      emoji: "⚾",
      label: "Baseball",
      variant: "mlb",
    });
    expect(getSportBallVisual("pickem")).toEqual({
      emoji: "🏆",
      label: "Trophy",
      variant: "pickem",
    });
  });

  test("reads reduced-motion preference only when a browser window is present", () => {
    expect(isReducedMotionPreferred()).toBe(false);

    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal("window", { matchMedia });

    expect(isReducedMotionPreferred()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith(
      "(prefers-reduced-motion: reduce)"
    );
  });

  test("measures the winning square from the DOM center and rejects unusable elements", () => {
    type TestElement = {
      getBoundingClientRect: () => {
        left: number;
        top: number;
        width: number;
        height: number;
      };
    };
    const querySelector = vi.fn(
      (): TestElement | null => ({
        getBoundingClientRect: () => ({
          left: 10,
          top: 20,
          width: 30,
          height: 40,
        }),
      })
    );
    vi.stubGlobal("document", { querySelector });

    expect(measureWinningSquareOrigin()).toEqual({
      x: 25,
      y: 40,
      size: 40,
    });
    expect(querySelector).toHaveBeenCalledWith(
      '[data-la-winning-square="true"]'
    );

    querySelector.mockReturnValueOnce(null);
    expect(measureWinningSquareOrigin()).toBeNull();

    querySelector.mockReturnValueOnce({
      getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 0,
        height: 40,
      }),
    });
    expect(measureWinningSquareOrigin()).toBeNull();
  });
});
