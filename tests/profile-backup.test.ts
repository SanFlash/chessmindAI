import { describe, expect, it } from "vitest";
import { createProfileBackup, parseProfileBackup } from "../extension/src/services/profile-backup";

describe("profile backup", () => {
  it("exports only allowlisted application storage keys", () => {
    const backup = createProfileBackup({ "chessmind.training-reviews.v1": [], "private.token": "do-not-export" }, "2026-12-03T00:00:00.000Z");
    expect(Object.keys(backup.data)).toEqual(["chessmind.training-reviews.v1"]);
  });
  it("rejects invalid schemas and versions", () => {
    expect(() => parseProfileBackup({ schema: "other", version: 1, data: {} })).toThrow();
    expect(() => parseProfileBackup({ schema: "chessmind-profile", version: 99, data: {} })).toThrow();
  });
  it("drops unknown keys during import", () => {
    const parsed = parseProfileBackup({ schema: "chessmind-profile", version: 1, data: { "chessmind.coach-progress.v1": {}, "private.token": "x" } });
    expect(Object.keys(parsed.data)).toEqual(["chessmind.coach-progress.v1"]);
  });
});
