import { describe, expect, it } from "vitest";
import { detectTactics } from "../extension/src/services/tactical-analysis";

describe("tactical motif candidates", () => {
  it("finds a knight fork candidate attacking king and queen", () => {
    const findings = detectTactics("4k3/8/8/5q2/8/4N3/8/4K3 w - - 0 1");
    expect(findings.some((item) => item.motif === "fork-candidate" && item.attacker === "e3" && item.targets.includes("e8") && item.targets.includes("f5"))).toBe(true);
  });

  it("finds an absolute rook pin on a king line", () => {
    const findings = detectTactics("4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1");
    expect(findings.some((item) => item.motif === "pin" && item.attacker === "e8" && item.targets.includes("e2") && item.targets.includes("e1"))).toBe(true);
  });

  it("finds a skewer candidate with the king behind a queen", () => {
    const findings = detectTactics("4k3/8/8/8/8/8/4q3/4R1K1 w - - 0 1");
    expect(findings.some((item) => item.motif === "skewer-candidate" && item.attacker === "e1" && item.targets.includes("e2") && item.targets.includes("e8"))).toBe(true);
  });

  it("finds a piece attacked and undefended", () => {
    const findings = detectTactics("4k3/8/8/8/8/8/4q3/4R1K1 w - - 0 1");
    expect(findings.some((item) => item.motif === "loose-piece" && item.targets.includes("e1"))).toBe(true);
  });

  it("only reports a discovered attack when the previous position is supplied", () => {
    const before = "4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1";
    const after = "4k3/8/8/8/8/8/8/4R1K1 b - - 1 1";
    const findings = detectTactics(after, before);
    expect(findings.some((item) => item.motif === "discovered-attack" && item.attacker === "e1" && item.targets.includes("e8"))).toBe(true);
  });
});
