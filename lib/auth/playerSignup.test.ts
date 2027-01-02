import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { validateSignupPayload, type SignupPayload } from "./playerSignup";

const validPayload: SignupPayload = {
  firstName: "  Jackie ",
  lastName: " Robinson ",
  email: " JACKIE@EXAMPLE.COM ",
  phone: "+1 (415) 555-2671",
  dateOfBirth: "1990-05-10",
  password: "password123",
  addressLine1: " 42 Ebbets Field Way ",
  addressLine2: "  Apt 7 ",
  city: " Brooklyn ",
  state: " NY ",
  postalCode: " 11225-1234 ",
  avatarEmoji: "baseball",
};

describe("validateSignupPayload", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-02T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("normalizes identity fields required by signup fraud checks", () => {
    const result = validateSignupPayload(validPayload);

    expect(result).toEqual({
      ok: true,
      payload: {
        firstName: "Jackie",
        lastName: "Robinson",
        email: "jackie@example.com",
        phone: "4155552671",
        dateOfBirth: "1990-05-10",
        password: "password123",
        addressLine1: "42 Ebbets Field Way",
        addressLine2: "Apt 7",
        city: "Brooklyn",
        state: "NY",
        postalCode: "11225-1234",
        avatarEmoji: "baseball",
      },
    });
  });

  it("requires a valid phone, adult DOB, and profile ZIP before account creation", () => {
    expect(
      validateSignupPayload({ ...validPayload, phone: "555-2671" })
    ).toEqual({
      ok: false,
      error: "Enter a valid 10-digit US phone number.",
    });

    expect(
      validateSignupPayload({ ...validPayload, dateOfBirth: "2006-01-03" })
    ).toEqual({
      ok: false,
      error: "You must be at least 21 years old to create an account.",
    });

    expect(
      validateSignupPayload({ ...validPayload, postalCode: "12" })
    ).toEqual({
      ok: false,
      error: "Enter a valid ZIP / postal code.",
    });
  });

  it("drops blank optional address line while preserving required profile fields", () => {
    const result = validateSignupPayload({
      ...validPayload,
      addressLine2: "   ",
      postalCode: "11225",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.payload.addressLine2).toBeUndefined();
      expect(result.payload.postalCode).toBe("11225");
      expect(result.payload.city).toBe("Brooklyn");
      expect(result.payload.state).toBe("NY");
    }
  });
});
