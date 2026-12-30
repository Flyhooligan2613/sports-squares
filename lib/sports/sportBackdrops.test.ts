import { describe, expect, it } from "vitest";

import {
  getSportBackdrop,
  normalizeSportBackdropId,
  pickemSportToBackdropId,
  resolveAppBackdropSportId,
  resolveSportBackdropFromPath,
  shouldSkipAppAmbientBackdrop,
} from "./sportBackdrops";

describe("sport backdrop routing", () => {
  it("normalizes configured sport ids, aliases, and unknown values", () => {
    expect(normalizeSportBackdropId(" NBA ")).toBe("nba");
    expect(normalizeSportBackdropId("mls")).toBe("soccer");
    expect(normalizeSportBackdropId("quidditch")).toBeNull();
    expect(normalizeSportBackdropId(null)).toBeNull();
  });

  it("returns the default NFL backdrop when the sport is missing or unknown", () => {
    expect(getSportBackdrop(undefined)).toMatchObject({
      id: "nfl",
      label: "NFL",
    });
    expect(getSportBackdrop("unknown")).toMatchObject({
      id: "nfl",
      gradientClass: "sport-backdrop-gradient-nfl",
    });
  });

  it("resolves sport-specific routes from path and query params", () => {
    expect(resolveSportBackdropFromPath("/games/NBA")).toBe("nba");
    expect(resolveSportBackdropFromPath("/baseball-pickem")).toBe("mlb");
    expect(resolveSportBackdropFromPath("/soccer-predictor/live")).toBe("soccer");
    expect(resolveSportBackdropFromPath("/wnba-pickem")).toBe("wnba");
    expect(
      resolveSportBackdropFromPath(
        "/pickem",
        new URLSearchParams("sport=mls")
      )
    ).toBe("soccer");
    expect(
      resolveSportBackdropFromPath(
        "/survivor/league",
        new URLSearchParams("sport=unknown")
      )
    ).toBe("nfl");
    expect(resolveSportBackdropFromPath("/wallet")).toBeNull();
  });

  it("skips the ambient app backdrop on routes that own their sport backdrop", () => {
    expect(shouldSkipAppAmbientBackdrop("")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/admin/command-center")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/games/nfl")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/pickem/week-1")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/live-arena")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/live-arena/contest-123")).toBe(true);
    expect(shouldSkipAppAmbientBackdrop("/live-arena-preview")).toBe(false);
    expect(shouldSkipAppAmbientBackdrop("/wallet")).toBe(false);
  });

  it("resolves the ambient app backdrop without overriding route-owned pages", () => {
    expect(
      resolveAppBackdropSportId(
        "/pickem",
        new URLSearchParams("sport=soccer")
      )
    ).toBe("soccer");
    expect(resolveAppBackdropSportId("/tournament-royale/bracket")).toBe(
      "ncaaf"
    );
    expect(resolveAppBackdropSportId("/leaderboards")).toBe("nfl");
    expect(resolveAppBackdropSportId("/unknown")).toBe("nfl");
  });

  it("keeps pickem sport conversion safe for unsupported values", () => {
    expect(pickemSportToBackdropId("wnba")).toBe("wnba");
    expect(pickemSportToBackdropId("mls")).toBe("soccer");
    expect(pickemSportToBackdropId("unsupported")).toBe("nfl");
  });
});
