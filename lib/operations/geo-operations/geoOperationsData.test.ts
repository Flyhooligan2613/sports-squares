import { describe, expect, it } from "vitest";

import { MOCK_COMPLIANCE_ALERTS } from "../geo-compliance/mockAlerts";
import {
  MOCK_EXPANSION_SCORES,
  getTopExpansionStates,
} from "./mockExpansion";
import { MOCK_LIVE_OPS } from "./mockLiveOps";
import {
  MOCK_GEO_OPS_STATES,
  MOCK_GEO_OPS_STATES_MAP,
  getGeoSummary,
} from "./mockStates";

describe("Geo Operations data", () => {
  it("keeps jurisdiction availability flags aligned with compliance status", () => {
    const summary = getGeoSummary();

    expect(MOCK_GEO_OPS_STATES).toHaveLength(51);
    expect(summary).toMatchObject({ live: 36, review: 7, disabled: 8 });

    for (const state of MOCK_GEO_OPS_STATES) {
      expect(MOCK_GEO_OPS_STATES_MAP[state.id]).toBe(state);

      if (state.status === "live") {
        expect(state.platformAvailability).toBe("Full platform access");
        expect(state.paidContests).toBe(true);
        expect(state.freePlay).toBe(true);
        expect(state.walletEnabled).toBe(true);
        expect(state.depositsEnabled).toBe(true);
        expect(state.withdrawalsEnabled).toBe(true);
        expect(state.referralProgram).toBe(true);
        expect(state.todayRevenue).toBeGreaterThan(0);
        expect(state.todayDeposits).toBeGreaterThan(0);
        expect(state.todayWithdrawals).toBeGreaterThan(0);
        continue;
      }

      expect(state.paidContests).toBe(false);
      expect(state.walletEnabled).toBe(false);
      expect(state.depositsEnabled).toBe(false);
      expect(state.withdrawalsEnabled).toBe(false);
      expect(state.todayRevenue).toBe(0);
      expect(state.todayDeposits).toBe(0);
      expect(state.todayWithdrawals).toBe(0);

      if (state.status === "under_review") {
        expect(state.platformAvailability).toContain("Limited");
        expect(state.freePlay).toBe(true);
        expect(state.referralProgram).toBe(true);
        expect(state.waitlist).toBeDefined();
      } else {
        expect(state.platformAvailability).toContain("Unavailable");
        expect(state.freePlay).toBe(false);
        expect(state.referralProgram).toBe(false);
        expect(state.waitlist).toBeDefined();
      }
    }
  });

  it("derives live operations metrics from state data and open compliance alerts", () => {
    const expectedOpenAlerts = MOCK_COMPLIANCE_ALERTS.filter(
      (alert) => alert.status === "open" || alert.status === "pending_legal",
    ).length;

    expect(MOCK_LIVE_OPS).toEqual({
      playersOnline: MOCK_GEO_OPS_STATES.reduce(
        (sum, state) => sum + Math.floor(state.activePlayers * 0.08),
        0,
      ),
      liveBoards: MOCK_GEO_OPS_STATES.reduce((sum, state) => sum + state.openBoards, 0),
      depositsToday: MOCK_GEO_OPS_STATES.reduce(
        (sum, state) => sum + state.todayDeposits,
        0,
      ),
      withdrawalsToday: MOCK_GEO_OPS_STATES.reduce(
        (sum, state) => sum + state.todayWithdrawals,
        0,
      ),
      verificationQueue: 47,
      supportQueue: MOCK_GEO_OPS_STATES.reduce(
        (sum, state) => sum + state.supportTickets,
        0,
      ),
      complianceAlerts: expectedOpenAlerts,
      riskAlerts: 6,
    });
  });

  it("keeps expansion recommendations bounded, sorted, and trend-consistent", () => {
    expect(MOCK_EXPANSION_SCORES).toHaveLength(MOCK_GEO_OPS_STATES.length);
    expect(getTopExpansionStates()).toEqual(MOCK_EXPANSION_SCORES.slice(0, 10));
    expect(getTopExpansionStates(3)).toEqual(MOCK_EXPANSION_SCORES.slice(0, 3));

    for (let i = 0; i < MOCK_EXPANSION_SCORES.length; i++) {
      const score = MOCK_EXPANSION_SCORES[i]!;
      const next = MOCK_EXPANSION_SCORES[i + 1];

      expect(MOCK_GEO_OPS_STATES_MAP[score.stateId]).toBeDefined();
      expect(score.score).toBeGreaterThanOrEqual(0);
      expect(score.score).toBeLessThanOrEqual(100);
      expect(score.waitlistGrowth).toBeGreaterThanOrEqual(0);
      expect(score.waitlistGrowth).toBeLessThanOrEqual(100);
      expect(score.referralInterest).toBeGreaterThanOrEqual(0);
      expect(score.referralInterest).toBeLessThanOrEqual(100);
      expect(score.traffic).toBeGreaterThanOrEqual(0);
      expect(score.traffic).toBeLessThanOrEqual(100);
      expect(score.signups).toBeGreaterThanOrEqual(0);
      expect(score.signups).toBeLessThanOrEqual(100);
      expect(score.engagement).toBeGreaterThanOrEqual(0);
      expect(score.engagement).toBeLessThanOrEqual(100);
      expect(score.supportDemand).toBeGreaterThanOrEqual(5);
      expect(score.supportDemand).toBeLessThanOrEqual(100);
      expect(score.revenuePotential).toBeGreaterThanOrEqual(0);
      expect(score.revenuePotential).toBeLessThanOrEqual(100);

      if (score.score >= 75) {
        expect(score.trend).toBe("up");
      } else if (score.score >= 45) {
        expect(score.trend).toBe("stable");
      } else {
        expect(score.trend).toBe("down");
      }

      if (next) {
        expect(score.score).toBeGreaterThanOrEqual(next.score);
      }
    }
  });
});
