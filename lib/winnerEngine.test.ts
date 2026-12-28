import { describe, expect, it } from "vitest";

import { calculateWinner, findWinningSquare, getLastDigit } from "./winnerEngine";
import type { Square } from "./types";

function buildSquares(ownerById: Record<number, Square["owner"]> = {}): Square[] {
  return Array.from({ length: 100 }, (_, id) => ({
    id,
    claimed: Boolean(ownerById[id]),
    owner: ownerById[id],
  }));
}

describe("winnerEngine", () => {
  it("normalizes scores to their last digit before matching board numbers", () => {
    expect(getLastDigit(0)).toBe(0);
    expect(getLastDigit(27)).toBe(7);
    expect(getLastDigit(104.9)).toBe(4);
  });

  it("finds the square from home top numbers and away side numbers", () => {
    const topNumbers = [8, 1, 4, 0, 7, 2, 6, 9, 3, 5];
    const sideNumbers = [9, 5, 2, 8, 1, 3, 7, 6, 4, 0];

    expect(findWinningSquare(topNumbers, sideNumbers, 24, 15)).toEqual({
      squareId: 12,
      row: 1,
      col: 2,
      homeDigit: 4,
      awayDigit: 5,
    });
  });

  it("returns null when the winning digits are not present on the board", () => {
    const incompleteTopNumbers = [0, 1, 2, 3, 4];
    const incompleteSideNumbers = [5, 6, 7, 8, 9];

    expect(
      findWinningSquare(incompleteTopNumbers, incompleteSideNumbers, 27, 14)
    ).toBeNull();
    expect(
      calculateWinner(
        "FINAL",
        incompleteTopNumbers,
        incompleteSideNumbers,
        buildSquares(),
        27,
        14
      )
    ).toBeNull();
  });

  it("returns the winning owner when the matched square is claimed", () => {
    const squares = buildSquares({
      67: {
        id: "player-1",
        name: "Maya",
        initials: "MJ",
        color: "#f472b6",
        creditsPurchased: 10,
        creditsUsed: 1,
        creditsRemaining: 9,
      },
    });

    expect(
      calculateWinner(
        "Q2",
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        squares,
        17,
        26
      )
    ).toMatchObject({
      quarter: "Q2",
      homeScore: 17,
      awayScore: 26,
      homeDigit: 7,
      awayDigit: 6,
      squareId: 67,
      ownerName: "Maya",
    });
  });

  it("marks matched but unclaimed squares as Unclaimed", () => {
    expect(
      calculateWinner(
        "Q1",
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
        buildSquares(),
        10,
        20
      )
    ).toMatchObject({
      squareId: 0,
      ownerName: "Unclaimed",
    });
  });
});
