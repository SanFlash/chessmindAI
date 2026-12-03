import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Activity, ArrowDownUp, Download, RotateCcw, Upload, ShieldCheck, BrainCircuit } from "lucide-react";
import { ChessBoard } from "./components/ChessBoard";
import { loadAnalysis, saveAnalysis, loadOpponentCorpus, saveOpponentCorpus, loadTrainingReviews, saveTrainingReviews, loadCoachProgress, saveCoachProgress, loadOpeningPracticeProgress, saveOpeningPracticeProgress, loadOpeningReviews, saveOpeningReviews, loadTrainingSchedule, saveTrainingSchedule, loadStrategicDecisions, saveStrategicDecisions, loadStrategicTrainingProgress, saveStrategicTrainingProgress } from "./services/storage";
import { StockfishEngine } from "./services/stockfish";
import type { UciInfo, UciScore } from "./services/uci";
import { formatWhiteScore, scoreFromWhitePerspective } from "./services/evaluation";
import { classifyMove, type MoveReview } from "./services/game-review";
import { buildGameReviewReport } from "./services/game-review-report";
import { buildGameCommentary } from "./services/game-commentary";
import { buildPerformanceAnalytics } from "./services/performance-analytics";
import { createProfileBackup, parseProfileBackup, PROFILE_STORAGE_KEYS } from "./services/profile-backup";
import { getLocalValues, setLocalValues, getStorageDiagnostics, requestPersistentStorage } from "./services/local-db";
import { getPreferenceSyncStatus, loadUserPreferences, saveUserPreferences, setPreferenceSyncEnabled, subscribeToPreferenceSync } from "./services/preferences";
import { detectTactics } from "./services/tactical-analysis";
import { analyzeEndgame } from "./services/endgame-intelligence";
import { analyzeStrategicPosition } from "./services/strategic-intelligence";
import { analyzePositionalDetails } from "./services/positional-details";
import { analyzeStrategicPlanning } from "./services/strategic-planning";
import { collectStrategicCandidates, compareStrategicCandidates, type StrategicComparisonReport } from "./services/strategic-comparison";
import { appendStrategicDecisions, buildStrategicLearningReport, decisionsFromComparison, type StrategicDecisionRecord } from "./services/strategic-learning";
import { buildStrategicExercises, EMPTY_STRATEGIC_TRAINING_PROGRESS, recordStrategicTrainingAttempt, summarizeStrategicTrainingProgress, type StrategicTrainingExercise, type StrategicTrainingProgress } from "./services/strategic-training";
import { probeSyzygyTablebase, TablebaseProbeError, type TablebaseResult } from "./services/syzygy-tablebase";
import { buildVariationLines } from "./services/variation-explorer";
import { explainPrincipalVariation, type ExplanationLanguage } from "./services/chess-explanations";
import { parsePgnCorpus, predictObservedResponses, evaluateObservedResponseModel, type OpponentGame, type OpponentReport, type ResponsePrediction, type ResponseBacktest } from "./services/opponent-intelligence";
import { buildTrainingPlan, type TrainingPerspective, type TrainingReviewRecord, type TrainingReviewMove, type TrainingExercise } from "./services/training-intelligence";
import { buildAdaptiveCoachReport } from "./services/adaptive-coach";
import { buildOpeningInsights, type OpeningLine } from "./services/opening-intelligence";
import { reviewOpeningMove, type OpeningMoveEngineReview } from "./services/opening-preparation";
import { buildOpeningPerformanceReport, type OpeningReviewRecord } from "./services/opening-performance";
import { buildTrainingSchedule, EMPTY_TRAINING_SCHEDULE, recordScheduledAttempt, type TrainingScheduleProgress } from "./services/training-scheduler";
import { EMPTY_OPENING_PRACTICE_PROGRESS, recordOpeningRecallAttempt, type OpeningPracticeProgress, type OpeningRecallDrill } from "./services/opening-practice";
import { EMPTY_COACH_PROGRESS, explainReviewedDecision, puzzleDifficulty, recordPuzzleAttempt, selectAdaptiveExercise, type CoachProgress } from "./services/chess-coach";
import "./styles.css";

type Mode = "study" | "post-game";
type EngineState = "idle" | "loading" | "analyzing" | "complete" | "error";
type ReviewState = "idle" | "running" | "complete" | "cancelled" | "error";

function scoreText(info: UciInfo | undefined, fen: string): string {
  return formatWhiteScore(info?.score, fen);
}

function pvToSan(fen: string, pv: string[]): string {
  const position = new Chess(fen);
  const san: string[] = [];
  for (const uci of pv) {
    try {
      const move = position.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      san.push(move.san);
    } catch { break; }
  }
  return san.join(" ");
}

export default function App({ compact = false }: { compact?: boolean }) {
  const [game, setGame] = useState(() => new Chess());
  const [fenInput, setFenInput] = useState("");
  const [pgnInput, setPgnInput] = useState("");
  const [notice, setNotice] = useState("Ready for analysis");
  const [flipped, setFlipped] = useState(false);
  const [mode, setMode] = useState<Mode>("study");
  const [showImport, setShowImport] = useState(false);
  const [profileBackupMessage, setProfileBackupMessage] = useState("");
  const [revision, setRevision] = useState(0);
  const [engineState, setEngineState] = useState<EngineState>("idle");
  const [engineLines, setEngineLines] = useState<Record<number, UciInfo>>({});
  const [engineBestMove, setEngineBestMove] = useState("—");
  const [engineError, setEngineError] = useState("");
  const [strategicComparisonState, setStrategicComparisonState] = useState<"idle" | "running" | "complete" | "error">("idle");
  const [strategicComparisonReport, setStrategicComparisonReport] = useState<StrategicComparisonReport | null>(null);
  const [strategicComparisonError, setStrategicComparisonError] = useState("");
  const [strategicDecisions, setStrategicDecisions] = useState<StrategicDecisionRecord[]>([]);
  const [strategicSaveMessage, setStrategicSaveMessage] = useState("");
  const [strategicTrainingProgress, setStrategicTrainingProgress] = useState<StrategicTrainingProgress>(EMPTY_STRATEGIC_TRAINING_PROGRESS);
  const [strategicTrainingIndex, setStrategicTrainingIndex] = useState(0);
  const [strategicTrainingSelected, setStrategicTrainingSelected] = useState("");
  const [strategicTrainingFeedback, setStrategicTrainingFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [selectedVariationRank, setSelectedVariationRank] = useState(1);
  const [explanationLanguage, setExplanationLanguage] = useState<ExplanationLanguage>("en");
  const [tablebaseState, setTablebaseState] = useState<"idle" | "loading" | "complete" | "error">("idle");
  const [tablebaseResult, setTablebaseResult] = useState<TablebaseResult | null>(null);
  const [tablebaseError, setTablebaseError] = useState("");
  const [depth, setDepth] = useState(15);
  const [multiPv, setMultiPv] = useState(3);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [preferenceSyncAvailable, setPreferenceSyncAvailable] = useState(false);
  const [preferenceSyncEnabled, setPreferenceSyncEnabledState] = useState(false);
  const [reviewState, setReviewState] = useState<ReviewState>("idle");
  const [reviewRows, setReviewRows] = useState<MoveReview[]>([]);
  const [reviewProgress, setReviewProgress] = useState(0);
  const [trainingReviews, setTrainingReviews] = useState<TrainingReviewRecord[]>([]);
  const [trainingPerspective, setTrainingPerspective] = useState<TrainingPerspective>("both");
  const [trainingScheduleProgress, setTrainingScheduleProgress] = useState<TrainingScheduleProgress>(EMPTY_TRAINING_SCHEDULE);
  const [revealedExercises, setRevealedExercises] = useState<string[]>([]);
  const [coachProgress, setCoachProgress] = useState<CoachProgress>(EMPTY_COACH_PROGRESS);
  const [activePuzzle, setActivePuzzle] = useState<TrainingExercise | null>(null);
  const [puzzleStatus, setPuzzleStatus] = useState<"idle" | "active" | "solved">("idle");
  const [puzzleFeedback, setPuzzleFeedback] = useState("");
  const [puzzlePly, setPuzzlePly] = useState(0);
  const [opponentPgn, setOpponentPgn] = useState("");
  const [opponentReports, setOpponentReports] = useState<OpponentReport[]>([]);
  const [opponentGames, setOpponentGames] = useState<OpponentGame[]>([]);
  const [responsePrediction, setResponsePrediction] = useState<ResponsePrediction | null>(null);
  const [responseBacktest, setResponseBacktest] = useState<ResponseBacktest | null>(null);
  const [opponentSkipped, setOpponentSkipped] = useState(0);
  const [selectedOpponent, setSelectedOpponent] = useState("");
  const [revealedOpeningDrills, setRevealedOpeningDrills] = useState<string[]>([]);
  const [openingPracticeProgress, setOpeningPracticeProgress] = useState<OpeningPracticeProgress>(EMPTY_OPENING_PRACTICE_PROGRESS);
  const [openingRecallAnswers, setOpeningRecallAnswers] = useState<Record<string, string>>({});
  const [openingRecallFeedback, setOpeningRecallFeedback] = useState<Record<string, string>>({});
  const [openingReviewLineId, setOpeningReviewLineId] = useState("");
  const [openingReviewRows, setOpeningReviewRows] = useState<OpeningMoveEngineReview[]>([]);
  const [openingReviewProgress, setOpeningReviewProgress] = useState(0);
  const [openingReviewRunning, setOpeningReviewRunning] = useState(false);
  const [openingReviewHistory, setOpeningReviewHistory] = useState<OpeningReviewRecord[]>([]);
  const openingReviewRequestRef = useRef(0);
  const strategicComparisonRequestRef = useRef(0);
  const strategicComparisonRunningRef = useRef(false);
  const tablebaseRequestRef = useRef(0);
  const currentFenRef = useRef(game.fen());
  currentFenRef.current = game.fen();
  const reviewRequestRef = useRef(0);
  const engineRef = useRef<StockfishEngine | null>(null);
  const analysisFenRef = useRef(game.fen());
  const analysisRequestRef = useRef(0);
  const cancelledAnalysisRef = useRef(false);

  const refresh = useCallback((next: Chess) => {
    setGame(next);
    setRevision((value) => value + 1);
    setNotice(next.isCheckmate() ? "Checkmate" : next.isDraw() ? "Draw position" : next.isCheck() ? "Check" : "Position updated");
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([loadUserPreferences().catch(() => null), getPreferenceSyncStatus()]).then(([preferences, sync]) => {
      if (!active) return;
      if (preferences) {
        setDepth(preferences.depth);
        setMultiPv(preferences.multiPv);
        setExplanationLanguage(preferences.explanationLanguage);
      }
      setPreferenceSyncAvailable(sync.available);
      setPreferenceSyncEnabledState(sync.enabled);
      setPreferencesLoaded(true);
    }).catch(() => { if (active) setPreferencesLoaded(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!preferencesLoaded || !preferenceSyncEnabled) return;
    return subscribeToPreferenceSync((preferences) => {
      setDepth(preferences.depth);
      setMultiPv(preferences.multiPv);
      setExplanationLanguage(preferences.explanationLanguage);
    });
  }, [preferencesLoaded, preferenceSyncEnabled]);

  useEffect(() => {
    if (!preferencesLoaded) return;
    const timer = window.setTimeout(() => {
      void saveUserPreferences({ depth, multiPv, explanationLanguage }, preferenceSyncEnabled)
        .catch((error) => setProfileBackupMessage(error instanceof Error ? error.message : "Could not save preferences."));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [depth, multiPv, explanationLanguage, preferenceSyncEnabled, preferencesLoaded]);

  useEffect(() => {
    void requestPersistentStorage();
    void getStorageDiagnostics().then((diagnostics) => {
      if (diagnostics.primary === "indexeddb") {
        setNotice(diagnostics.persistent ? "Ready · local database protected" : "Ready · local database active");
      }
    }).catch(() => setNotice("Local database initialization failed"));
  }, []);

  useEffect(() => {
    const workerUrl = typeof chrome !== "undefined" && chrome.runtime?.getURL
      ? chrome.runtime.getURL("engine/stockfish-19-lite-single.js")
      : new URL("/engine/stockfish-19-lite-single.js", window.location.origin).toString();
    engineRef.current = new StockfishEngine(workerUrl);
    return () => { engineRef.current?.dispose(); engineRef.current = null; };
  }, []);

  useEffect(() => {
    strategicComparisonRequestRef.current += 1;
    if (strategicComparisonRunningRef.current) {
      strategicComparisonRunningRef.current = false;
      engineRef.current?.stop().catch(() => undefined);
      setStrategicComparisonState("idle");
    }
    setStrategicComparisonReport(null);
    setStrategicComparisonError("");
    tablebaseRequestRef.current += 1;
    setTablebaseState("idle");
    setTablebaseResult(null);
    setTablebaseError("");
    reviewRequestRef.current += 1;
    if (reviewState === "running") {
      engineRef.current?.stop().catch(() => undefined);
      setReviewState("cancelled");
    }
    analysisRequestRef.current += 1;
    if (engineState === "analyzing" || engineState === "loading") {
      cancelledAnalysisRef.current = true;
      engineRef.current?.stop().catch(() => undefined);
    }
    setEngineState("idle");
    setEngineLines({});
    setEngineBestMove("—");
  }, [game.fen()]);

  useEffect(() => {
    let active = true;
    loadStrategicDecisions().then((saved) => { if (active) setStrategicDecisions(saved); }).catch(() => undefined);
    loadStrategicTrainingProgress().then((saved) => { if (active) setStrategicTrainingProgress(saved); }).catch(() => undefined);
    loadOpponentCorpus().then((saved) => { if (active && saved) setOpponentPgn(saved); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    loadTrainingReviews().then((saved) => { if (active) setTrainingReviews(saved); }).catch(() => undefined);
    loadTrainingSchedule().then((saved) => { if (active) setTrainingScheduleProgress(saved); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    loadCoachProgress().then((saved) => { if (active && saved) setCoachProgress(saved); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    loadOpeningPracticeProgress().then((saved) => { if (active && saved) setOpeningPracticeProgress(saved); }).catch(() => undefined);
    loadOpeningReviews().then((saved) => { if (active) setOpeningReviewHistory(saved); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    loadAnalysis().then((saved) => {
      if (!active || !saved) return;
      try {
        const restored = new Chess(saved.fen);
        if (saved.pgn) restored.loadPgn(saved.pgn);
        setGame(restored);
        setNotice("Restored your previous local study");
      } catch {
        setNotice("Saved position could not be restored; starting a new study");
      }
    }).catch(() => setNotice("Local storage unavailable"));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      saveAnalysis({ fen: game.fen(), pgn: game.pgn(), updatedAt: new Date().toISOString() })
        .catch(() => setNotice("Could not save this position locally"));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [game, revision]);

  const history = useMemo(() => game.history(), [game, revision]);
  const variationLines = useMemo(() => buildVariationLines(analysisFenRef.current, engineLines), [engineLines]);
  const selectedVariation = variationLines.find((line) => line.rank === selectedVariationRank) ?? variationLines[0];
  const moveExplanation = useMemo(() => selectedVariation?.legal
    ? explainPrincipalVariation({ fen: analysisFenRef.current, pv: selectedVariation.uci, rank: selectedVariation.rank, depth: selectedVariation.depth, language: explanationLanguage, score: engineLines[selectedVariation.rank]?.score })
    : null, [selectedVariation, explanationLanguage, engineLines]);
  const endgameReport = useMemo(() => analyzeEndgame(game.fen()), [game, revision]);
  const strategicReport = useMemo(() => analyzeStrategicPosition(game.fen()), [game, revision]);
  const positionalDetails = useMemo(() => analyzePositionalDetails(game.fen()), [game, revision]);
  const strategicPlanning = useMemo(() => analyzeStrategicPlanning(game.fen()), [game, revision]);
  const probeCurrentTablebase = useCallback(async () => {
    const fen = game.fen();
    const requestId = ++tablebaseRequestRef.current;
    setTablebaseState("loading"); setTablebaseError(""); setTablebaseResult(null);
    try {
      const result = await probeSyzygyTablebase(fen);
      if (requestId !== tablebaseRequestRef.current || currentFenRef.current !== fen) return;
      setTablebaseResult(result); setTablebaseState("complete");
    } catch (error) {
      if (requestId !== tablebaseRequestRef.current || currentFenRef.current !== fen) return;
      setTablebaseError(error instanceof TablebaseProbeError ? error.message : "Tablebase lookup failed.");
      setTablebaseState("error");
    }
  }, [game]);
  const tacticalFindings = useMemo(() => {
    const lastMove = game.history({ verbose: true }).slice(-1)[0];
    return detectTactics(game.fen(), lastMove?.before);
  }, [game, revision]);
  const trainingPlan = useMemo(() => buildTrainingPlan(trainingReviews, trainingPerspective), [trainingReviews, trainingPerspective]);
  const adaptiveCoachReport = useMemo(() => buildAdaptiveCoachReport(trainingReviews), [trainingReviews]);
  const strategicLearningReport = useMemo(() => buildStrategicLearningReport(strategicDecisions), [strategicDecisions]);
  const strategicExercises = useMemo(() => buildStrategicExercises(strategicDecisions), [strategicDecisions]);
  const activeStrategicExercise: StrategicTrainingExercise | undefined = strategicExercises.length ? strategicExercises[strategicTrainingIndex % strategicExercises.length] : undefined;
  const strategicTrainingSummary = useMemo(() => summarizeStrategicTrainingProgress(strategicTrainingProgress), [strategicTrainingProgress]);
  const trainingSchedule = useMemo(() => buildTrainingSchedule(trainingPlan.exercises, trainingScheduleProgress), [trainingPlan.exercises, trainingScheduleProgress]);
  const openingInsights = useMemo(() => buildOpeningInsights(opponentGames, selectedOpponent), [opponentGames, selectedOpponent]);
  const openingPerformance = useMemo(() => buildOpeningPerformanceReport(openingReviewHistory, selectedOpponent), [openingReviewHistory, selectedOpponent]);
  const gameReviewReport = useMemo(() => buildGameReviewReport(reviewRows), [reviewRows]);
  const gameCommentary = useMemo(() => buildGameCommentary(reviewRows), [reviewRows]);
  const performanceAnalytics = useMemo(() => buildPerformanceAnalytics(trainingReviews), [trainingReviews]);
  const movePairs = useMemo(() => {
    const pairs: string[][] = [];
    for (let i = 0; i < history.length; i += 2) pairs.push([history[i], history[i + 1] ?? ""]);
    return pairs;
  }, [history]);

  const makeMove = (from: Square, to: Square) => {
    const next = new Chess(game.fen());
    try {
      const piece = next.get(from);
      const promotion = piece?.type === "p" && (to.endsWith("8") || to.endsWith("1")) ? "q" : undefined;
      const played = next.move({ from, to, promotion });
      if (activePuzzle && puzzleStatus === "active") {
        const line = activePuzzle.engineLineSan?.length ? activePuzzle.engineLineSan : [activePuzzle.engineMoveSan];
        const expectedSan = line[puzzlePly] ?? activePuzzle.engineMoveSan;
        if (played.san !== expectedSan) {
          const today = new Date().toISOString().slice(0, 10);
          const scheduleUpdate = recordScheduledAttempt(trainingScheduleProgress, activePuzzle.id, 1, today);
          setTrainingScheduleProgress(scheduleUpdate);
          saveTrainingSchedule(scheduleUpdate).catch(() => setNotice("Could not save spaced-repetition progress"));
          const updated = recordPuzzleAttempt(coachProgress, puzzleDifficulty(activePuzzle), false, today);
          setCoachProgress(updated);
          saveCoachProgress(updated).catch(() => setNotice("Puzzle result could not be saved locally"));
          setPuzzleFeedback(`Not the recorded engine continuation at step ${Math.floor(puzzlePly / 2) + 1}. Try again; the board position has not changed.`);
          setNotice("Puzzle attempt not matched — try another move");
          return;
        }
        const opponentReply = line[puzzlePly + 1];
        if (opponentReply) {
          try { next.move(opponentReply); }
          catch {
            setActivePuzzle(null);
            setPuzzlePly(0);
            setPuzzleStatus("idle");
            setPuzzleFeedback("The saved engine reply could not be replayed. This drill was closed without changing the board.");
            setNotice("Stored puzzle continuation is invalid");
            return;
          }
        }
        const nextPlayerPly = puzzlePly + 2;
        if (line[nextPlayerPly]) {
          setPuzzlePly(nextPlayerPly);
          setPuzzleFeedback(`Correct. The engine continuation replies ${opponentReply ?? "with no recorded reply"}. Find the next move in the line.`);
          refresh(next);
          setNotice("Correct continuation — find the next move");
          return;
        }
        const today = new Date().toISOString().slice(0, 10);
        const scheduleUpdate = recordScheduledAttempt(trainingScheduleProgress, activePuzzle.id, 5, today);
        setTrainingScheduleProgress(scheduleUpdate);
        saveTrainingSchedule(scheduleUpdate).catch(() => setNotice("Could not save spaced-repetition progress"));
        const updated = recordPuzzleAttempt(coachProgress, puzzleDifficulty(activePuzzle), true, today, activePuzzle.id);
        setCoachProgress(updated);
        saveCoachProgress(updated).catch(() => setNotice("Puzzle result could not be saved locally"));
        setPuzzleStatus("solved");
        setPuzzleFeedback(explainReviewedDecision(activePuzzle.grade, activePuzzle.centipawnLoss, activePuzzle.actualMoveSan, activePuzzle.engineMoveSan) + " Multi-move continuation completed.");
        refresh(next);
        setNotice("Puzzle solved — continuation completed");
        return;
      }
      refresh(next);
    } catch {
      setNotice("Illegal move — position unchanged");
    }
  };

  const reset = () => { if (activePuzzle) { setNotice("Exit the active puzzle before starting a new game"); return; } refresh(new Chess()); setNotice("New study started"); };
  const undo = () => {
    if (activePuzzle) { setNotice("Undo is disabled during an active puzzle"); return; }
    const next = new Chess(game.fen());
    next.undo();
    const moves = game.history({ verbose: true });
    if (moves.length) {
      const replay = new Chess();
      moves.slice(0, -1).forEach((move) => replay.move({ from: move.from, to: move.to, promotion: move.promotion }));
      refresh(replay);
    } else refresh(next);
  };

  const importFen = () => {
    if (activePuzzle) { setNotice("Exit the active puzzle before importing a position"); return; }
    try {
      const next = new Chess(fenInput.trim());
      refresh(next);
      setShowImport(false);
      setNotice("FEN imported successfully");
    } catch {
      setNotice("Invalid FEN. Check the notation and try again.");
    }
  };

  const importPgn = () => {
    if (activePuzzle) { setNotice("Exit the active puzzle before importing a game"); return; }
    try {
      const next = new Chess();
      next.loadPgn(pgnInput);
      refresh(next);
      setShowImport(false);
      setNotice("PGN imported successfully");
    } catch {
      setNotice("Invalid PGN. Check the game notation and try again.");
    }
  };

  const reviewOpeningLine = async (line: OpeningLine) => {
    if (reviewState === "running" || engineState === "analyzing" || engineState === "loading" || openingReviewRunning) {
      setNotice("Finish or stop the current Stockfish analysis before reviewing an opening line");
      return;
    }
    if (!engineRef.current) {
      setNotice("Stockfish engine is not ready");
      return;
    }
    const requestId = ++openingReviewRequestRef.current;
    const replay = new Chess();
    const rows: OpeningMoveEngineReview[] = [];
    setOpeningReviewLineId(line.id);
    setOpeningReviewRows([]);
    setOpeningReviewProgress(0);
    setOpeningReviewRunning(true);
    setNotice("Comparing recorded opening moves with Stockfish…");
    const evaluate = async (fen: string) => {
      let latest: UciInfo | undefined;
      await engineRef.current!.analyze(fen, Math.min(depth, 12), 1, (info) => {
        if (!latest || (info.depth ?? 0) >= (latest.depth ?? 0)) latest = info;
      });
      const bestMoveSan = pvToSan(fen, (latest?.pv ?? []).slice(0, 1)).split(" ")[0] ?? null;
      return { score: scoreFromWhitePerspective(latest?.score, fen) ?? undefined, bestMoveSan };
    };
    try {
      for (let index = 0; index < line.moves.length; index += 1) {
        if (openingReviewRequestRef.current !== requestId) return;
        const fen = replay.fen();
        const color = replay.turn();
        const moveNumber = Number(fen.trim().split(/\s+/)[5] ?? 1);
        const before = await evaluate(fen);
        if (openingReviewRequestRef.current !== requestId) return;
        const actual = replay.move(line.moves[index]);
        const after = await evaluate(replay.fen());
        if (openingReviewRequestRef.current !== requestId) return;
        rows.push(reviewOpeningMove({
          ply: index + 1, moveNumber, color, actualMoveSan: actual.san,
          bestMoveSan: before.bestMoveSan, fen, beforeScore: before.score, afterScore: after.score
        }));
        setOpeningReviewRows([...rows]);
        setOpeningReviewProgress(Math.round(((index + 1) / line.moves.length) * 100));
      }
      if (openingReviewRequestRef.current === requestId) {
        setOpeningReviewRunning(false);
        const record: OpeningReviewRecord = {
          id: `opening-review-${Date.now()}`,
          player: selectedOpponent,
          lineId: line.id,
          label: line.label,
          color: line.color,
          moves: [...line.moves],
          completedAt: new Date().toISOString(),
          depth: Math.min(depth, 12),
          rows: [...rows]
        };
        setOpeningReviewHistory((current) => {
          const next = [...current, record].slice(-100);
          saveOpeningReviews(next).catch(() => setNotice("Opening review completed, but history could not be saved locally"));
          return next;
        });
        setNotice("Opening line engine review complete · improvement history updated");
      }
    } catch (error) {
      if (openingReviewRequestRef.current !== requestId) return;
      setOpeningReviewRunning(false);
      setNotice(error instanceof Error ? error.message : "Opening line engine review failed");
    }
  };

  const cancelOpeningLineReview = async () => {
    openingReviewRequestRef.current += 1;
    await engineRef.current?.stop();
    setOpeningReviewRunning(false);
    setNotice("Opening line engine review cancelled");
  };

  const submitOpeningRecall = (drill: OpeningRecallDrill) => {
    const answer = openingRecallAnswers[drill.id] ?? "";
    const attempt = recordOpeningRecallAttempt(openingPracticeProgress, drill.id, answer, drill.candidates.map((candidate) => candidate.san));
    setOpeningPracticeProgress(attempt.progress);
    saveOpeningPracticeProgress(attempt.progress).catch(() => setNotice("Opening practice result could not be saved locally"));
    setOpeningRecallFeedback((current) => ({ ...current, [drill.id]: attempt.correct ? "Correct — this move appears in the supplied games for this position." : `Not matched. Recorded move(s): ${drill.candidates.map((candidate) => candidate.san).join(", ")}. Try again.` }));
  };

  const analyzeOpponentCorpus = () => {
    const parsed = parsePgnCorpus(opponentPgn);
    setOpponentReports(parsed.reports);
    setOpponentGames(parsed.games);
    setResponsePrediction(null);
    setResponseBacktest(null);
    setRevealedOpeningDrills([]);
    setOpponentSkipped(parsed.skipped);
    setSelectedOpponent(parsed.reports[0]?.player ?? "");
    saveOpponentCorpus(opponentPgn).then(() => setNotice("Opponent corpus analyzed: " + parsed.games.length + " games")).catch(() => setNotice("Analysis complete, but local corpus could not be saved"));
    if (!parsed.games.length) setNotice("No valid PGN games found in the supplied corpus");
  };

  const importOpponentFile = async (file?: File) => {
    if (!file) return;
    try { const content = await file.text(); setOpponentPgn((current) => current ? current.trim() + "\n\n" + content : content); setNotice("Loaded " + file.name + "; run Analyze corpus to build profiles"); }
    catch { setNotice("Could not read the selected PGN file"); }
  };

  const clearOpponentCorpus = () => {
    setOpponentPgn(""); setOpponentReports([]); setOpponentGames([]); setResponsePrediction(null); setResponseBacktest(null); setRevealedOpeningDrills([]); setOpponentSkipped(0); setSelectedOpponent("");
    saveOpponentCorpus("").catch(() => undefined); setNotice("Local opponent corpus cleared");
  };
  const startScheduledPuzzle = () => {
    const selected = trainingSchedule.due[0]?.exercise;
    if (!selected) {
      setPuzzleFeedback(trainingSchedule.upcoming.length
        ? `No positions are due today. Your next revision is scheduled for ${trainingSchedule.upcoming[0].dueDate}.`
        : "No scheduled positions are available. Complete more Stockfish reviews to generate training exercises.");
      return;
    }
    try {
      refresh(new Chess(selected.fen));
      setActivePuzzle(selected);
      setPuzzlePly(0);
      setPuzzleStatus("active");
      setPuzzleFeedback("Spaced-repetition session: solve the stored engine continuation. A completed line schedules the next review.");
      setMode("study");
      setNotice("Scheduled revision loaded");
    } catch {
      setPuzzleFeedback("The scheduled training position could not be loaded.");
    }
  };

  const startAdaptivePuzzle = () => {
    const selected = selectAdaptiveExercise(trainingPlan.exercises, coachProgress, coachProgress.solvedExerciseIds);
    if (!selected) {
      setPuzzleFeedback(trainingPlan.exercises.length ? "You have completed all currently available exercises. Review another game to generate fresh positions." : "Complete a Stockfish game review to generate your first practice positions.");
      setActivePuzzle(null);
      setPuzzleStatus("idle");
      return;
    }
    try {
      refresh(new Chess(selected.fen));
      setActivePuzzle(selected);
      setPuzzlePly(0);
      setPuzzleStatus("active");
      setPuzzleFeedback("Find the first move in the stored engine continuation. The recorded opponent replies will play automatically.");
      setMode("study");
      setNotice("Adaptive puzzle loaded — make your move on the board");
    } catch {
      setPuzzleFeedback("The stored exercise position could not be loaded.");
    }
  };

  const clearCoachProgress = () => {
    setCoachProgress(EMPTY_COACH_PROGRESS);
    saveCoachProgress(EMPTY_COACH_PROGRESS).catch(() => setNotice("Could not reset coach progress"));
    setActivePuzzle(null);
    setPuzzlePly(0);
    setPuzzleStatus("idle");
    setPuzzleFeedback("Coach progress reset. Completed game reviews remain available.");
    setNotice("Coach progress reset");
  };

  const exportProfileBackup = async () => {
    try {
      const data = await getLocalValues(PROFILE_STORAGE_KEYS);
      const backup = createProfileBackup(data);
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `chessmind-profile-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      setProfileBackupMessage(`Backup exported with ${Object.keys(backup.data).length} data section(s).`);
    } catch (error) {
      setProfileBackupMessage(error instanceof Error ? error.message : "Profile backup export failed.");
    }
  };

  const importProfileBackup = async (file?: File) => {
    if (!file) return;
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error("Backup exceeds the 10 MB safety limit.");
      const parsed = parseProfileBackup(JSON.parse(await file.text()));
      if (!window.confirm("Restore this profile backup? Matching local data sections will be overwritten.")) return;
      await setLocalValues(parsed.data);
      setProfileBackupMessage(`Backup restored: ${Object.keys(parsed.data).length} data section(s). Reload the extension to refresh all panels.`);
      setNotice("Profile backup restored");
    } catch (error) {
      setProfileBackupMessage(error instanceof Error ? error.message : "Profile backup could not be restored.");
    }
  };

  const exportPgn = () => {
    const blob = new Blob([game.pgn()], { type: "application/x-chess-pgn" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "chessmind-analysis.pgn";
    link.click();
    URL.revokeObjectURL(url);
  };

  const runAnalysis = async () => {
    if (engineState === "analyzing" || engineState === "loading") {
      analysisRequestRef.current += 1;
      cancelledAnalysisRef.current = true;
      await engineRef.current?.stop();
      setEngineState("complete");
      setNotice("Engine analysis stopped");
      return;
    }
    cancelledAnalysisRef.current = false;
    setEngineState("loading");
    setEngineError("");
    setEngineLines({});
    setEngineBestMove("—");
    const fen = game.fen();
    const requestId = ++analysisRequestRef.current;
    analysisFenRef.current = fen;
    try {
      setNotice("Starting local Stockfish engine…");
      setEngineState("analyzing");
      const best = await engineRef.current!.analyze(fen, depth, multiPv, (info) => {
        if (analysisRequestRef.current === requestId && !cancelledAnalysisRef.current) {
          setEngineLines((current) => ({ ...current, [info.multipv ?? 1]: info }));
        }
      }, (message) => { if (analysisRequestRef.current === requestId) setEngineError(message); });
      if (analysisRequestRef.current !== requestId || cancelledAnalysisRef.current) return;
      setEngineBestMove(pvToSan(fen, [best]).split(" ")[0] || best);
      setEngineState("complete");
      setNotice("Stockfish analysis complete");
    } catch (error) {
      if (analysisRequestRef.current !== requestId) return;
      setEngineState("error");
      setEngineError(error instanceof Error ? error.message : String(error));
      setNotice("Stockfish engine error");
    }
  };

  const saveStrategicComparison = async () => {
    if (!strategicComparisonReport) return;
    try {
      const incoming = decisionsFromComparison(game.fen(), strategicComparisonReport);
      if (!incoming.length) {
        setStrategicSaveMessage("No comparison rows are available to save.");
        return;
      }
      const existingIds = new Set(strategicDecisions.map(item => item.id));
      const addedCount = incoming.filter(item => !existingIds.has(item.id)).length;
      if (addedCount === 0) {
        setStrategicSaveMessage("These comparison rows are already in your learning history.");
        return;
      }
      const updated = appendStrategicDecisions(strategicDecisions, incoming);
      await saveStrategicDecisions(updated);
      setStrategicDecisions(updated);
      setStrategicSaveMessage(`Saved ${addedCount} new strategic decision(s) locally.`);
      setNotice("Strategic decisions saved to local learning history");
    } catch {
      setStrategicSaveMessage("Could not save strategic history. Check local storage availability.");
    }
  };

  const submitStrategicTrainingAnswer = async () => {
    if (!activeStrategicExercise || !strategicTrainingSelected || strategicTrainingFeedback) return;
    const correct = strategicTrainingSelected === activeStrategicExercise.bestMoveUci;
    const updated = recordStrategicTrainingAttempt(
      strategicTrainingProgress,
      activeStrategicExercise.id,
      strategicTrainingSelected,
      correct
    );
    try {
      await saveStrategicTrainingProgress(updated);
      setStrategicTrainingProgress(updated);
    } catch {
      setNotice("Could not persist strategic training progress; this attempt remains unrecorded.");
      return;
    }
    setStrategicTrainingFeedback({
      correct,
      text: correct
        ? "Correct — this was the strongest-scoring option among the saved candidates."
        : `Not the highest-scoring saved candidate. The recorded comparison favored ${activeStrategicExercise.choices.find(item => item.moveUci === activeStrategicExercise.bestMoveUci)?.moveSan ?? activeStrategicExercise.bestMoveUci}.`
    });
  };

  const nextStrategicTrainingExercise = () => {
    if (!strategicExercises.length) return;
    setStrategicTrainingIndex(index => (index + 1) % strategicExercises.length);
    setStrategicTrainingSelected("");
    setStrategicTrainingFeedback(null);
  };

  const loadStrategicExercisePosition = () => {
    if (!activeStrategicExercise) return;
    refresh(new Chess(activeStrategicExercise.rootFen));
    setNotice("Loaded saved strategic training position onto the board");
  };

  const validateStrategicCandidates = async () => {
    if (strategicComparisonState === "running") {
      strategicComparisonRequestRef.current += 1;
      strategicComparisonRunningRef.current = false;
      await engineRef.current?.stop();
      setStrategicComparisonState("idle");
      setNotice("Strategic candidate comparison cancelled");
      return;
    }
    if (reviewState === "running" || engineState === "analyzing" || engineState === "loading" || openingReviewRunning) {
      setNotice("Finish the current Stockfish task before comparing strategic candidates");
      return;
    }
    if (!engineRef.current) {
      setStrategicComparisonState("error");
      setStrategicComparisonError("Stockfish engine is not ready");
      return;
    }
    const fen = game.fen();
    const candidates = collectStrategicCandidates(fen, 5);
    if (!candidates.length) {
      setStrategicComparisonState("error");
      setStrategicComparisonError("No legal strategic candidates were found in this position.");
      return;
    }
    const requestId = ++strategicComparisonRequestRef.current;
    const analysisDepth = Math.min(depth, 10);
    strategicComparisonRunningRef.current = true;
    setStrategicComparisonState("running");
    setStrategicComparisonReport(null);
    setStrategicComparisonError("");
    setNotice("Comparing strategic candidates with Stockfish…");
    const evaluate = async (positionFen: string, requestedDepth: number): Promise<UciScore | undefined> => {
      let latest: UciInfo | undefined;
      await engineRef.current!.analyze(positionFen, requestedDepth, 1, (info) => {
        if (!latest || (info.depth ?? 0) >= (latest.depth ?? 0)) latest = info;
      });
      return latest?.score;
    };
    try {
      const report = await compareStrategicCandidates(fen, candidates, analysisDepth, evaluate);
      if (strategicComparisonRequestRef.current !== requestId || game.fen() !== fen) return;
      setStrategicComparisonReport(report);
      setStrategicComparisonState("complete");
      setNotice("Strategic candidate comparison complete");
    } catch (error) {
      if (strategicComparisonRequestRef.current !== requestId) return;
      setStrategicComparisonState("error");
      setStrategicComparisonError(error instanceof Error ? error.message : String(error));
      setNotice("Strategic candidate comparison failed");
    } finally {
      if (strategicComparisonRequestRef.current === requestId) strategicComparisonRunningRef.current = false;
    }
  };

  const reviewGame = async () => {
    const moves = game.history({ verbose: true });
    if (!moves.length) {
      setNotice("Import or play a game before starting a full review");
      return;
    }
    if (!engineRef.current) {
      setReviewState("error");
      setNotice("Stockfish engine is not ready");
      return;
    }

    const requestId = ++reviewRequestRef.current;
    const sourceFen = game.fen();
    const startingFen = moves[0].before;
    const startingMoveNumber = Number(startingFen.split(/\s+/)[5] ?? 1);
    const replay = new Chess(startingFen);
    const rows: MoveReview[] = [];
    setReviewRows([]);
    setReviewProgress(0);
    setReviewState("running");
    setNotice("Reviewing game with Stockfish…");

    const evaluate = async (fen: string): Promise<{ score: UciScore | undefined; bestMoveSan: string | null; bestLineSan: string[] }> => {
      let latest: UciInfo | undefined;
      await engineRef.current!.analyze(fen, Math.min(depth, 12), 1, (info) => {
        if (!latest || (info.depth ?? 0) >= (latest.depth ?? 0)) latest = info;
      });
      const pvPosition = new Chess(fen);
      const bestLineSan: string[] = [];
      for (const uci of (latest?.pv ?? []).slice(0, 5)) {
        try {
          const move = pvPosition.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
          bestLineSan.push(move.san);
        } catch { break; }
      }
      return {
        score: scoreFromWhitePerspective(latest?.score, fen) ?? undefined,
        bestMoveSan: bestLineSan[0] ?? null,
        bestLineSan
      };
    };

    try {
      let previousEvaluation = await evaluate(replay.fen());
      const trainingRows: TrainingReviewMove[] = [];
      for (let index = 0; index < moves.length; index += 1) {
        if (reviewRequestRef.current !== requestId) return;
        if (game.fen() !== sourceFen) {
          setReviewState("cancelled");
          return;
        }
        const move = moves[index];
        const fenBefore = replay.fen();
        const applied = replay.move({ from: move.from, to: move.to, promotion: move.promotion });
        const nextEvaluation = await evaluate(replay.fen());
        if (reviewRequestRef.current !== requestId) return;

        const moveNumber = startingMoveNumber + Math.floor(index / 2);
        const row = classifyMove({
          ply: index + 1,
          moveNumber,
          color: move.color,
          san: applied.san,
          before: previousEvaluation.score,
          after: nextEvaluation.score,
          captured: Boolean(applied.captured),
          givesCheck: replay.isCheck(),
          isMate: replay.isCheckmate(),
          promotion: Boolean(applied.promotion)
        });
        rows.push(row);
        trainingRows.push({
          ply: index + 1, moveNumber, color: move.color, actualMoveSan: applied.san,
          bestMoveSan: previousEvaluation.bestMoveSan, engineLineSan: previousEvaluation.bestLineSan, fen: fenBefore,
          grade: row.grade, centipawnLoss: row.centipawnLoss
        });
        setReviewRows([...rows]);
        setReviewProgress(Math.round(((index + 1) / moves.length) * 100));
        previousEvaluation = nextEvaluation;
      }
      if (reviewRequestRef.current === requestId) {
        const record: TrainingReviewRecord = {
          id: `review-${Date.now()}`,
          completedAt: new Date().toISOString(),
          totalPlies: trainingRows.length,
          moves: trainingRows
        };
        setTrainingReviews((current) => {
          const next = [...current, record].slice(-25);
          saveTrainingReviews(next).catch(() => setNotice("Review completed, but training history could not be saved locally"));
          return next;
        });
        setRevealedExercises([]);
        setReviewState("complete");
        setNotice("Full-game engine review complete · training insights updated");
      }
    } catch (error) {
      if (reviewRequestRef.current !== requestId) return;
      setReviewState("error");
      setNotice(error instanceof Error ? error.message : "Game review failed");
    }
  };

  const cancelGameReview = async () => {
    reviewRequestRef.current += 1;
    await engineRef.current?.stop();
    setReviewState("cancelled");
    setNotice("Full-game review cancelled");
  };

  const openSidePanel = () => {
    if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
      chrome.windows.getCurrent((windowInfo) => {
        if (windowInfo.id !== undefined) chrome.runtime.sendMessage({ type: "CHESSMIND_OPEN_SIDE_PANEL", windowId: windowInfo.id });
      });
    } else setNotice("Load the unpacked extension in Chrome to open the browser side panel");
  };

  return (
    <main className={compact ? "app compact" : "app"}>
      <header className="topbar">
        <div className="brand-mark">♞</div>
        <div className="brand-copy"><strong>CHESSMIND <span>AI</span></strong><small>CHESS INTELLIGENCE WORKSTATION</small></div>
        <div className="top-actions">
          {compact && <button className="icon-button" title="Open full analysis panel" onClick={openSidePanel}><Activity size={17}/></button>}
          <span className="local-pill"><span/> LOCAL</span>
        </div>
      </header>

      <section className="mode-strip">
        <ShieldCheck size={15}/>
        <span><b>{mode === "study" ? "STUDY MODE" : "POST-GAME REVIEW"}</b> · Standalone analysis</span>
        <select value={mode} onChange={(event) => setMode(event.target.value as Mode)} aria-label="Analysis mode">
          <option value="study">Study</option><option value="post-game">Post-game</option>
        </select>
      </section>

      <div className="workspace">
        <section className="board-column">
          <div className="section-heading"><div><span className="eyebrow">LIVE POSITION</span><h1>Analysis board</h1></div><span className="turn-indicator">{game.turn() === "w" ? "WHITE" : "BLACK"} TO MOVE</span></div>
          {activePuzzle && <div className="puzzle-banner"><div><b>ADAPTIVE PUZZLE · {puzzleDifficulty(activePuzzle).toUpperCase()}</b><span>{puzzleStatus === "solved" ? "SOLVED" : `STEP ${Math.floor(puzzlePly / 2) + 1}`}</span></div><p>{puzzleFeedback}</p><div className="puzzle-banner-actions">{puzzleStatus === "solved" && <button className="small-action" onClick={startAdaptivePuzzle}>Next puzzle</button>}<button className="text-button" onClick={() => { setActivePuzzle(null); setPuzzlePly(0); setPuzzleStatus("idle"); setPuzzleFeedback(""); setNotice("Puzzle mode closed"); }}>Exit puzzle</button></div></div>}
          <div className="board-frame"><ChessBoard game={game} onMove={makeMove} flipped={flipped} lastMove={game.history({ verbose: true }).slice(-1)[0] ?? null}/></div>
          <div className="board-controls">
            <button className="control-button" onClick={undo}><RotateCcw size={15}/> Undo</button>
            <button className="control-button" onClick={() => setFlipped((value) => !value)}><ArrowDownUp size={15}/> Flip</button>
            <button className="control-button" onClick={reset}><RotateCcw size={15}/> New game</button>
            <button className="control-button primary" onClick={exportPgn}><Download size={15}/> Export PGN</button>
          </div>
          <div className="move-history">
            <div className="panel-title">MOVE HISTORY <span>{history.length} PLIES</span></div>
            {movePairs.length ? <div className="moves">{movePairs.map((pair, index) => <div className="move-row" key={index}><span>{index + 1}.</span><b>{pair[0]}</b><b>{pair[1]}</b></div>)}</div> : <p className="muted">Make a move or import a PGN to begin.</p>}
          </div>
        </section>

        <aside className="insight-column">
          <section className="panel position-panel">
            <div className="panel-title"><span>POSITION OVERVIEW</span><span className="live-dot">● READY</span></div>
            <div className="eval-placeholder"><div className="eval-score">{scoreText(engineLines[1], game.fen())}</div><div><b>{engineState === "analyzing" ? "Stockfish calculating…" : engineState === "complete" ? "Stockfish analysis" : engineState === "error" ? "Engine error" : "Stockfish ready to start"}</b><p>{engineError || (engineBestMove !== "—" ? `Best move: ${engineBestMove} · White perspective` : "Local Stockfish WASM · Lite single-threaded build")}</p></div></div>
            <div className="stat-grid"><div><small>MOVE</small><b>{Math.floor(history.length / 2) + 1}</b></div><div><small>TURN</small><b>{game.turn() === "w" ? "White" : "Black"}</b></div><div><small>STATUS</small><b>{game.isCheckmate() ? "Mate" : game.isDraw() ? "Draw" : game.isCheck() ? "Check" : "Active"}</b></div></div>
          </section>

          <section className="panel opponent-panel">
            <div className="panel-title"><span><BrainCircuit size={15}/> OPPONENT INTELLIGENCE</span><span className="tag muted-tag">{opponentReports.length ? opponentReports.length + " PLAYERS" : "LOCAL PGN"}</span></div>
            <h3>Evidence-based player profiles</h3>
            <p className="muted">Import a multi-game PGN export. CHESSMIND extracts results, color split, opening choices and first moves. No psychological claims or move predictions are inferred.</p>
            <div className="opponent-import">
              <label className="small-action file-action">Import PGN file<input type="file" accept=".pgn,.txt,text/plain" onChange={(event) => { void importOpponentFile(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
              <textarea value={opponentPgn} onChange={(event) => setOpponentPgn(event.target.value)} placeholder="Paste one or more PGN games here…" aria-label="Opponent PGN corpus"/>
              <div className="opponent-actions"><button className="small-action" onClick={analyzeOpponentCorpus} disabled={!opponentPgn.trim()}>Analyze corpus</button><button className="text-button" onClick={clearOpponentCorpus} disabled={!opponentPgn && !opponentReports.length}>Clear local data</button></div>
            </div>
            {opponentSkipped > 0 && <p className="muted">{opponentSkipped} malformed game(s) skipped; valid games were retained.</p>}
            {opponentReports.length > 0 ? <>
              <label className="opponent-select-label">PLAYER PROFILE<select value={selectedOpponent} onChange={(event) => setSelectedOpponent(event.target.value)}>{opponentReports.map((report) => <option key={report.player} value={report.player}>{report.player} · {report.games} games</option>)}</select></label>
              {(() => {
                const report = opponentReports.find((item) => item.player === selectedOpponent) ?? opponentReports[0];
                return <div className="opponent-report">
                  <div className="confidence-note">{report.confidenceLabel} · based on {report.games} supplied games. Descriptive statistics only; no predictive claim is made.</div>
                  <div className="opponent-metrics">
                    <span><b>{report.games}</b>Games</span><span><b>{report.scoreRate}%</b>Score rate</span><span><b>{report.averagePlies}</b>Avg. plies</span>
                    <span><b>{report.wins}</b>Wins</span><span><b>{report.draws}</b>Draws</span><span><b>{report.losses}</b>Losses</span>
                  </div>
                  <p className="muted">White: {report.whiteGames} games · Black: {report.blackGames} games · Decisive-game win rate: {report.winRate === null ? "N/A" : report.winRate + "%"}</p>
                  <div className="opponent-subtitle">OPENING REPERTOIRE</div>
                  {report.openings.length ? <div className="opponent-tendencies">{report.openings.map((opening) => <div className="opponent-tendency" key={opening.eco + "-" + opening.name}><span>{opening.eco ?? "—"} · {opening.name}</span><b>{opening.games} · {opening.percentage}%</b></div>)}</div> : <p className="muted">No opening labels found in this corpus.</p>}
                  <div className="opponent-subtitle">MOVE-ORDER REPERTOIRE · FIRST FOUR MOVES</div>
                  <p className="muted">Exact move sequences grouped from the supplied PGNs. These are observed lines, not an independently classified opening book.</p>
                  <div className="opponent-subtitle">PERSONAL OPENING IMPROVEMENT · SAVED ENGINE REVIEWS</div>
                  {openingPerformance.reviews ? <>
                    <div className="opening-performance-summary">
                      <span><b>{openingPerformance.reviews}</b> Reviews</span>
                      <span><b>{openingPerformance.linesReviewed}</b> Lines</span>
                      <span><b>{openingPerformance.ratedMoves}</b> Rated moves</span>
                      <span><b>{openingPerformance.averageLoss === null ? "—" : openingPerformance.averageLoss + " cp"}</b> Avg. loss</span>
                    </div>
                    <div className="opening-performance-grades">
                      {(["best", "good", "inaccuracy", "mistake", "blunder", "unrated"] as const).map((grade) => <span key={grade}><b>{openingPerformance.grades[grade]}</b>{grade}</span>)}
                    </div>
                    {openingPerformance.linePerformance.map((item) => <div className="opening-performance-line" key={item.lineId}>
                      <div><b>{item.label}</b><span>{item.color === "w" ? "AS WHITE" : "AS BLACK"} · {item.reviews} review(s)</span></div>
                      <strong>{item.averageLoss === null ? "—" : item.averageLoss + " cp"}</strong>
                      <small>{item.trend === "improving" ? "↓ Improving" : item.trend === "declining" ? "↑ Higher loss" : item.trend === "stable" ? "→ Stable" : "Not enough repeat reviews"} · {item.criticalMoves} mistake/blunder(s)</small>
                    </div>)}
                    {openingPerformance.weakDecisions.length > 0 && <div className="opening-performance-weak">
                      <b>REPEATED WEAK DECISIONS</b>
                      {openingPerformance.weakDecisions.map((item) => <p key={item.ply + item.played}>{item.moveNumber}{item.color === "w" ? "." : "..."} {item.played} · engine: {item.engineMove ?? "unavailable"} · {item.averageLoss} cp average · {item.occurrences} review(s)</p>)}
                    </div>}
                    <div className="opening-performance-recommendations">
                      {openingPerformance.recommendations.map((recommendation) => <p key={recommendation}>{recommendation}</p>)}
                    </div>
                    <p className="muted">{openingPerformance.note}</p>
                  </> : <p className="muted">No completed Stockfish opening reviews are saved for this player yet. Review a repertoire line to start a personal improvement baseline.</p>}
                  {openingInsights.lines.length ? <div className="opening-line-list">{openingInsights.lines.map((line) => <div className="opening-line-card" key={line.id}>
                    <div className="opening-line-head"><b>{line.label}</b><span>{line.color === "w" ? "AS WHITE" : "AS BLACK"} · {line.games} game(s)</span></div>
                    <p>{line.moves.join(" ")}</p>
                    <div className="opening-line-stats"><span>{line.frequencyPct}% of this color's games</span><span>{line.wins}W · {line.draws}D · {line.losses}L</span><span>{line.scoreRate}% score</span></div>
                    <button className="text-button" disabled={Boolean(activePuzzle)} onClick={() => {
                      try {
                        const next = new Chess();
                        for (const san of line.moves) next.move(san);
                        refresh(next);
                        setMode("study");
                        setNotice("Recorded opening line loaded on the study board");
                      } catch { setNotice("This PGN line cannot be replayed from the standard starting position"); }
                    }}>Load line on board</button>
                    <button className="small-action opening-engine-review-button" disabled={Boolean(activePuzzle) || openingReviewRunning || reviewState === "running" || engineState === "analyzing" || engineState === "loading"} onClick={() => reviewOpeningLine(line)}>Review with Stockfish</button>
                    {openingReviewLineId === line.id && <div className="opening-engine-results">
                      <div className="opening-engine-progress"><span>{openingReviewRunning ? "ENGINE REVIEW RUNNING" : "ENGINE REVIEW RESULTS"}</span><b>{openingReviewProgress}%</b></div>
                      {openingReviewRows.map((row) => <div className="opening-engine-row" key={row.ply}>
                        <span>{row.moveNumber}{row.color === "w" ? "." : "..."} {row.actualMoveSan}</span>
                        <span>Best: {row.bestMoveSan ?? "Unavailable"}</span>
                        <b className={"grade grade-" + row.grade}>{row.grade}</b>
                        <small>{row.centipawnLoss === null ? "Unrated" : row.centipawnLoss + " cp loss"}</small>
                      </div>)}
                      {openingReviewRunning && <button className="text-button" onClick={cancelOpeningLineReview}>Cancel engine review</button>}
                      <p className="muted">Stockfish comparison at depth {Math.min(depth, 12)}. Move grades are approximate evaluation-loss heuristics, not opening-theory verdicts.</p>
                    </div>}
                  </div>)}</div> : <p className="muted">No opening move sequences were found for this player.</p>}
                  <div className="opponent-subtitle">OPENING RECALL DRILLS · MOVE FIVE</div>
                  <p className="muted">Repeated four-move prefixes with the player's recorded fifth move. Enter SAN notation from memory; any move recorded in this repeated position is accepted.</p>
                  <div className="opening-practice-summary">
                    <span><b>{openingPracticeProgress.attempts}</b> Attempts</span>
                    <span><b>{openingPracticeProgress.attempts ? Math.round(openingPracticeProgress.correct / openingPracticeProgress.attempts * 100) : 0}%</b> Recall accuracy</span>
                    <span><b>{openingPracticeProgress.currentStreak}</b> Current streak</span>
                    <span><b>{openingPracticeProgress.bestStreak}</b> Best streak</span>
                  </div>
                  {openingInsights.drills.length ? <div className="opening-drill-list">{openingInsights.drills.map((drill) => <div className="opening-drill-card" key={drill.id}>
                    <div className="opening-line-head"><b>{drill.color === "w" ? "WHITE TO MOVE" : "BLACK TO MOVE"}</b><span>{drill.games} matching games</span></div>
                    <p>{drill.prefix.join(" ")}</p>
                    <div className="opening-practice-entry">
                      <input aria-label="Your fifth move in SAN notation" value={openingRecallAnswers[drill.id] ?? ""} placeholder="Enter your move (e.g. O-O)" onChange={(event) => setOpeningRecallAnswers((current) => ({ ...current, [drill.id]: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") submitOpeningRecall(drill); }} />
                      <button className="small-action" onClick={() => submitOpeningRecall(drill)}>Check move</button>
                    </div>
                    {openingRecallFeedback[drill.id] && <p className="opening-practice-feedback" role="status">{openingRecallFeedback[drill.id]}</p>}
                    <button className="text-button" onClick={() => setRevealedOpeningDrills((current) => current.includes(drill.id) ? current.filter((id) => id !== drill.id) : [...current, drill.id])}>{revealedOpeningDrills.includes(drill.id) ? "Hide answer" : "Reveal recorded fifth move(s)"}</button>
                    {revealedOpeningDrills.includes(drill.id) && <div className="opening-drill-answer">{drill.candidates.map((candidate) => <span key={candidate.san}><b>{candidate.san}</b> · {candidate.games} game(s) · {candidate.percentage}% observed</span>)}</div>}
                  </div>)}</div> : <p className="muted">No repeated fifth-move positions yet. At least two supplied games must share the same first four moves.</p>}
                  <p className="confidence-note">{openingInsights.note}</p>
                  <div className="opponent-subtitle">FIRST-MOVE TENDENCIES</div>
                  <div className="opponent-color-grid">
                    <div><small>AS WHITE</small>{report.firstMoves.white.length ? report.firstMoves.white.map((item) => <span key={item.move}>{item.move} <b>{item.percentage}%</b></span>) : <em>No data</em>}</div>
                    <div><small>AS BLACK</small>{report.firstMoves.black.length ? report.firstMoves.black.map((item) => <span key={item.move}>{item.move} <b>{item.percentage}%</b></span>) : <em>No data</em>}</div>
                  </div>
                  <p className="muted">Game dates: {report.dateRange.from ?? "unknown"} – {report.dateRange.to ?? "unknown"}</p>
                  <div className="opponent-subtitle">POSITION-SPECIFIC RESPONSE HISTORY</div>
                  <p className="muted">Finds moves this player actually made from the exact current position in your imported PGNs. Historical frequencies are not predictions.</p>
                  <button className="small-action" onClick={() => setResponsePrediction(predictObservedResponses(opponentGames, report.player, game.fen()))}>Check current position</button>
                  <div className="opponent-subtitle">OUT-OF-GAME MODEL VALIDATION</div>
                  <p className="muted">Tests whether moves from other games in this corpus can rank the selected player's held-out moves. Each test game is excluded from its own training data.</p>
                  <button className="small-action" onClick={() => setResponseBacktest(evaluateObservedResponseModel(opponentGames, report.player))}>Run validation</button>
                  {responseBacktest && <div className="response-prediction">
                    <div className="response-summary">{responseBacktest.player} · {responseBacktest.evaluatedMoves} / {responseBacktest.totalPlayerMoves} moves evaluated · {responseBacktest.candidatePositions} positions</div>
                    <div className="opponent-metrics">
                      <span><b>{responseBacktest.coveragePct}%</b>Coverage</span><span><b>{responseBacktest.top1AccuracyPct}%</b>Top-1 hit rate</span><span><b>{responseBacktest.top3AccuracyPct}%</b>Top-3 hit rate</span>
                      <span><b>{responseBacktest.meanLogLoss.toFixed(4)}</b>Mean log loss</span><span><b>{responseBacktest.meanBrierScore.toFixed(4)}</b>Mean Brier</span><span><b>{responseBacktest.evaluatedMoves}</b>Scored moves</span>
                    </div>
                    <p className="muted">{responseBacktest.note}</p>
                  </div>}
                  {responsePrediction && <div className="response-prediction">
                    <div className="response-summary">{responsePrediction.observations} matching observation(s) · {responsePrediction.player}</div>
                    <p className="muted">{responsePrediction.message}</p>
                    {responsePrediction.candidates.length ? responsePrediction.candidates.map((candidate) => <div className="opponent-tendency" key={candidate.uci}>
                      <span><b>{candidate.san}</b> · {candidate.games} game(s) · {candidate.sampleSize === "single" ? "single example" : candidate.sampleSize === "limited" ? "limited sample" : "repeated observation"}</span>
                      <b>{candidate.percentage}% observed</b>
                    </div>) : <p className="muted">No move recorded for this player from the current position in the supplied corpus.</p>}
                  </div>}
                </div>;
              })()}
            </> : <div className="empty-state"><Activity size={19}/><b>No opponent corpus analyzed</b><span>Supply PGN exports to generate descriptive player profiles.</span></div>}
            <div className="confidence-note">Profiles are computed only from supplied PGNs and stored locally. Confidence labels describe sample size, not statistical calibration or future performance.</div>
          </section>

          <section className="panel">
            <div className="panel-title"><span>STOCKFISH ANALYSIS</span><span className={`tag ${engineState === "error" ? "danger-tag" : "muted-tag"}`}>{engineState.toUpperCase()}</span></div>
            <div className="engine-controls"><label>Depth<select value={depth} onChange={(event) => setDepth(Number(event.target.value))} disabled={engineState === "analyzing"}><option value={10}>10</option><option value={12}>12</option><option value={15}>15</option><option value={18}>18</option><option value={20}>20</option><option value={22}>22</option></select></label><label>Lines<select value={multiPv} onChange={(event) => setMultiPv(Number(event.target.value))} disabled={engineState === "analyzing"}><option value={1}>1</option><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option><option value={5}>5</option></select></label><button className="small-action analyze-button" onClick={runAnalysis} disabled={reviewState === "running"}>{engineState === "analyzing" ? "Stop analysis" : "Analyze position"}</button></div>
            {Object.keys(engineLines).length ? <div className="candidate-list"><p className="muted">Scores are normalized to White's perspective; mate scores remain mate scores.</p>{engineLines[1] && <div className="confidence-note" aria-label="Engine performance telemetry">ENGINE TELEMETRY · {engineLines[1].nodes?.toLocaleString() ?? "—"} nodes · {engineLines[1].nps?.toLocaleString() ?? "—"} NPS · {(engineLines[1].timeMs ?? 0) / 1000}s search time</div>}{Object.entries(engineLines).sort(([a],[b]) => Number(a)-Number(b)).map(([index, info]) => <div className="candidate" key={index}><div className="candidate-head"><b>#{index}</b><strong>{scoreText(info, analysisFenRef.current)}</strong><span>DEPTH {info.depth ?? "—"}</span></div><div className="candidate-pv">{pvToSan(analysisFenRef.current, info.pv) || "Waiting for principal variation…"}</div></div>)}</div> : <div className="empty-state"><Activity size={22}/><b>{engineState === "error" ? "Engine unavailable" : "Ready for calculation"}</b><span>Run local Stockfish to calculate candidate moves and principal variations.</span></div>}
          </section>

          <section className="panel variation-panel">
            <div className="panel-title"><span>VARIATION EXPLORER</span><span className="tag muted-tag">{variationLines.filter((line) => line.legal).length} LEGAL LINES</span></div>
            <p className="muted">Select a Stockfish principal variation to inspect its legal SAN sequence. Playing the first move branches the current study position.</p>
            {variationLines.length ? <div className="variation-list">
              {variationLines.map((line) => <div className={selectedVariation?.rank === line.rank ? "variation-row selected" : "variation-row"} key={line.rank}>
                <button className="variation-select" onClick={() => setSelectedVariationRank(line.rank)} disabled={!line.legal}>
                  <span>LINE #{line.rank}</span><b>{line.score}</b><small>DEPTH {line.depth ?? "—"}</small>
                </button>
                <p>{line.legal ? line.san.join(" ") : "Engine line contains an illegal or incomplete move sequence."}</p>
                {line.legal && line.firstMove && <button className="small-action variation-play" disabled={Boolean(activePuzzle)} onClick={() => {
                  if (analysisFenRef.current !== game.fen()) { setNotice("Re-run analysis for the current board before applying this line"); return; }
                  const next = new Chess(game.fen());
                  try { next.move(line.firstMove!); refresh(next); setNotice("First move from selected engine line applied"); }
                  catch { setNotice("Variation move is no longer legal in the current position"); }
                }}>Play first move</button>}
              </div>)}
            </div> : <div className="empty-state"><Activity size={19}/><b>No engine variations yet</b><span>Run Stockfish analysis to populate legal candidate branches.</span></div>}
            {selectedVariation?.legal && <div className="confidence-note">Selected line #{selectedVariation.rank}: {selectedVariation.san.length} legal plies · score {selectedVariation.score}. The line is an engine principal variation at the displayed search depth, not a guarantee of best play beyond that horizon.</div>}
          </section>
          <section className="panel explanation-panel">
            <div className="panel-title"><span>AI CHESS EXPLANATION</span><span className="tag muted-tag">ENGINE-GROUNDED</span></div>
            <div className="explanation-toolbar">
              <p className="muted">Understand the selected Stockfish line through verified board facts and its legal continuation.</p>
              <select value={explanationLanguage} onChange={(event) => setExplanationLanguage(event.target.value as ExplanationLanguage)} aria-label="Explanation language">
                <option value="en">English</option><option value="hi">हिन्दी</option>
              </select>
            </div>
            {moveExplanation ? <>
              <div className="explanation-move"><b>{moveExplanation.moveSan}</b><span>LINE #{moveExplanation.rank} · DEPTH {moveExplanation.depth ?? "—"}</span><span>ENGINE SCORE {moveExplanation.engineScore}</span></div>
              <p className="explanation-summary">{moveExplanation.summary}</p>
              {moveExplanation.facts.length ? <div className="explanation-facts">{moveExplanation.facts.map((fact, index) => <div key={fact.kind + index}><span>{fact.kind.toUpperCase()}</span><p>{fact.text}</p></div>)}</div> : <p className="muted">No additional tactical or positional fact was identified by this lightweight explanation layer. Review the continuation and board directly.</p>}
              <div className="opponent-subtitle">SEARCHED CONTINUATION</div>
              <p className="explanation-continuation">{moveExplanation.continuation.join(" ")}</p>
              <p className="explanation-caveat">{moveExplanation.caveat}</p>
            </> : <div className="empty-state"><BrainCircuit size={19}/><b>Explanation not available yet</b><span>Run Stockfish analysis and select a legal principal variation.</span></div>}
          </section>

          <section className="panel review-panel">
            <div className="panel-title"><span>FULL-GAME REVIEW</span><span className={`tag ${reviewState === "error" ? "danger-tag" : "muted-tag"}`}>{reviewState.toUpperCase()}</span></div>
            <p className="muted">Stockfish evaluates the initial position and every resulting position. Move grades are approximate centipawn-loss heuristics, not official ratings.</p>
            <div className="review-actions">
              <button className="small-action" onClick={reviewState === "running" ? cancelGameReview : reviewGame} disabled={engineState === "analyzing" || engineState === "loading" || (history.length === 0 && reviewState !== "running")}>{reviewState === "running" ? "Cancel review" : "Review complete game"}</button>
              {reviewState === "running" && <span className="review-progress">{reviewProgress}%</span>}
            </div>
            {reviewRows.length > 0 && <>
              <div className="review-summary">
                <span><b>{gameReviewReport.qualityScore === null ? "—" : gameReviewReport.qualityScore + "/100"}</b> Heuristic quality</span>
                <span><b>{gameReviewReport.averageCentipawnLoss ?? "—"} cp</b> Average loss</span>
                <span><b>{gameReviewReport.criticalMoments}</b> Critical moments</span>
                <span><b>{gameReviewReport.totalMoves}</b> Moves reviewed</span>
              </div>
              <div className="review-summary">
                <span><b>{gameReviewReport.white.qualityScore ?? "—"}</b> White quality</span>
                <span><b>{gameReviewReport.white.averageCentipawnLoss ?? "—"} cp</b> White avg loss</span>
                <span><b>{gameReviewReport.black.qualityScore ?? "—"}</b> Black quality</span>
                <span><b>{gameReviewReport.black.averageCentipawnLoss ?? "—"} cp</b> Black avg loss</span>
              </div>
              <p className="confidence-note">Quality is a transparent centipawn-loss heuristic, not a FIDE accuracy score or Elo estimate. Largest swing: {gameReviewReport.biggestLosses[0] ? gameReviewReport.biggestLosses[0].moveNumber + (gameReviewReport.biggestLosses[0].color === "w" ? "." : "…") + " " + gameReviewReport.biggestLosses[0].san + " (" + gameReviewReport.biggestLosses[0].centipawnLoss + " cp)" : "not available"}.</p>
            </>}
            {gameCommentary.length > 0 && <div className="review-commentary">
              <div className="opponent-subtitle">MOVE-BY-MOVE COMMENTARY · EVIDENCE GROUNDED</div>
              {gameCommentary.filter((item) => item.severity === "warning" || item.severity === "critical").slice(0, 5).map((item) => <div className="review-row" key={item.ply}>
                <span className="review-move">{item.moveLabel}</span>
                <span className={`grade grade-${item.severity === "critical" ? "blunder" : "mistake"}`}>{item.headline}</span>
                <span className="review-tags">{item.explanation}</span>
              </div>)}
              <p className="confidence-note">Commentary is generated from recorded engine grades, centipawn loss and move tags. It does not infer hidden intentions or claim engine reasoning.</p>
            </div>}
            {reviewRows.length > 0 && <div className="review-list">
              {reviewRows.map((row) => <div className="review-row" key={row.ply}>
                <span className="review-move">{row.moveNumber}{row.color === "w" ? "." : "…"} {row.san}</span>
                <span className={`grade grade-${row.grade}`}>{row.grade}</span>
                <span className="review-loss">{row.centipawnLoss === null ? "—" : `${row.centipawnLoss} cp`}</span>
                <span className="review-tags">{row.tags.join(" · ")}</span>
              </div>)}
            </div>}
            {reviewState === "cancelled" && <p className="muted">Review cancelled because the board position changed.</p>}
          </section>

          <section className="panel training-panel">
            <div className="panel-title"><span><BrainCircuit size={15}/> TRAINING INTELLIGENCE</span><span className="tag muted-tag">{trainingPlan.gamesReviewed} REVIEWS</span></div>
            <div className="training-toolbar">
              <p className="muted">Personalized practice from completed Stockfish reviews. Patterns are descriptive, not an Elo estimate.</p>
              <select value={trainingPerspective} onChange={(event) => setTrainingPerspective(event.target.value as TrainingPerspective)} aria-label="Training perspective">
                <option value="both">Both sides</option><option value="w">My moves as White</option><option value="b">My moves as Black</option>
              </select>
            </div>
            <div className="training-metrics">
              <div><b>{trainingPlan.movesReviewed}</b><small>MOVES REVIEWED</small></div>
              <div><b>{trainingPlan.averageCentipawnLoss === null ? "—" : trainingPlan.averageCentipawnLoss + " cp"}</b><small>AVERAGE LOSS</small></div>
              <div><b>{trainingPlan.grades.blunder}</b><small>BLUNDERS</small></div>
              <div><b>{trainingPlan.grades.mistake}</b><small>MISTAKES</small></div>
            </div>
            <div className="adaptive-coach-panel">
              <div className="opponent-subtitle">PLAYER PERFORMANCE · MULTI-GAME TREND</div>
              <div className="training-metrics">
                <div><b>{performanceAnalytics.games}</b><small>GAMES IN SAMPLE</small></div>
                <div><b>{performanceAnalytics.averageCentipawnLoss ?? "—"} cp</b><small>ALL-GAME AVG LOSS</small></div>
                <div><b>{performanceAnalytics.criticalMoves}</b><small>MISTAKES + BLUNDERS</small></div>
                <div><b>{performanceAnalytics.trend.toUpperCase()}</b><small>RECENT TREND</small></div>
              </div>
              <p className="confidence-note">Sample: {performanceAnalytics.sampleLabel}. Trend compares up to five recent games against the preceding five; a trend is withheld until both windows contain rated moves.</p>
            </div>
            <div className="adaptive-coach-panel">
              <div className="opponent-subtitle">ADAPTIVE COACH · COMBINED TRAINING ROADMAP</div>
              <div className="training-metrics">
                <div><b>{adaptiveCoachReport.sampleConfidence.toUpperCase()}</b><small>DATA CONFIDENCE</small></div>
                <div><b>{adaptiveCoachReport.currentAverageLoss ?? "—"} cp</b><small>RECENT AVG LOSS</small></div>
                <div><b>{adaptiveCoachReport.trend.toUpperCase()}</b><small>RECENT TREND</small></div>
                <div><b>{adaptiveCoachReport.recommendedMinutes} min</b><small>NEXT SESSION</small></div>
              </div>
              <div className="training-recommendation">
                <div><b>Recommended focus: {adaptiveCoachReport.nextFocus.replaceAll("-", " ")}</b><span className="training-priority priority-medium">ADAPTIVE</span></div>
                <p>{adaptiveCoachReport.focusReason}</p>
                <small>{adaptiveCoachReport.gamesReviewed} game(s) · {adaptiveCoachReport.movesReviewed} moves · recent vs previous three-review window</small>
              </div>
              <div className="training-schedule-summary">
                <span><b>{adaptiveCoachReport.gradeRates.blunderPct}%</b> Blunder rate</span>
                <span><b>{adaptiveCoachReport.gradeRates.mistakePct}%</b> Mistake rate</span>
                <span><b>{adaptiveCoachReport.gradeRates.inaccuracyPct}%</b> Inaccuracy rate</span>
              </div>
              {adaptiveCoachReport.weaknesses.map((weakness) => <div className="training-recommendation" key={weakness.phase}>
                <div><b>{weakness.phase.toUpperCase()} weakness</b><span className={`training-priority ${weakness.evidence === "recurring" ? "priority-high" : "priority-medium"}`}>{weakness.evidence.toUpperCase()}</span></div>
                <p>{weakness.criticalMoves} critical move(s) across {weakness.affectedGames} distinct reviewed game(s).</p>
              </div>)}
              <p className="confidence-note">Opening/middlegame/endgame labels use move-number bands as a training proxy, not board-state phase detection. Trend comparisons require enough rated moves in both windows; no rating or win-probability claims are inferred.</p>
            </div>
            <div className="training-schedule-panel">
              <div className="opponent-subtitle">SPACED-REPETITION REVISION QUEUE</div>
              <div className="training-schedule-summary">
                <span><b>{trainingSchedule.due.length}</b> Due now</span>
                <span><b>{trainingSchedule.upcoming.length}</b> Upcoming</span>
                <span><b>{trainingSchedule.completedToday}</b> Reviewed today</span>
              </div>
              <button className="small-action" onClick={startScheduledPuzzle} disabled={!trainingSchedule.due.length || Boolean(activePuzzle)}>Start next due revision</button>
              {trainingSchedule.due.length ? <div className="training-schedule-list">{trainingSchedule.due.slice(0, 3).map((item) => <div key={item.exercise.id}>
                <b>{item.exercise.moveNumber}{item.exercise.color === "w" ? "." : "…"} {item.exercise.phase}</b>
                <span>{item.exercise.grade} · {item.exercise.centipawnLoss} cp loss</span>
                <small>{item.overdueDays ? `${item.overdueDays} day(s) overdue` : "Due today"} · {item.attempts} attempt(s)</small>
              </div>)}</div> : <p className="muted">{trainingSchedule.upcoming.length ? `Next revision due ${trainingSchedule.upcoming[0].dueDate}. Complete it when it becomes due.` : "No scheduled revisions yet. Available exercises will enter today's queue automatically."}</p>}
              <p className="muted">Successful recall schedules 1 day, then 3 days, then an ease-adjusted interval. An incorrect attempt resets the interval to 1 day. This is a local SM-2-inspired heuristic, not a validated learning-science guarantee.</p>
            </div>
            {trainingPlan.recommendations.map((item) => <div className="training-recommendation" key={item.id}>
              <div><b>{item.title}</b><span className={`training-priority priority-${item.priority}`}>{item.priority.toUpperCase()}</span></div>
              <p>{item.detail}</p><small>{item.evidenceCount} supporting observation(s)</small>
            </div>)}
            <div className="opponent-subtitle">PRACTICE POSITIONS</div>
            {trainingPlan.exercises.length ? trainingPlan.exercises.map((exercise) => <div className="training-exercise" key={exercise.id}>
              <div className="training-exercise-head"><b>{exercise.moveNumber}{exercise.color === "w" ? "." : "…"} {exercise.phase}</b><span>{exercise.grade} · {exercise.centipawnLoss} cp loss</span></div>
              <p className="muted">Your reviewed move: <b>{exercise.actualMoveSan}</b>. Think through the position before revealing the engine's reference continuation.</p>
              <div className="training-exercise-actions">
                <button className="small-action" onClick={() => { try { refresh(new Chess(exercise.fen)); setMode("study"); setNotice("Training position loaded — find your candidate move"); } catch { setNotice("This saved training position is invalid"); } }}>Load position</button>
                <button className="text-button" onClick={() => setRevealedExercises((current) => current.includes(exercise.id) ? current.filter((id) => id !== exercise.id) : [...current, exercise.id])}>{revealedExercises.includes(exercise.id) ? "Hide answer" : "Reveal engine line"}</button>
              </div>
              {revealedExercises.includes(exercise.id) && <div className="training-answer">Engine PV continuation: <b>{(exercise.engineLineSan?.length ? exercise.engineLineSan : [exercise.engineMoveSan]).join(" ")}</b><span>Finite-depth reference line at the review depth; other strong continuations may exist.</span></div>}
            </div>) : <p className="muted">No qualifying exercise positions yet. Complete a full-game review with at least one non-best move and an available engine principal variation.</p>}
            <div className="coach-panel">
              <div className="panel-title"><span>ADAPTIVE CHESS COACH</span><span className="tag muted-tag">{coachProgress.streak} DAY STREAK</span></div>
              <div className="coach-score-grid">
                <div><b>{coachProgress.solved}</b><small>SOLVED</small></div>
                <div><b>{coachProgress.attempted}</b><small>ATTEMPTS</small></div>
                <div><b>{coachProgress.attempted ? Math.round(coachProgress.solved / coachProgress.attempted * 100) : 0}%</b><small>HIT RATE</small></div>
              </div>
              <p className="muted">Difficulty adapts from solved-exercise milestones. It is a practice progression, not an Elo rating.</p>
              <button className="small-action coach-start" onClick={startAdaptivePuzzle} disabled={!trainingPlan.exercises.length}>Start adaptive puzzle</button>
              {puzzleFeedback && !activePuzzle && <p className="coach-feedback">{puzzleFeedback}</p>}
              <div className="coach-difficulty">
                {(["easy", "medium", "hard"] as const).map((band) => <span key={band}>{band.toUpperCase()} <b>{coachProgress.byDifficulty[band].solved}/{coachProgress.byDifficulty[band].attempted}</b></span>)}
              </div>
              <button className="text-button" onClick={clearCoachProgress}>Reset coach progress</button>
            </div>
            <div className="training-footer">
              <span className="muted">Local history keeps the latest 25 completed reviews.</span>
              <button className="text-button" onClick={() => { setTrainingReviews([]); saveTrainingReviews([]).catch(() => setNotice("Could not clear local training history")); setRevealedExercises([]); setNotice("Training history cleared"); }} disabled={!trainingReviews.length}>Clear training history</button>
            </div>
          </section>


          <section className="panel strategic-panel">
            <div className="panel-title"><span>STRATEGIC INTELLIGENCE</span><span className="tag muted-tag">{strategicReport.balance.replaceAll("-", " ").toUpperCase()}</span></div>
            <p className="muted">Local positional descriptors: pawn structure, outposts, files, king shelter and board control. Not an engine evaluation.</p>
            <div className="strategic-columns">
              {([["WHITE", strategicReport.white], ["BLACK", strategicReport.black]] as const).map(([label, side]) => <div className="strategic-side" key={label}>
                <b>{label}</b>
                <span>PAWNS <strong>{side.pawns.doubled.length} doubled · {side.pawns.isolated.length} isolated · {side.pawns.passed.length} passed</strong></span>
                <span>PAWN ISLANDS <strong>{side.pawns.islands}</strong></span>
                <span>OUTPOSTS <strong>{side.outposts.join(", ") || "—"}</strong></span>
                <span>ROOK FILES <strong>{[...side.rooksOnOpenFiles, ...side.rooksOnSemiOpenFiles].join(", ") || "—"}</strong></span>
                <span>KING SHELTER <strong>{side.pawnShield} pawns · pressure {side.kingZonePressure}</strong></span>
                <span>BOARD CONTROL <strong>{side.controlledSquares}/64 squares</strong></span>
              </div>)}
            </div>
            <div className="strategic-findings">{strategicReport.summary.map((item, index) => <p key={index}>{item}</p>)}</div>
            <p className="strategic-caveat">{strategicReport.caveat}</p>
            <div className="positional-detail-block">
              <div className="panel-title"><span>DEEP POSITIONAL DIAGNOSTICS</span><span className="tag muted-tag">PHASE 22</span></div>
              <div className="positional-detail-grid">
                {([["WHITE", positionalDetails.white], ["BLACK", positionalDetails.black]] as const).map(([label, side]) => <div className="positional-detail-side" key={label}>
                  <b>{label}</b>
                  <span>BISHOP PAIR <strong>{side.bishopPair ? "YES" : "NO"}</strong></span>
                  <span>BAD BISHOP CANDIDATES <strong>{side.badBishopCandidates.join(", ") || "—"}</strong></span>
                  <span>CENTRAL SPACE <strong>{side.spaceSquares} squares</strong></span>
                  <span>ADVANCED CENTRAL PAWNS <strong>{side.advancedCentralPawns.join(", ") || "—"}</strong></span>
                  <span>DEFENDED PIECES <strong>{side.defendedPieces.length}</strong></span>
                  <span>KING FILE EXPOSURE <strong>{side.exposedKingFiles.join(", ") || "—"}</strong></span>
                  <span>KING-ZONE PRESSURE <strong>{side.kingZoneAttackers}</strong></span>
                </div>)}
              </div>
              <div className="strategic-findings">{[...positionalDetails.white.notes.map(note => `White: ${note}`), ...positionalDetails.black.notes.map(note => `Black: ${note}`)].map((note, index) => <p key={index}>{note}</p>)}</div>
              <p className="strategic-caveat">{positionalDetails.caveat}</p>
            </div>
            <div className="positional-detail-block strategic-planning-block">
              <div className="panel-title"><span>STRATEGIC PLANNING & STUDY</span><span className="tag muted-tag">PHASE 23</span></div>
              <p className="muted">Rule-based plan candidates from the current legal position. Language follows the explanation selector above.</p>
              <div className="positional-detail-grid">
                {([["WHITE", strategicPlanning.white], ["BLACK", strategicPlanning.black]] as const).map(([label, side]) => <div className="positional-detail-side" key={label}>
                  <b>{label}</b>
                  <span>PAWN BREAKS <strong>{side.pawnBreaks.map(item => item.san).join(", ") || "—"}</strong></span>
                  <span>WEAK PAWN TARGETS <strong>{side.weakPawns.join(", ") || "—"}</strong></span>
                  <span>ROOK INVASIONS <strong>{side.rookInvasions.map(item => item.san).join(", ") || "—"}</strong></span>
                  <span>MINOR PIECES TO REVIEW <strong>{side.improvePieces.map(item => item.square).join(", ") || "—"}</strong></span>
                  <span>KING / QUEEN WING ACTIVITY <strong>{side.kingSideActivity} / {side.queenSideActivity}</strong></span>
                  <div className="planning-prompts">{side.plans.map((plan, index) => <p key={index}>{plan}</p>)}</div>
                  <div className="planning-exercise"><small>STUDY QUESTION</small><p>{explanationLanguage === "hi" ? side.studyPromptHi : side.studyPrompt}</p></div>
                </div>)}
              </div>
              <div className="strategic-validation">
                <div className="validation-toolbar">
                  <div><b>ENGINE VALIDATION</b><span>Compare up to five legal candidates against the root position · depth capped at 10</span></div>
                  <button className="small-action" onClick={validateStrategicCandidates} disabled={strategicComparisonState === "running" ? false : reviewState === "running" || engineState === "analyzing" || engineState === "loading" || openingReviewRunning}>
                    {strategicComparisonState === "running" ? "Cancel comparison" : "Validate candidates"}
                  </button>
                </div>
                {strategicComparisonState === "running" && <p className="strategic-validation-status">Stockfish is evaluating the root position and each candidate in sequence. This may take a little time.</p>}
                {strategicComparisonState === "error" && <p className="strategic-validation-error">{strategicComparisonError}</p>}
                {strategicComparisonState === "complete" && strategicComparisonReport && <>
                  <div className="validation-root"><span>ROOT EVALUATION</span><b>{strategicComparisonReport.rootScore ? strategicComparisonReport.rootScore.kind === "mate" ? `M${strategicComparisonReport.rootScore.value}` : `${strategicComparisonReport.rootScore.value >= 0 ? "+" : ""}${(strategicComparisonReport.rootScore.value / 100).toFixed(2)}` : "—"}</b><small>White perspective · depth {strategicComparisonReport.depth}</small></div>
                  <div className="validation-results">{strategicComparisonReport.comparisons.map((item) => <div className="validation-row" key={item.candidate.uci}>
                    <div><b>{item.candidate.san}</b><span>{item.candidate.category.replaceAll("-", " ")}</span></div>
                    <strong className={item.verdict}>{item.verdict.replaceAll("-", " ").toUpperCase()}</strong>
                    <small>{item.moverDeltaCp === null ? item.verdict === "mate-signal" ? "Mate score changed" : "Score unavailable" : `${item.moverDeltaCp > 0 ? "+" : ""}${(item.moverDeltaCp / 100).toFixed(2)} pawns for mover`}</small>
                  </div>)}</div>
                  <p className="strategic-caveat">{strategicComparisonReport.caveat}</p>
                  <button className="small-action strategic-save-action" onClick={saveStrategicComparison}>Save decisions to learning history</button>
                  {strategicSaveMessage && <p className="strategic-save-message">{strategicSaveMessage}</p>}
                </>}
              </div>
              <div className="strategic-learning-dashboard">
                <div className="panel-title"><span>PERSONAL STRATEGIC LEARNING</span><span className="tag muted-tag">PHASE 25</span></div>
                <p className="muted">{strategicLearningReport.totalDecisions} saved decision(s) · local history · latest 500 retained</p>
                <div className="strategic-learning-grid">{strategicLearningReport.categories.map(item => <div key={item.category}>
                  <b>{item.category.replaceAll("-", " ").toUpperCase()}</b>
                  <span>Saved <strong>{item.attempts}</strong></span>
                  <span>Favorable / stable / adverse <strong>{item.favorable} / {item.stable} / {item.unfavorable}</strong></span>
                  <span>Mean mover delta <strong>{item.averageMoverDeltaCp === null ? "—" : `${item.averageMoverDeltaCp > 0 ? "+" : ""}${(item.averageMoverDeltaCp / 100).toFixed(2)} pawns`}</strong></span>
                </div>)}</div>
                <div className="strategic-learning-recommendations">{strategicLearningReport.recommendations.map(item => <p key={item.id}><b>{item.title}</b><span>{item.detail}</span></p>)}</div>
                {strategicLearningReport.latest.length > 0 && <div className="strategic-learning-latest">
                  <b>LATEST SAVED DECISIONS</b>
                  {strategicLearningReport.latest.map(item => <div key={item.id}><span>{item.moveSan} · {item.category.replaceAll("-", " ")}</span><strong className={item.verdict}>{item.verdict.replaceAll("-", " ")}</strong><small>{new Date(item.recordedAt).toLocaleString()} · depth {item.depth}</small></div>)}
                </div>}
                <p className="strategic-caveat">An adverse engine shift is a study signal, not proof of a mistake or recurring weakness. Scores are bounded-depth comparisons; mate and unavailable scores are excluded from centipawn averages.</p>
              </div>
              <div className="strategic-training-module">
                <div className="panel-title"><span>ADAPTIVE STRATEGIC REPLAY</span><span className="tag muted-tag">PHASE 26</span></div>
                <p className="muted">{strategicExercises.length} replay exercise(s) · {strategicTrainingSummary.attempts} attempts · {strategicTrainingSummary.accuracyPercent}% accuracy · best streak {strategicTrainingSummary.currentStreak}</p>
                {activeStrategicExercise ? <>
                  <div className="strategic-training-prompt">
                    <b>{activeStrategicExercise.sideToMove === "w" ? "WHITE" : "BLACK"} TO MOVE · DEPTH {activeStrategicExercise.depth}</b>
                    <span>From a saved comparison, choose the strongest move among the recorded candidate plans.</span>
                    <small>{activeStrategicExercise.evidenceCount} validated candidates · saved {new Date(activeStrategicExercise.recordedAt).toLocaleDateString()}</small>
                  </div>
                  <div className="strategic-training-choices">{activeStrategicExercise.choices.map(choice => <button
                    key={choice.moveUci}
                    className={`strategic-training-choice ${strategicTrainingSelected === choice.moveUci ? "selected" : ""} ${strategicTrainingFeedback && choice.moveUci === activeStrategicExercise.bestMoveUci ? "answer" : ""}`}
                    onClick={() => setStrategicTrainingSelected(choice.moveUci)}
                    disabled={!!strategicTrainingFeedback}
                  >
                    <b>{choice.moveSan}</b><span>{choice.category.replaceAll("-", " ")}</span>
                  </button>)}</div>
                  {!strategicTrainingFeedback ? <button className="small-action" onClick={submitStrategicTrainingAnswer} disabled={!strategicTrainingSelected}>Check strategic choice</button> : <div className={`strategic-training-feedback ${strategicTrainingFeedback.correct ? "correct" : "incorrect"}`}>
                    <b>{strategicTrainingFeedback.correct ? "CORRECT" : "REVIEW THIS CHOICE"}</b>
                    <span>{strategicTrainingFeedback.text}</span>
                    <small>{activeStrategicExercise.explanation}</small>
                  </div>}
                  <div className="strategic-training-actions">
                    <button className="small-action" onClick={loadStrategicExercisePosition}>Load position on board</button>
                    <button className="small-action" onClick={nextStrategicTrainingExercise}>Next exercise</button>
                  </div>
                </> : <p className="strategic-training-empty">No replay exercises yet. Save a comparison containing at least two legal candidates with numeric centipawn deltas from the same position and depth.</p>}
                <p className="strategic-caveat">These are closed-set replay drills: the answer is best only within the saved candidate set, not a claim about every legal move. Results inherit the original bounded-depth search limitations.</p>
              </div>
              <p className="strategic-caveat">{strategicPlanning.caveat}</p>
            </div>
          </section>
          <section className="panel endgame-panel">
            <div className="panel-title"><span>ENDGAME INTELLIGENCE</span><span className="tag muted-tag">{endgameReport.phase.replaceAll("-", " ").toUpperCase()}</span></div>
            <p className="muted">Material-aware study hints, passed-pawn structure and king geometry. Heuristics only; not engine/tablebase verdicts.</p>
            <div className="endgame-grid">
              <div><small>WHITE MATERIAL</small><b>{endgameReport.material.white.join(" ") || "—"}</b></div>
              <div><small>BLACK MATERIAL</small><b>{endgameReport.material.black.join(" ") || "—"}</b></div>
              <div><small>SIDE TO MOVE</small><b>{endgameReport.sideToMove === "w" ? "WHITE" : "BLACK"}</b></div>
              <div><small>KING OPPOSITION</small><b>{endgameReport.opposition.status.toUpperCase()}</b></div>
            </div>
            {endgameReport.passedPawns.length > 0 && <div className="endgame-pawns">{endgameReport.passedPawns.map(pawn => <div key={pawn.square}><b>{pawn.square}</b><span>{pawn.color === "w" ? "White" : "Black"} passed pawn · {pawn.promotionMoves} advances to promotion · {pawn.pathClear ? "file clear" : "file blocked"}</span></div>)}</div>}
            {endgameReport.notes.map((note, index) => <p className="endgame-note" key={index}>{note}</p>)}
            <div className="endgame-tablebase">
              <div className="tablebase-toolbar"><div><b>SYZYGY TABLEBASE</b><span>Public Lichess tablebase · up to seven pieces</span></div><button className="small-action" onClick={probeCurrentTablebase} disabled={tablebaseState === "loading" || endgameReport.pieceCount > 7 || game.fen().split(" ")[2] !== "-"}>{tablebaseState === "loading" ? "Probing…" : "Probe position"}</button></div>
              {endgameReport.pieceCount > 7 && <span>Unsupported: this position has {endgameReport.pieceCount} pieces; the probe limit is seven.</span>}
              {game.fen().split(" ")[2] !== "-" && <span>Unavailable while castling rights remain.</span>}
              {tablebaseState === "error" && <span className="tablebase-error">{tablebaseError}</span>}
              {tablebaseState === "complete" && tablebaseResult && <div className="tablebase-result">
                <div className="tablebase-outcome"><b>{tablebaseResult.outcome.toUpperCase()}</b><span>{tablebaseResult.category} · {tablebaseResult.dtz === null ? "DTZ unavailable" : `DTZ ${tablebaseResult.dtz}`}{tablebaseResult.preciseDtz !== null ? ` · precise ${tablebaseResult.preciseDtz}` : ""}</span></div>
                {tablebaseResult.checkmate && <span>Checkmate position.</span>}
                {tablebaseResult.stalemate && <span>Stalemate position.</span>}
                {tablebaseResult.moves.length > 0 ? <div className="tablebase-moves"><small>PROVIDER-RANKED LEGAL MOVES</small>{tablebaseResult.moves.slice(0, 5).map((move, index) => <div key={move.uci}><b>{index + 1}. {move.san}</b><span>{move.outcome} · {move.category} · {move.dtz === null ? "DTZ —" : `DTZ ${move.dtz}`}{move.zeroing ? " · zeroing" : ""}</span></div>)}</div> : <span>No legal tablebase move data was returned.</span>}
                <a href="https://lichess.org/api#tag/Tablebase" target="_blank" rel="noreferrer">Provider API documentation</a>
              </div>}
              {tablebaseState === "idle" && <span>{endgameReport.tablebase.message} Use Probe position to request an exact result from the external tablebase.</span>}
              <span>Network lookup sends only this FEN. Results are for study/post-game review, not live-play assistance.</span>
            </div>
          </section>
          <section className="panel tactical-panel">
            <div className="panel-title"><span>TACTICAL INTELLIGENCE</span><span className="tag muted-tag">{tacticalFindings.length} FINDINGS</span></div>
            <p className="muted">Board-pattern candidates based on legal position state and attack maps. These are prompts for verification, not claims of forced wins.</p>
            {tacticalFindings.length ? <div className="tactical-list">{tacticalFindings.map((finding) => <div className="tactical-row" key={finding.id}>
              <div className="tactical-row-head"><b>{finding.motif.replaceAll("-", " ").toUpperCase()}</b><span>{finding.color === "w" ? "WHITE" : "BLACK"} · {finding.confidence.toUpperCase()}</span></div>
              <div className="tactical-squares">Piece {finding.attacker} → {finding.targets.join(", ")}</div>
              <p>{finding.explanation}</p>
            </div>)}</div> : <div className="empty-state"><Activity size={19}/><b>No tactical candidates detected</b><span>Try a different position or make another move.</span></div>}
          </section>
          <section className="panel import-panel">
            <div className="panel-title"><span>PROFILE BACKUP</span><span className="tag muted-tag">LOCAL DATA</span></div>
            <p className="muted">Export your locally stored reviews, training progress, opening practice and analysis data. Restore a CHESSMIND AI JSON backup on this browser.</p>
            <div className="review-actions">
              <button className="small-action" onClick={() => { void exportProfileBackup(); }}><Download size={14}/> Export profile</button>
              <label className="small-action file-action"><Upload size={14}/> Restore backup<input type="file" accept=".json,application/json" onChange={(event) => { void importProfileBackup(event.target.files?.[0]); event.currentTarget.value = ""; }}/></label>
            </div>
            {profileBackupMessage && <p className="confidence-note" role="status">{profileBackupMessage}</p>}
            <div className="training-toolbar">
              <label className="sync-toggle">
                <input
                  type="checkbox"
                  checked={preferenceSyncEnabled}
                  disabled={!preferenceSyncAvailable}
                  onChange={(event) => {
                    const enabled = event.target.checked;
                    void setPreferenceSyncEnabled(enabled).then(async () => {
                      if (enabled) {
                        const synced = await loadUserPreferences();
                        setDepth(synced.depth);
                        setMultiPv(synced.multiPv);
                        setExplanationLanguage(synced.explanationLanguage);
                      }
                      setPreferenceSyncEnabledState(enabled);
                      setProfileBackupMessage(enabled ? "Browser sync enabled for small preferences only." : "Browser sync disabled. Local data remains on this device.");
                    }).catch((error) => setProfileBackupMessage(error instanceof Error ? error.message : "Could not update browser sync."));
                  }}
                />
                Sync small preferences with browser account
              </label>
              <span className="tag muted-tag">{!preferenceSyncAvailable ? "BROWSER SYNC UNAVAILABLE" : preferenceSyncEnabled ? "SYNC ENABLED" : "SYNC OFF"}</span>
            </div>
            <p className="confidence-note">Only analysis depth, variation count and explanation language sync when explicitly enabled. Games, PGNs, reviews and training history remain in the local IndexedDB database. Enable this separately on each browser profile/device you want to sync. Browser account sync must also be enabled; this does not create a separate account or server.</p>
            <p className="confidence-note">Restore overwrites matching local data sections. Export a backup first. No data is uploaded to a CHESSMIND server.</p>
          </section>
          <section className="panel import-panel">
            <div className="panel-title"><span>POSITION TOOLS</span><button className="text-button" onClick={() => setShowImport((value) => !value)}><Upload size={14}/> Import</button></div>
            {showImport && <div className="import-fields"><label>FEN position<input value={fenInput} onChange={(event) => setFenInput(event.target.value)} placeholder="Paste FEN notation"/></label><button className="small-action" onClick={importFen}>Load FEN</button><label>PGN game<textarea value={pgnInput} onChange={(event) => setPgnInput(event.target.value)} placeholder="Paste PGN moves..."/></label><button className="small-action" onClick={importPgn}>Load PGN</button></div>}
            <div className="fen-box"><small>CURRENT FEN</small><code>{game.fen()}</code></div>
          </section>
        </aside>
      </div>
      <footer className="statusbar"><span><i/> {notice}</span><span>CHESSMIND AI · ENGINE BUILD 0.2.0</span></footer>
    </main>
  );
}