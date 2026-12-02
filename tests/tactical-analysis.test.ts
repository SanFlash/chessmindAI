import { describe, expect, it } from "vitest";
import { detectTactics } from "../extension/src/services/tactical-analysis";

describe("tactical motif candidates", () => {
  it("finds a knight fork candidate attacking king and queen", () => {
    const findings = detectTactics("8/5k2/3N4/5q2/8/8/8/K7 w - - 0 1");
    expect(findings.some((item) => item.motif === "fork-candidate" && item.attacker === "d6" && item.targets.includes("f7") && item.targets.includes("f5"))).toBe(true);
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

  it("detects a double check on the side-to-move king", () => {
    const findings = detectTactics("3rr2k/8/8/8/1b6/8/8/4K3 w - - 0 1");
    expect(findings.some((item) => item.motif === "double-check" && item.targets.includes("e1"))).toBe(true);
  });

  it("detects a sole defender overloaded across two attacked pieces", () => {
    const findings = detectTactics("3rr2k/8/8/3R4/8/2N5/4B3/K7 w - - 0 1");
    expect(findings.some((item) => item.motif === "overloaded-defender" && item.attacker === "c3" && item.targets.includes("d5") && item.targets.includes("e2"))).toBe(true);
  });

  it("detects a removable sole defender under attack", () => {
    const findings = detectTactics("4r2k/6b1/8/8/4Q3/2N5/8/K7 w - - 0 1");
    expect(findings.some((item) => item.motif === "removal-of-defender-candidate" && item.targets.includes("c3") && item.targets.includes("e4"))).toBe(true);
  });

  it("distinguishes a clearance candidate when the last move vacates a slider ray", () => {
    const before = "4k3/8/8/8/8/8/4B3/4R2K w - - 0 1";
    const after = "4k3/8/8/8/8/3B4/8/4R2K b - - 1 1";
    const findings = detectTactics(after, before);
    expect(findings.some((item) => item.motif === "clearance-candidate" && item.targets.includes("e2") && item.targets.includes("e8"))).toBe(true);
  });

});