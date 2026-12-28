import { describe, expect, it } from "vitest";

import {
  enrichWinnerHistory,
  formatWinnerScore,
  getNewestWinnerPeriod,
  hasPayoutData,
} from "./winnerHistoryUtils";
import type { Participant, WinnerHistory } from "./types";

const participants: Participant[] = [
  {
    id: "player-1",
    name: "Maya Johnson",
    initials: "MJ",
    color: "#f472b6",
    creditsPurchased: 10,
    creditsUsed: 4,
    creditsRemaining: 6,
  },
  {
    id: "player-2",
    name: "Andre Lee",
    initials: "AL",
    color: "#38bdf8",
    creditsPurchased: 8,
    creditsUsed: 2,
    creditsRemaining: 6,
  },
];

describe("winnerHistoryUtils", () => {
  it("enriches winners with participant metadata using case-insensitive names", () => {
    const history: WinnerHistory = {
      Q1: {
        quarter: "Q1",
        homeScore: 14,
        awayScore: 7,
        homeDigit: 4,
        awayDigit: 7,
        squareId: 74,
        ownerName: "maya johnson",
      },
    };

    expect(enrichWinnerHistory(history, participants).Q1).toMatchObject({
      ownerName: "maya johnson",
      ownerInitials: "MJ",
      ownerColor: "#f472b6",
    });
  });

  it("keeps existing winner metadata when it is already recorded", () => {
    const history: WinnerHistory = {
      Q2: {
        quarter: "Q2",
        homeScore: 17,
        awayScore: 10,
        homeDigit: 7,
        awayDigit: 0,
        squareId: 7,
        ownerName: "Andre Lee",
        ownerInitials: "ALX",
        ownerColor: "#111827",
      },
    };

    expect(enrichWinnerHistory(history, participants).Q2).toMatchObject({
      ownerInitials: "ALX",
      ownerColor: "#111827",
    });
  });

  it("selects the most recently recorded winner from the configured period order", () => {
    const history: WinnerHistory = {
      Q1: {
        quarter: "Q1",
        homeScore: 7,
        awayScore: 3,
        homeDigit: 7,
        awayDigit: 3,
        squareId: 37,
        ownerName: "Maya Johnson",
        recordedAt: "2026-06-29T00:00:00.000Z",
      },
      Q3: {
        quarter: "Q3",
        homeScore: 21,
        awayScore: 20,
        homeDigit: 1,
        awayDigit: 0,
        squareId: 1,
        ownerName: "Andre Lee",
        recordedAt: "2026-06-29T01:00:00.000Z",
      },
      FINAL: {
        quarter: "FINAL",
        homeScore: 28,
        awayScore: 20,
        homeDigit: 8,
        awayDigit: 0,
        squareId: 8,
        ownerName: "Maya Johnson",
        recordedAt: "2026-06-29T01:00:00.000Z",
      },
    };

    expect(getNewestWinnerPeriod(history, ["Q1", "Q2", "Q3", "Q4", "FINAL"])).toBe(
      "FINAL"
    );
  });

  it("falls back to period order when winners are missing recorded timestamps", () => {
    const history: WinnerHistory = {
      Q1: {
        quarter: "Q1",
        homeScore: 7,
        awayScore: 3,
        homeDigit: 7,
        awayDigit: 3,
        squareId: 37,
        ownerName: "Maya Johnson",
      },
      Q4: {
        quarter: "Q4",
        homeScore: 24,
        awayScore: 17,
        homeDigit: 4,
        awayDigit: 7,
        squareId: 74,
        ownerName: "Andre Lee",
      },
    };

    expect(getNewestWinnerPeriod(history, ["Q1", "Q2", "Q3", "Q4", "FINAL"])).toBe(
      "Q4"
    );
  });

  it("only treats positive payout amounts as payout data", () => {
    expect(
      hasPayoutData({
        Q1: {
          quarter: "Q1",
          homeScore: 7,
          awayScore: 3,
          homeDigit: 7,
          awayDigit: 3,
          squareId: 37,
          ownerName: "Maya Johnson",
          payoutAmount: 0,
        },
      })
    ).toBe(false);

    expect(
      hasPayoutData({
        Q2: {
          quarter: "Q2",
          homeScore: 14,
          awayScore: 10,
          homeDigit: 4,
          awayDigit: 0,
          squareId: 4,
          ownerName: "Andre Lee",
          payoutAmount: 25,
        },
      })
    ).toBe(true);
  });

  it("formats score lines as away-home for board summaries", () => {
    expect(formatWinnerScore("Visitors", "Home", 17, 24)).toBe("17-24");
  });
});
