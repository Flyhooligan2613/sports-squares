import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearMnfCombinedScore,
  getMnfCombinedScore,
  setMnfCombinedScore,
  validateCombinedScoreInput,
} from "./mnfCombinedScoreStorage";

class MemoryStorage {
  private readonly values = new Map<string, string>();

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItem(key: string): void {
    this.values.delete(key);
  }
}

function installWindowWithStorage(localStorage: unknown): void {
  vi.stubGlobal("window", { localStorage });
}

describe("validateCombinedScoreInput", () => {
  it("accepts trimmed whole-number totals at the valid boundaries", () => {
    expect(validateCombinedScoreInput(" 0 ")).toEqual({ valid: true, value: 0 });
    expect(validateCombinedScoreInput("200")).toEqual({ valid: true, value: 200 });
  });

  it("rejects missing, non-whole, and out-of-range totals with actionable errors", () => {
    expect(validateCombinedScoreInput("   ")).toEqual({
      valid: false,
      error: "Predict total combined score before submitting.",
    });
    expect(validateCombinedScoreInput("41.5")).toEqual({
      valid: false,
      error: "Enter a whole number (combined points for both teams).",
    });
    expect(validateCombinedScoreInput("-1")).toEqual({
      valid: false,
      error: "Enter a whole number (combined points for both teams).",
    });
    expect(validateCombinedScoreInput("201")).toEqual({
      valid: false,
      error: "Combined score must be between 0 and 200.",
    });
  });
});

describe("MNF combined score storage", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("scopes saved predictions by both contest and game", () => {
    installWindowWithStorage(new MemoryStorage());

    setMnfCombinedScore("contest-a", "game-1", 41);
    setMnfCombinedScore("contest-a", "game-2", 42);
    setMnfCombinedScore("contest-b", "game-1", 43);

    expect(getMnfCombinedScore("contest-a", "game-1")).toBe(41);
    expect(getMnfCombinedScore("contest-a", "game-2")).toBe(42);
    expect(getMnfCombinedScore("contest-b", "game-1")).toBe(43);
  });

  it("clears only the selected contest and game prediction", () => {
    installWindowWithStorage(new MemoryStorage());

    setMnfCombinedScore("contest-a", "game-1", 41);
    setMnfCombinedScore("contest-a", "game-2", 42);

    clearMnfCombinedScore("contest-a", "game-1");

    expect(getMnfCombinedScore("contest-a", "game-1")).toBeNull();
    expect(getMnfCombinedScore("contest-a", "game-2")).toBe(42);
  });

  it("returns null for missing, unavailable, and non-integer stored values", () => {
    const storage = new MemoryStorage();
    installWindowWithStorage(storage);

    expect(getMnfCombinedScore("contest-a", "game-1")).toBeNull();

    storage.setItem("pickem-mnf-combined-total:contest-a:game-1", "42.5");
    expect(getMnfCombinedScore("contest-a", "game-1")).toBeNull();

    vi.unstubAllGlobals();
    expect(getMnfCombinedScore("contest-a", "game-1")).toBeNull();
  });

  it("does not throw when browser storage is unavailable or blocked", () => {
    installWindowWithStorage({
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    });

    expect(getMnfCombinedScore("contest-a", "game-1")).toBeNull();
    expect(() => setMnfCombinedScore("contest-a", "game-1", 41)).not.toThrow();
    expect(() => clearMnfCombinedScore("contest-a", "game-1")).not.toThrow();
  });
});
