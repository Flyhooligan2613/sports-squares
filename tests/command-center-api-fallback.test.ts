import assert from "node:assert/strict";
import test from "node:test";
import { commandCenterJson } from "../lib/platform/engines/commandCenter/apiFallback";
import { withTimeout } from "../lib/platform/engines/commandCenter/withTimeout";

async function responseJson(response: Response) {
  return response.json() as Promise<Record<string, unknown>>;
}

test("commandCenterJson returns the live payload and extra metadata on success", async () => {
  const response = await commandCenterJson(
    "stats",
    async () => ({ activeContests: 12 }),
    { activeContests: 0 },
    "stats",
    { generatedAt: "2026-12-21T10:00:00.000Z" }
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await responseJson(response), {
    stats: { activeContests: 12 },
    generatedAt: "2026-12-21T10:00:00.000Z",
  });
});

test("commandCenterJson returns deterministic demo fallback data when engine work fails", async (t) => {
  const originalError = console.error;
  const logged: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    logged.push(args);
  };
  t.after(() => {
    console.error = originalError;
  });

  const fallback = [{ id: "demo-alert", severity: "warning" }];
  const response = await commandCenterJson(
    "alerts",
    async () => {
      throw new Error("database unavailable");
    },
    fallback,
    "alerts",
    { generatedAt: "2026-12-21T10:00:00.000Z" }
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await responseJson(response), {
    alerts: fallback,
    demo: true,
    generatedAt: "2026-12-21T10:00:00.000Z",
  });
  assert.equal(logged.length, 1);
  assert.equal(logged[0]?.[0], "[command-center/alerts]");
});

test("withTimeout resolves settled work and rejects stalled work with the operation label", async () => {
  await assert.doesNotReject(
    withTimeout(Promise.resolve("ready"), 25, "fast path")
  );

  await assert.rejects(
    withTimeout(new Promise(() => undefined), 1, "loadPlayers"),
    /loadPlayers timed out after 1ms/
  );
});
