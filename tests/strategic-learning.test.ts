import { describe, expect, it } from "vitest";
import {
  appendStrategicDecisions, buildStrategicLearningReport, decisionsFromComparison,
  MAX_STRATEGIC_DECISIONS, type StrategicDecisionRecord
} from "../extension/src/services/strategic-learning";
import type { StrategicComparisonReport } from "../extension/src/services/strategic-comparison";

const base: StrategicDecisionRecord = {
  id: "one", recordedAt: "2026-12-02T10:00:00.000Z",
  rootFen: "4k3/8/8/8/8/8/8/4K3 w - - 0 1", sideToMove: "w",
  moveUci: "e2e4", moveSan: "e4", category: "pawn-break",
  reason: "Test candidate", rootScore: { kind: "cp", value: 0 },
  candidateScore: { kind: "cp", value: -45 }, moverDeltaCp: -45,
  verdict: "unfavorable", depth: 8
};

describe("Phase 25 strategic learning", () => {
  it("converts only comparison rows into timestamped local decision records", () => {
    const report: StrategicComparisonReport = {
      rootScore: { kind: "cp", value: 10 },
      comparisons: [{
        candidate: { uci: "e2e4", san: "e4", category: "pawn-break", reason: "Break" },
        score: { kind: "cp", value: -15 }, moverDeltaCp: -25, verdict: "stable"
      }],
      depth: 9, caveat: "Limited depth"
    };
    const records = decisionsFromComparison(base.rootFen, report, "2026-12-02T11:00:00.000Z");
    expect(records).toHaveLength(1);
    expect(records[0].sideToMove).toBe("w");
    expect(records[0].moverDeltaCp).toBe(-25);
    expect(records[0].recordedAt).toBe("2026-12-02T11:00:00.000Z");
  });

  it("deduplicates IDs and caps history", () => {
    expect(appendStrategicDecisions([base], [base])).toHaveLength(1);
    const many = Array.from({ length: MAX_STRATEGIC_DECISIONS + 5 }, (_, index) => ({ ...base, id: String(index) }));
    const bounded = appendStrategicDecisions([], many);
    expect(bounded).toHaveLength(MAX_STRATEGIC_DECISIONS);
    expect(bounded[0].id).toBe("5");
  });

  it("builds category summaries and recommends only repeated adverse shifts", () => {
    const second = { ...base, id: "two", moveUci: "d2d4" };
    const report = buildStrategicLearningReport([base, second, { ...base, id: "three", category: "rook-invasion" }]);
    const pawnBreak = report.categories.find(item => item.category === "pawn-break")!;
    expect(pawnBreak.unfavorable).toBe(2);
    expect(pawnBreak.averageMoverDeltaCp).toBe(-45);
    expect(report.recommendations[0].id).toBe("review-pawn-break");
  });

  it("does not treat mate or unavailable rows as centipawn values", () => {
    const report = buildStrategicLearningReport([
      { ...base, verdict: "mate-signal", moverDeltaCp: null },
      { ...base, id: "missing", verdict: "unavailable", moverDeltaCp: null }
    ]);
    expect(report.categories[0].averageMoverDeltaCp).toBeNull();
    expect(report.categories[0].mateSignals).toBe(1);
    expect(report.categories[0].unavailable).toBe(1);
  });
});
