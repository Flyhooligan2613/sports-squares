import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCommandCenter } from "./useCommandCenterHydration";

function jsonResponse(body: Record<string, unknown>): Response {
  return {
    json: async () => body,
  } as unknown as Response;
}

describe("fetchCommandCenter", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("returns parsed API data and preserves the demo flag from the response", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(jsonResponse({ totalPlayers: 42, demo: false }));

    const result = await fetchCommandCenter(
      "/api/admin/command-center/players",
      (body) =>
        typeof body.totalPlayers === "number"
          ? { value: { totalPlayers: body.totalPlayers }, demo: body.demo === true }
          : null
    );

    expect(result).toEqual({ value: { totalPlayers: 42 }, demo: false });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/admin/command-center/players",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });

  it("returns null when the API body cannot be parsed into expected data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResponse({ players: "not-an-array" }));

    await expect(
      fetchCommandCenter("/api/admin/command-center/players", (body) =>
        Array.isArray(body.players) ? { value: body.players, demo: body.demo === true } : null
      )
    ).resolves.toBeNull();
  });

  it("returns null when the API response cannot be decoded as JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      json: async () => {
        throw new SyntaxError("Invalid JSON");
      },
    } as unknown as Response);

    await expect(
      fetchCommandCenter("/api/admin/command-center/players", () => ({
        value: ["should-not-be-used"],
        demo: false,
      }))
    ).resolves.toBeNull();
  });

  it("aborts slow API calls and resolves to null so demo data can remain active", async () => {
    vi.useFakeTimers();

    let receivedSignal: AbortSignal | undefined;
    vi.spyOn(globalThis, "fetch").mockImplementation((_url, init) => {
      receivedSignal = init?.signal as AbortSignal | undefined;

      return new Promise<Response>((_resolve, reject) => {
        receivedSignal?.addEventListener("abort", () => {
          reject(new DOMException("The operation was aborted.", "AbortError"));
        });
      });
    });

    const result = fetchCommandCenter(
      "/api/admin/command-center/players",
      () => ({ value: "live", demo: false }),
      25
    );

    await vi.advanceTimersByTimeAsync(526);

    await expect(result).resolves.toBeNull();
    expect(receivedSignal?.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});
