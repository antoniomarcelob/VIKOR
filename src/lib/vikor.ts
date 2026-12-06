import { EPSILON, nearlyEqual, nearlyZero } from "@/lib/numeric";
import { getCriterionSurfaceStats, validateVikorProblem } from "@/lib/validation";
import type {
  AcceptabilityConditions,
  AlternativeScore,
  CompromiseSet,
  CriterionExtremes,
  VikorEvaluation,
  VikorProblem,
  VikorResult,
} from "@/types/vikor";

/** Reexportado para consumidores que precisam da mesma tolerância do motor. */
export { EPSILON, nearlyEqual, nearlyZero } from "@/lib/numeric";

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * Resolve o conjunto de compromisso a partir da ordem (Q crescente, com
 * desempate visual por S e R) e das condições de aceitabilidade.
 *
 * Exportado separadamente para permitir testar a regra mesmo quando uma
 * combinação de condições não é alcançável com um problema real.
 */
export function resolveCompromiseSet(
  ordered: Array<Pick<AlternativeScore, "alternativeId" | "q">>,
  dq: number,
  c1: boolean,
  c2: boolean,
): CompromiseSet {
  if (ordered.length === 0) return { ids: [], rule: "NOT_C1" };

  const first = ordered[0];
  if (!first) return { ids: [], rule: "NOT_C1" };

  if (c1 && c2) {
    return { ids: [first.alternativeId], rule: "C1_C2" };
  }

  if (c1) {
    return {
      ids: ordered.slice(0, 2).map((score) => score.alternativeId),
      rule: "C1_NOT_C2",
    };
  }

  const ids = [first.alternativeId];
  for (let index = 1; index < ordered.length; index += 1) {
    const candidate = ordered[index];
    if (!candidate) break;
    const distance = candidate.q - first.q;
    const strictlyBelowThreshold = distance < dq && !nearlyEqual(distance, dq, 1);
    if (!strictlyBelowThreshold) break;
    ids.push(candidate.alternativeId);
  }

  return { ids, rule: "NOT_C1" };
}

function assignCompetitionRanks(
  scores: AlternativeScore[],
  valueOf: (score: AlternativeScore) => number,
  rankKey: "qRank" | "sRank" | "rRank",
): void {
  const ordered = [...scores].sort((a, b) => valueOf(a) - valueOf(b));
  let rank = 1;
  let previous: number | null = null;

  ordered.forEach((score, index) => {
    const value = valueOf(score);
    if (previous === null || !nearlyEqual(value, previous, 1)) {
      rank = index + 1;
    }
    score[rankKey] = rank;
    previous = value;
  });
}

function computeCompleteResult(problem: VikorProblem): VikorResult {
  const originalWeights = Object.fromEntries(
    problem.criteria.map((criterion) => [criterion.id, criterion.weight as number]),
  );
  const weightSum = sum(Object.values(originalWeights));
  const normalizedWeights = Object.fromEntries(
    problem.criteria.map((criterion) => [
      criterion.id,
      (criterion.weight as number) / weightSum,
    ]),
  );

  const surface = getCriterionSurfaceStats(problem);
  const ideals: Record<string, CriterionExtremes> = {};

  problem.criteria.forEach((criterion) => {
    const stats = surface[criterion.id];
    if (!stats || stats.best === null || stats.worst === null) {
      throw new Error("O cenário deveria estar completo ao calcular o resultado.");
    }
    ideals[criterion.id] = {
      criterionId: criterion.id,
      direction: criterion.direction,
      best: stats.best,
      worst: stats.worst,
      constant: stats.constant,
    };
  });

  const partialScores: AlternativeScore[] = problem.alternatives.map((alternative) => {
    const deviations: Record<string, number> = {};
    const weightedDeviations: Record<string, number> = {};

    problem.criteria.forEach((criterion) => {
      const ideal = ideals[criterion.id];
      if (!ideal) throw new Error("Critério sem ideal calculado.");
      const value = problem.performance[alternative.id]?.[criterion.id] as number;

      let deviation: number;
      if (ideal.constant) {
        deviation = 0;
      } else if (criterion.direction === "max") {
        deviation = (ideal.best - value) / (ideal.best - ideal.worst);
      } else {
        deviation = (value - ideal.best) / (ideal.worst - ideal.best);
      }

      deviations[criterion.id] = deviation;
      weightedDeviations[criterion.id] = normalizedWeights[criterion.id] * deviation;
    });

    const weightedValues = Object.values(weightedDeviations);
    const s = sum(weightedValues);
    let r = Number.NEGATIVE_INFINITY;
    let rCriterionId = problem.criteria[0]?.id ?? "";

    problem.criteria.forEach((criterion) => {
      const value = weightedDeviations[criterion.id];
      if (!Number.isFinite(r) || value > r + EPSILON * Math.max(1, Math.abs(value), Math.abs(r))) {
        r = value;
        rCriterionId = criterion.id;
      }
    });

    if (!Number.isFinite(r)) r = 0;

    const rCriterionIds = problem.criteria
      .filter((criterion) =>
        nearlyEqual(
          weightedDeviations[criterion.id],
          r,
          Math.max(1, Math.abs(r)),
        ),
      )
      .map((criterion) => criterion.id);

    return {
      alternativeId: alternative.id,
      deviations,
      weightedDeviations,
      s,
      r,
      rCriterionId: rCriterionIds[0] ?? rCriterionId,
      rCriterionIds,
      sTerm: 0,
      rTerm: 0,
      q: 0,
      qRank: 1,
      sRank: 1,
      rRank: 1,
      qTieGroup: 0,
      sCoFirst: false,
      rCoFirst: false,
    };
  });

  const sBest = Math.min(...partialScores.map((score) => score.s));
  const sWorst = Math.max(...partialScores.map((score) => score.s));
  const rBest = Math.min(...partialScores.map((score) => score.r));
  const rWorst = Math.max(...partialScores.map((score) => score.r));
  const sSpan = sWorst - sBest;
  const rSpan = rWorst - rBest;
  const sSpanZero = nearlyZero(sSpan, Math.max(1, Math.abs(sBest), Math.abs(sWorst)));
  const rSpanZero = nearlyZero(rSpan, Math.max(1, Math.abs(rBest), Math.abs(rWorst)));
  const v = problem.v as number;

  const scores = partialScores.map((score) => {
    const sTerm = sSpanZero ? 0 : (score.s - sBest) / sSpan;
    const rTerm = rSpanZero ? 0 : (score.r - rBest) / rSpan;
    const q = v * sTerm + (1 - v) * rTerm;
    return { ...score, sTerm, rTerm, q };
  });

  const alternativeOrder = new Map(
    problem.alternatives.map((alternative, index) => [alternative.id, index]),
  );
  const ranked = [...scores].sort((a, b) => {
    if (!nearlyEqual(a.q, b.q, 1)) return a.q - b.q;
    if (!nearlyEqual(a.s, b.s, 1)) return a.s - b.s;
    if (!nearlyEqual(a.r, b.r, 1)) return a.r - b.r;
    return (alternativeOrder.get(a.alternativeId) ?? 0) - (alternativeOrder.get(b.alternativeId) ?? 0);
  });

  assignCompetitionRanks(scores, (score) => score.q, "qRank");
  assignCompetitionRanks(scores, (score) => score.s, "sRank");
  assignCompetitionRanks(scores, (score) => score.r, "rRank");

  let tieGroup = 0;
  ranked.forEach((score, index) => {
    const previous = ranked[index - 1];
    if (previous && !nearlyEqual(score.q, previous.q, 1)) {
      tieGroup += 1;
    }
    score.qTieGroup = tieGroup;
  });

  scores.forEach((score) => {
    score.sCoFirst = nearlyEqual(score.s, sBest, 1);
    score.rCoFirst = nearlyEqual(score.r, rBest, 1);
  });

  const sBestIds = scores
    .filter((score) => score.sCoFirst)
    .map((score) => score.alternativeId);
  const rBestIds = scores
    .filter((score) => score.rCoFirst)
    .map((score) => score.alternativeId);
  const sWorstIds = scores
    .filter((score) => nearlyEqual(score.s, sWorst, 1))
    .map((score) => score.alternativeId);
  const rWorstIds = scores
    .filter((score) => nearlyEqual(score.r, rWorst, 1))
    .map((score) => score.alternativeId);

  const qBest = Math.min(...scores.map((score) => score.q));
  const qWorst = Math.max(...scores.map((score) => score.q));
  const qTopIds = ranked
    .filter((score) => nearlyEqual(score.q, qBest, 1))
    .map((score) => score.alternativeId);
  const c2QualifyingIds = qTopIds.filter((id) => {
    const score = scores.find((candidate) => candidate.alternativeId === id);
    return Boolean(score?.sCoFirst || score?.rCoFirst);
  });

  const dq = 1 / (problem.alternatives.length - 1);
  const first = ranked[0];
  const second = ranked[1];
  if (!first || !second) {
    throw new Error("O ranking VIKOR exige pelo menos duas alternativas.");
  }

  const topTie = nearlyEqual(first.q, second.q, 1);
  const c1Gap = second.q - first.q;
  const c1 = !topTie && c1Gap >= dq - EPSILON;
  const c2 = c2QualifyingIds.length > 0;

  const conditions: AcceptabilityConditions = {
    c1,
    c1Gap,
    c1Threshold: dq,
    topTie,
    c2,
    qTopIds,
    sFirstIds: sBestIds,
    rFirstIds: rBestIds,
    c2QualifyingIds,
  };

  return {
    originalWeights,
    normalizedWeights,
    weightSum,
    ideals,
    extremes: {
      sBest,
      sWorst,
      rBest,
      rWorst,
      qBest,
      qWorst,
      sBestIds,
      sWorstIds,
      rBestIds,
      rWorstIds,
    },
    scores,
    scoresById: Object.fromEntries(scores.map((score) => [score.alternativeId, score])),
    ranked,
    dq,
    conditions,
    compromise: resolveCompromiseSet(ranked, dq, c1, c2),
  };
}

/**
 * Avalia um cenário. Cenários incompletos ou inválidos retornam status e
 * pendências, mas nunca um resultado parcial que possa ser confundido com um
 * ranking definitivo.
 */
export function evaluateVikor(problem: VikorProblem): VikorEvaluation {
  const validation = validateVikorProblem(problem);

  if (validation.status !== "complete") {
    return { status: validation.status, validation, result: null };
  }

  return {
    status: "complete",
    validation,
    result: computeCompleteResult(problem),
  };
}

/** Conveniência para testes e consumidores que garantem um cenário completo. */
export function computeVikor(problem: VikorProblem): VikorResult {
  const evaluation = evaluateVikor(problem);
  if (!evaluation.result) {
    const messages = evaluation.validation.issues.map((item) => item.message).join(" ");
    throw new Error(`Cenário incompleto ou inválido: ${messages}`);
  }
  return evaluation.result;
}
