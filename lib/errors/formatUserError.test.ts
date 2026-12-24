import { describe, expect, it } from "vitest";

import { formatUserError, safeApiErrorMessage } from "./formatUserError";

describe("formatUserError", () => {
  it("returns the context fallback for empty, unknown, and technical errors", () => {
    expect(formatUserError("", "load")).toBe(
      "We couldn't load this right now. Refresh the page or try again in a moment."
    );
    expect(formatUserError({ reason: "not an Error" }, "generic")).toBe(
      "Something went wrong. Please try again."
    );
    expect(
      formatUserError(
        new Error('duplicate key value violates unique constraint "player_profiles_email_key"'),
        "create"
      )
    ).toBe("We couldn't create this. Check your details and try again.");
  });

  it("sanitizes stack traces, database messages, and long internal details for API responses", () => {
    const stackLikeError = new Error(
      "Supabase POST /rest/v1/player_profiles failed: relation player_profiles does not exist\n" +
        "    at async POST (app/api/player/profile/route.ts:42:13)"
    );

    expect(safeApiErrorMessage(stackLikeError, "save")).toBe(
      "Your changes couldn't be saved. Check your connection and try again."
    );
    expect(
      safeApiErrorMessage(
        "Unexpected internal validation failure ".repeat(8),
        "checkout"
      )
    ).toBe("Checkout couldn't be completed. Verify your SquareWallet balance and try again.");
  });

  it("maps known player conditions to stable recovery copy before falling back", () => {
    expect(formatUserError("Too many requests from this IP", "generic")).toBe(
      "Too many attempts. Wait a minute and try again."
    );
    expect(formatUserError("Contest full: no squares remain", "join")).toBe(
      "This contest is full. Browse other contests or check back soon."
    );
    expect(formatUserError("session expired while loading picks", "load")).toBe(
      "Your session expired. Sign in again to continue."
    );
  });

  it("uses context-specific payment copy without exposing processor details", () => {
    expect(formatUserError("Stripe card_declined payment_intent pi_123", "deposit")).toBe(
      "Your card couldn't be charged. Try a different payment method."
    );
    expect(formatUserError("Stripe card_declined payment_intent pi_123", "checkout")).toBe(
      "Checkout couldn't be completed. Verify your SquareWallet balance and try again."
    );
    expect(formatUserError("insufficient balance for withdrawal", "withdraw")).toBe(
      "Insufficient withdrawable balance for this amount."
    );
  });

  it("preserves short non-technical messages that are already safe for players", () => {
    expect(formatUserError("Enter your weekly pick before kickoff.", "join")).toBe(
      "Enter your weekly pick before kickoff."
    );
  });
});
