import { describe, expect, it } from "vitest";

import {
  MOCK_GEO_STATES,
  MOCK_GEO_STATES_MAP,
  getGeoSummary,
} from "./mockStates";

describe("Geo Compliance state data", () => {
  it("keeps the summary in sync with the generated jurisdiction data", () => {
    const summary = getGeoSummary();

    expect(MOCK_GEO_STATES).toHaveLength(51);
    expect(summary).toEqual({
      live: MOCK_GEO_STATES.filter((state) => state.status === "live").length,
      review: MOCK_GEO_STATES.filter(
        (state) => state.status === "under_review",
      ).length,
      disabled: MOCK_GEO_STATES.filter((state) => state.status === "disabled")
        .length,
      totalPlayers: MOCK_GEO_STATES.reduce(
        (total, state) => total + state.registeredPlayers,
        0,
      ),
      totalRevenue: MOCK_GEO_STATES.reduce(
        (total, state) => total + state.revenue,
        0,
      ),
    });
    expect(summary).toMatchObject({ live: 36, review: 7, disabled: 8 });
  });

  it("gates contests, wallets, payments, and waitlists by jurisdiction status", () => {
    for (const state of MOCK_GEO_STATES) {
      expect(MOCK_GEO_STATES_MAP[state.id]).toBe(state);
      expect(state.ageRequirement).toBeGreaterThanOrEqual(18);
      expect(state.ageRequirement).toBeLessThanOrEqual(21);
      expect(state.distribution.playersRank).toBeGreaterThanOrEqual(1);
      expect(state.distribution.playersRank).toBeLessThanOrEqual(51);
      expect(state.distribution.revenueRank).toBeGreaterThanOrEqual(1);
      expect(state.distribution.revenueRank).toBeLessThanOrEqual(51);

      if (state.status === "live") {
        expect(state.waitlist).toBeUndefined();
        expect(state.disabledReason).toBeUndefined();
        expect(state.maxPrizePool).toBeGreaterThan(0);
        expect(state.depositLimit).toBeGreaterThan(0);
        expect(state.withdrawalLimit).toBeGreaterThan(0);
        expect(state.openBoards).toBeGreaterThan(0);
        expect(state.paymentMethods.length).toBeGreaterThan(0);
        expect(state.verificationRate).toBeGreaterThanOrEqual(94);
        expect(state.kycRequirement).toBe("Enhanced KYC required");
        expect(state.notes).toContain("operating normally");
        continue;
      }

      expect(state.waitlist).toBeDefined();
      expect(state.maxPrizePool).toBe(0);
      expect(state.depositLimit).toBe(0);
      expect(state.withdrawalLimit).toBe(0);
      expect(state.paymentMethods).toEqual([]);
      expect(state.waitlist?.allowedFeatures).toContain("Waitlist Enrollment");

      if (state.status === "under_review") {
        expect(state.disabledReason).toBeUndefined();
        expect(state.openBoards).toBeGreaterThan(0);
        expect(state.verificationRate).toBeGreaterThanOrEqual(88);
        expect(state.kycRequirement).toBe("Standard KYC pending approval");
        expect(state.notes).toContain("no auto-changes permitted");
      } else {
        expect(state.disabledReason).toBeTruthy();
        expect(state.openBoards).toBe(0);
        expect(state.verificationRate).toBe(0);
        expect(state.kycRequirement).toBe("Not applicable");
        expect(state.notes).toContain("unavailable for paid contests");
      }
    }
  });

  it("preserves high-risk jurisdiction overrides used in command-center demos", () => {
    expect(MOCK_GEO_STATES_MAP.FL).toMatchObject({
      status: "live",
      complianceAlerts: 0,
      distribution: { growthTrend: 22 },
    });
    expect(MOCK_GEO_STATES_MAP.TX).toMatchObject({
      status: "under_review",
      complianceAlerts: 2,
      waitlist: {
        currentWaitlist: 18420,
        interestScore: 92,
        projectedLaunch: "Q3 2026",
      },
    });
    expect(MOCK_GEO_STATES_MAP.CA).toMatchObject({
      status: "under_review",
      complianceAlerts: 3,
    });
    expect(MOCK_GEO_STATES_MAP.UT?.status).toBe("disabled");
    expect(MOCK_GEO_STATES_MAP.UT?.disabledReason).toContain(
      "Skill contest restrictions",
    );
  });
});
