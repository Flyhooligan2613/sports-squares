import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatPhoneDisplay,
  normalizePhone,
  normalizePostalCode,
  postalCodesMatch,
  validateDateOfBirth,
  validatePhone,
} from "./identity";

describe("fraud identity validators", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normalizes US phone numbers and rejects ambiguous invalid numbers", () => {
    expect(normalizePhone("+1 (415) 555-2671")).toBe("4155552671");
    expect(formatPhoneDisplay("4155552671")).toBe("(415) 555-2671");

    expect(validatePhone("+1 (415) 555-2671")).toEqual({
      ok: true,
      phone: "4155552671",
    });
    expect(validatePhone("555-2671")).toEqual({
      ok: false,
      error: "Enter a valid 10-digit US phone number.",
    });
    expect(validatePhone("115-555-2671")).toEqual({
      ok: false,
      error: "Enter a valid US phone number.",
    });
    expect(validatePhone("012-555-2671")).toEqual({
      ok: false,
      error: "Enter a valid US phone number.",
    });
  });

  it("compares billing ZIPs by the first five digits while preserving ZIP+4 normalization", () => {
    expect(normalizePostalCode(" 12345 6789 ")).toBe("12345-6789");
    expect(normalizePostalCode("12345-6789")).toBe("12345-6789");
    expect(postalCodesMatch("12345-6789", "12345")).toBe(true);
    expect(postalCodesMatch("12345", "12345-0000")).toBe(true);
    expect(postalCodesMatch("12345", "12346")).toBe(false);
    expect(postalCodesMatch("ABCDE", "12345")).toBe(false);
  });

  it("enforces the configured minimum age at the calendar-day boundary", () => {
    expect(validateDateOfBirth("2006-01-02")).toEqual({
      ok: true,
      dateOfBirth: "2006-01-02",
    });
    expect(validateDateOfBirth("2006-01-03")).toEqual({
      ok: false,
      error: "You must be at least 21 years old to create an account.",
    });
    expect(validateDateOfBirth("1905-01-02")).toEqual({
      ok: false,
      error: "Enter a valid date of birth.",
    });
    expect(validateDateOfBirth("01/02/2006")).toEqual({
      ok: false,
      error: "Enter your date of birth (YYYY-MM-DD).",
    });
  });
});
