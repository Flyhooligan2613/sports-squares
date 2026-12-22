import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canAccessSection,
  DEFAULT_COMMAND_CENTER_ROLE,
  navItemsForRole,
  parseCommandCenterRoleMap,
} from "./config";
import type { CommandCenterRole, CommandCenterSectionId } from "./types";

const GEO_OPERATIONS_ROLES: CommandCenterRole[] = [
  "compliance",
  "operations",
  "executive",
];

describe("Command Center configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("parses role maps defensively and normalizes email keys", () => {
    vi.stubEnv(
      "COMMAND_CENTER_ROLE_MAP",
      JSON.stringify({
        " OpsLead@SquareBoards.test ": "operations",
        "exec@squareboards.test": "executive",
        "owner@squareboards.test": "owner",
      })
    );

    expect(parseCommandCenterRoleMap()).toEqual({
      "opslead@squareboards.test": "operations",
      "exec@squareboards.test": "executive",
    });
  });

  it("falls back to an empty role map for missing or malformed JSON", () => {
    vi.stubEnv("COMMAND_CENTER_ROLE_MAP", "{not-json");

    expect(parseCommandCenterRoleMap()).toEqual({});

    vi.stubEnv("COMMAND_CENTER_ROLE_MAP", "   ");

    expect(parseCommandCenterRoleMap()).toEqual({});
  });

  it("keeps Geo Operations visible only to compliance, operations, and executive roles", () => {
    for (const role of GEO_OPERATIONS_ROLES) {
      expect(navItemsForRole(role).map((item) => item.id)).toContain(
        "geo-operations"
      );
      expect(canAccessSection(role, "geo-operations")).toBe(true);
    }

    const blockedRoles: CommandCenterRole[] = [
      "support",
      "finance",
      "marketing",
      "engineering",
    ];

    for (const role of blockedRoles) {
      expect(navItemsForRole(role).map((item) => item.id)).not.toContain(
        "geo-operations"
      );
      expect(canAccessSection(role, "geo-operations")).toBe(false);
    }
  });

  it("allows all roles into shared search but rejects unknown sections", () => {
    const roles: CommandCenterRole[] = [
      "support",
      "finance",
      "compliance",
      "marketing",
      "operations",
      "executive",
      "engineering",
    ];

    for (const role of roles) {
      expect(canAccessSection(role, "search")).toBe(true);
      expect(
        canAccessSection(role, "missing-section" as CommandCenterSectionId)
      ).toBe(false);
    }
  });

  it("resolves admin roles from the normalized environment map at module load", async () => {
    vi.stubEnv(
      "COMMAND_CENTER_ROLE_MAP",
      JSON.stringify({
        " FinanceLead@SquareBoards.test ": "finance",
        "support@squareboards.test": "support",
        "intruder@squareboards.test": "owner",
      })
    );

    const { resolveCommandCenterRole } = await import("./roles");

    expect(resolveCommandCenterRole("financelead@squareboards.test")).toBe(
      "finance"
    );
    expect(resolveCommandCenterRole(" SUPPORT@SQUAREBOARDS.TEST ")).toBe(
      "support"
    );
    expect(resolveCommandCenterRole("intruder@squareboards.test")).toBe(
      DEFAULT_COMMAND_CENTER_ROLE
    );
    expect(resolveCommandCenterRole(null)).toBe(DEFAULT_COMMAND_CENTER_ROLE);
  });
});
