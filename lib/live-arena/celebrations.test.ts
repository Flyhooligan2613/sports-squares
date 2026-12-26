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

describe("Live Arena celebration utilities", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("keeps quarter-pool wins on the pool-highlight path only", () => {
    expect(getCelebrationPhaseSequence("quarter-pool")).toEqual([
      "anticipation",
      "pool-highlight",
      "spin",
      "burst",
      "banner",
      "complete",
    ]);

    expect(getCelebrationPhaseSequence("user-square")).toEqual([
      "anticipation",
      "spin",
      "burst",
      "banner",
      "complete",
    ]);
    expect(getCelebrationPhaseSequence("mystery-square")).not.toContain(
      "pool-highlight"
    );
  });

  it("keeps the total celebration duration in sync with active phase timings", () => {
    const summedDurations = Object.values(CELEBRATION_PHASE_MS).reduce(
      (total, duration) => total + duration,
      0
    );

    expect(CELEBRATION_TOTAL_MS).toBe(summedDurations);
  });

  it("resolves forced, user-owned, and mystery celebration kinds", () => {
    expect(resolveCelebrationKind(false, "quarter-pool")).toBe("quarter-pool");
    expect(resolveCelebrationKind(true)).toBe("user-square");
    expect(resolveCelebrationKind(false)).toBe("mystery-square");
  });

  it("caps confetti volume and keeps pieces inside the intended launch bounds", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);

    const desktopConfetti = generateConfetti(200);
    const mobileConfetti = generateConfetti(200, true);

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
    expect(desktopConfetti.at(-1)?.id).toBe(54);
  });

  it("cycles deterministic masked winners by seed", () => {
    expect(pickMysteryWinner(0)).toBe("Player ***47");
    expect(pickMysteryWinner(4)).toBe("Player ***47");
    expect(pickMysteryWinner(7)).toBe("Competitor ***23");
  });

  it("returns audience-specific celebration banner copy", () => {
    expect(getCelebrationBannerCopy("user-square")).toMatchObject({
      subtitle: "Square prize unlocked",
    });
    expect(
      getCelebrationBannerCopy("mystery-square", "Player ***99")
    ).toMatchObject({
      subtitle: "Player ***99",
    });
    expect(getCelebrationBannerCopy("quarter-pool").title).toContain(
      "QUARTER POOL WIN"
    );
  });

  it("maps contest sports to their fly-by ball presentation", () => {
    expect(getSportBallVisual("nfl")).toMatchObject({
      label: "Football",
      variant: "nfl",
    });
    expect(getSportBallVisual("pickem")).toMatchObject({
      label: "Trophy",
      variant: "pickem",
    });
  });

  it("is safe when reduced-motion preference is checked during SSR", () => {
    expect(isReducedMotionPreferred()).toBe(false);
  });

  it("reads reduced-motion preference from matchMedia in the browser", () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true });
    vi.stubGlobal("window", { matchMedia });

    expect(isReducedMotionPreferred()).toBe(true);
    expect(matchMedia).toHaveBeenCalledWith(
      "(prefers-reduced-motion: reduce)"
    );
  });

  it("returns null when the winning square cannot be measured", () => {
    expect(measureWinningSquareOrigin()).toBeNull();

    vi.stubGlobal("document", { querySelector: vi.fn(() => null) });
    expect(measureWinningSquareOrigin()).toBeNull();

    vi.stubGlobal("document", {
      querySelector: vi.fn(() => ({
        getBoundingClientRect: () => ({
          left: 10,
          top: 20,
          width: 0,
          height: 40,
        }),
      })),
    });
    expect(measureWinningSquareOrigin()).toBeNull();
  });

  it("measures the winning square center and largest edge for cinematic extraction", () => {
    const querySelector = vi.fn(() => ({
      getBoundingClientRect: () => ({
        left: 100,
        top: 250,
        width: 42,
        height: 58,
      }),
    }));
    vi.stubGlobal("document", { querySelector });

    expect(measureWinningSquareOrigin()).toEqual({
      x: 121,
      y: 279,
      size: 58,
    });
    expect(querySelector).toHaveBeenCalledWith(
      '[data-la-winning-square="true"]'
    );
  });
});
