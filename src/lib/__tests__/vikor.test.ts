import { describe, expect, it } from "vitest";

import { evaluateVikor, resolveCompromiseSet } from "@/lib/vikor";
import { validateVikorProblem } from "@/lib/validation";
import type { VikorProblem } from "@/types/vikor";

import {
  arrayWithNaN,
  buildProblem,
  c2FailureProblem,
  equalSProblem,
  qTieProblem,
  sampleProblem,
} from "./fixtures";

function complete(problem: VikorProblem) {
  const evaluation = evaluateVikor(problem);
  expect(evaluation.status).toBe("complete");
  expect(evaluation.result).not.toBeNull();
  if (!evaluation.result) throw new Error("Resultado ausente no teste.");
  return evaluation.result;
}

function scoreOf(problem: VikorProblem, id: string) {
  return complete(problem).scoresById[id];
}

function cloneSample(): VikorProblem {
  return structuredClone(sampleProblem);
}

describe("normalização de pesos", () => {
  it("converte percentuais 35/40/25 para 0,35/0,40/0,25 e expõe a soma", () => {
    const report = validateVikorProblem(sampleProblem);
    expect(report.status).toBe("complete");
    expect(report.weightSum).toBe(100);
    expect(report.normalizedWeights).not.toBeNull();
    expect(report.normalizedWeights?.["crit-custo"]).toBeCloseTo(0.35, 15);
    expect(report.normalizedWeights?.["crit-qualidade"]).toBeCloseTo(0.4, 15);
    expect(report.normalizedWeights?.["crit-prazo"]).toBeCloseTo(0.25, 15);
  });

  it("produz exatamente o mesmo resultado com pesos fracionários equivalentes", () => {
    const fractional = cloneSample();
    fractional.criteria = fractional.criteria.map((criterion) => ({
      ...criterion,
      weight: (criterion.weight as number) / 100,
    }));

    const fromPercent = complete(sampleProblem);
    const fromFraction = complete(fractional);

    expect(fromFraction.weightSum).toBeCloseTo(1, 15);
    fractional.criteria.forEach((criterion) => {
      expect(fromFraction.normalizedWeights[criterion.id]).toBeCloseTo(
        fromPercent.normalizedWeights[criterion.id],
        15,
      );
    });
    fromFraction.scores.forEach((score) => {
      const reference = scoreOf(sampleProblem, score.alternativeId);
      expect(score.s).toBeCloseTo(reference.s, 15);
      expect(score.r).toBeCloseTo(reference.r, 15);
      expect(score.q).toBeCloseTo(reference.q, 15);
    });
  });

  it("rejeita pesos negativos, soma zero e pesos não finitos", () => {
    const negative = cloneSample();
    negative.criteria[0] = { ...negative.criteria[0], weight: -1 };
    const negativeReport = validateVikorProblem(negative);
    expect(negativeReport.status).toBe("invalid");
    expect(negativeReport.normalizedWeights).toBeNull();

    const zero = cloneSample();
    zero.criteria = zero.criteria.map((criterion) => ({ ...criterion, weight: 0 }));
    const zeroReport = validateVikorProblem(zero);
    expect(zeroReport.status).toBe("invalid");
    expect(zeroReport.issues.some((item) => item.code === "weights-sum-zero")).toBe(true);

    const infinite = cloneSample();
    infinite.criteria[0] = { ...infinite.criteria[0], weight: Number.POSITIVE_INFINITY };
    expect(validateVikorProblem(infinite).status).toBe("invalid");
  });

  it("aceita pesos positivos arbitrariamente pequenos quando a soma é positiva e finita", () => {
    const tiny = cloneSample();
    tiny.criteria = tiny.criteria.map((criterion) => ({ ...criterion, weight: 1e-12 }));

    const report = validateVikorProblem(tiny);
    expect(report.status).toBe("complete");
    expect(report.weightSum).toBeCloseTo(3e-12, 24);
    expect(report.normalizedWeights?.["crit-custo"]).toBeCloseTo(1 / 3, 15);
    expect(report.normalizedWeights?.["crit-qualidade"]).toBeCloseTo(1 / 3, 15);
    expect(report.normalizedWeights?.["crit-prazo"]).toBeCloseTo(1 / 3, 15);
    expect(report.issues.some((item) => item.code === "weights-sum-zero")).toBe(false);

    const result = complete(tiny);
    expect(result.weightSum).toBeCloseTo(3e-12, 24);
    expect(result.normalizedWeights["crit-custo"]).toBeCloseTo(1 / 3, 15);
    expect(result.scoresById["alt-b"].q).toBeCloseTo(0, 12);
  });

  it("expõe pesos normalizados mesmo quando outro campo está inválido", () => {
    const problem = cloneSample();
    problem.v = 1.5;
    const report = validateVikorProblem(problem);
    expect(report.status).toBe("invalid");
    expect(report.normalizedWeights?.["crit-custo"]).toBeCloseTo(0.35, 15);
    expect(report.normalizedWeights?.["crit-qualidade"]).toBeCloseTo(0.4, 15);
    expect(report.normalizedWeights?.["crit-prazo"]).toBeCloseTo(0.25, 15);
  });
});

describe("ideais, direções e desvios", () => {
  it("calcula ideais conforme max/min", () => {
    const result = complete(sampleProblem);
    expect(result.ideals["crit-custo"]).toMatchObject({ best: 10000, worst: 15000 });
    expect(result.ideals["crit-qualidade"]).toMatchObject({ best: 10, worst: 7 });
    expect(result.ideals["crit-prazo"]).toMatchObject({ best: 7, worst: 15 });
    expect(result.ideals["crit-custo"].direction).toBe("min");
  });

  it("calcula a matriz de desvios d_ij", () => {
    const result = complete(sampleProblem);
    expect(result.scoresById["alt-a"].deviations).toEqual({
      "crit-custo": 0,
      "crit-qualidade": 1,
      "crit-prazo": 1,
    });
    expect(result.scoresById["alt-b"].deviations["crit-custo"]).toBeCloseTo(0.5, 15);
    expect(result.scoresById["alt-b"].deviations["crit-qualidade"]).toBeCloseTo(1 / 3, 15);
    expect(result.scoresById["alt-b"].deviations["crit-prazo"]).toBe(0);
    expect(result.scoresById["alt-c"].deviations["crit-custo"]).toBe(1);
    expect(result.scoresById["alt-c"].deviations["crit-qualidade"]).toBe(0);
    expect(result.scoresById["alt-c"].deviations["crit-prazo"]).toBeCloseTo(0.375, 15);
  });

  it("usa desvio zero para critério constante, sem dividir por zero", () => {
    const problem = buildProblem({
      criteria: [
        { id: "constante", direction: "max", weight: 1 },
        { id: "variavel", direction: "max", weight: 3 },
      ],
      alternatives: [
        { id: "a", values: [5, 0] },
        { id: "b", values: [5, 10] },
      ],
    });
    const result = complete(problem);
    expect(result.ideals.constante.constant).toBe(true);
    expect(result.scoresById.a.deviations.constante).toBe(0);
    expect(result.scoresById.b.deviations.constante).toBe(0);
    expect(result.scoresById.a.weightedDeviations.constante).toBe(0);
    expect(result.scoresById.b.weightedDeviations.constante).toBe(0);
  });

  it("trata amplitude dentro da tolerância como denominador nulo", () => {
    const problem = buildProblem({
      criteria: [{ id: "quase-constante", direction: "min", weight: 1 }],
      alternatives: [
        { id: "a", values: [1000] },
        { id: "b", values: [1000 + 1e-10] },
      ],
    });
    const result = complete(problem);
    expect(result.ideals["quase-constante"].constant).toBe(true);
    result.scores.forEach((score) => {
      expect(score.deviations["quase-constante"]).toBe(0);
      expect(Number.isFinite(score.q)).toBe(true);
    });
  });

  it("aplica o peso normalizado aos desvios", () => {
    const result = complete(sampleProblem);
    expect(result.scoresById["alt-a"].weightedDeviations).toEqual({
      "crit-custo": 0,
      "crit-qualidade": 0.4,
      "crit-prazo": 0.25,
    });
    expect(result.scoresById["alt-b"].weightedDeviations["crit-custo"]).toBeCloseTo(0.175, 15);
    expect(result.scoresById["alt-b"].weightedDeviations["crit-qualidade"]).toBeCloseTo(
      0.13333333333333333,
      15,
    );
    expect(result.scoresById["alt-c"].weightedDeviations["crit-prazo"]).toBeCloseTo(
      0.09375,
      15,
    );
  });

  it("mantém R e o critério responsável consistentes quando desvios ponderados empatam dentro de EPSILON", () => {
    const problem = buildProblem({
      criteria: [
        { id: "c1", direction: "max", weight: 1 },
        { id: "c2", direction: "max", weight: 1 },
      ],
      alternatives: [
        { id: "a", values: [0, 1e-13] },
        { id: "b", values: [10, 10] },
      ],
    });

    const result = complete(problem);
    const a = result.scoresById.a;
    expect(a.r).toBeCloseTo(a.weightedDeviations.c1, 12);
    expect(a.r).toBeCloseTo(a.weightedDeviations.c2, 12);
    expect(a.rCriterionId).toBe("c1");
    expect(a.rCriterionIds).toEqual(["c1", "c2"]);
  });
});

describe("S, R, Q e ordenação", () => {
  it("calcula S, R e Q da referência de fornecedores sem arredondar", () => {
    const result = complete(sampleProblem);

    const a = result.scoresById["alt-a"];
    expect(a.s).toBeCloseTo(0.65, 15);
    expect(a.r).toBeCloseTo(0.4, 15);
    expect(a.q).toBeCloseTo(1, 15);

    const b = result.scoresById["alt-b"];
    expect(b.s).toBeCloseTo(0.30833333333333335, 15);
    expect(b.r).toBeCloseTo(0.175, 15);
    expect(b.q).toBeCloseTo(0, 15);
    expect(b.s).toBeCloseTo(37 / 120, 15);
    expect(b.r).toBeCloseTo(7 / 40, 15);

    const c = result.scoresById["alt-c"];
    expect(c.s).toBeCloseTo(0.44375, 15);
    expect(c.r).toBeCloseTo(0.35, 15);
    expect(c.q).toBeCloseTo(0.587059620596206, 12);
    expect(c.q).toBeCloseTo(1733 / 2952, 15);

    expect(result.extremes.sBest).toBeCloseTo(37 / 120, 15);
    expect(result.extremes.sWorst).toBeCloseTo(0.65, 15);
    expect(result.extremes.rBest).toBeCloseTo(0.175, 15);
    expect(result.extremes.rWorst).toBeCloseTo(0.4, 15);
    expect(result.dq).toBe(0.5);
  });

  it("ordena Q crescente e usa S, depois R, apenas como desempate visual", () => {
    const result = complete(sampleProblem);
    expect(result.ranked.map((score) => score.alternativeId)).toEqual([
      "alt-b",
      "alt-c",
      "alt-a",
    ]);
    expect(result.ranked.map((score) => score.qRank)).toEqual([1, 2, 3]);
    expect(result.ranked.map((score) => score.sRank)).toEqual([1, 2, 3]);
    expect(result.ranked.map((score) => score.rRank)).toEqual([1, 2, 3]);
  });

  it("trata Q empatado como grupo e desempata visualmente por S e R", () => {
    const result = complete(qTieProblem);
    const top = result.ranked.slice(0, 2);
    expect(top.map((score) => score.alternativeId).sort()).toEqual(["a1", "a3"]);
    expect(top[0].q).toBeCloseTo(top[1].q, 12);
    expect(top[0].qRank).toBe(1);
    expect(top[1].qRank).toBe(1);
    expect(top[0].qTieGroup).toBe(top[1].qTieGroup);
    expect(top[0].s).toBeLessThan(top[1].s);
    expect(result.conditions.topTie).toBe(true);
    expect(result.conditions.c1).toBe(false);
  });

  it("não usa igualdade estrita em empates: critério e Q constantes", () => {
    const problem = buildProblem({
      criteria: [{ id: "c1", direction: "max", weight: 1 }],
      alternatives: [
        { id: "a", values: [2] },
        { id: "b", values: [2] },
        { id: "c", values: [2] },
      ],
    });
    const result = complete(problem);
    expect(result.ranked.every((score) => score.q === 0)).toBe(true);
    expect(result.ranked.every((score) => score.qRank === 1)).toBe(true);
    expect(result.ranked.every((score) => score.qTieGroup === 0)).toBe(true);
    expect(result.conditions.c1).toBe(false);
    expect(result.conditions.topTie).toBe(true);
    expect(result.compromise.ids).toHaveLength(3);
  });

  it("zera o termo de Q quando a amplitude de S é nula", () => {
    const result = complete(equalSProblem);
    expect(result.extremes.sWorst - result.extremes.sBest).toBeCloseTo(0, 15);
    result.scores.forEach((score) => {
      expect(score.sTerm).toBe(0);
      expect(score.s).toBeCloseTo(0.5, 15);
    });
    expect(result.scoresById.a1.q).toBeCloseTo(0.5, 15);
    expect(result.scoresById.a2.q).toBeCloseTo(0, 15);
    expect(result.scoresById.a3.q).toBeCloseTo(0.5, 15);
    expect(result.conditions.c1Gap).toBeCloseTo(0.5, 12);
    expect(result.conditions.c1).toBe(true);
    expect(result.compromise.ids).toEqual(["a2"]);
  });

  it("zera o termo de Q quando a amplitude de R é nula", () => {
    const problem = buildProblem({
      criteria: [
        { id: "c1", direction: "max", weight: 1 },
        { id: "c2", direction: "max", weight: 1 },
      ],
      alternatives: [
        { id: "a", values: [0, 10] },
        { id: "b", values: [10, 0] },
        { id: "c", values: [0, 5] },
      ],
    });
    const result = complete(problem);
    expect(result.extremes.rWorst - result.extremes.rBest).toBeCloseTo(0, 15);
    result.scores.forEach((score) => {
      expect(score.r).toBeCloseTo(0.5, 15);
      expect(score.rTerm).toBe(0);
    });
    expect(result.scoresById.a.q).toBeCloseTo(0, 15);
    expect(result.scoresById.b.q).toBeCloseTo(0, 15);
    expect(result.scoresById.c.q).toBeCloseTo(0.5, 15);
    expect(result.conditions.topTie).toBe(true);
    expect(result.compromise.ids).toEqual(["a", "b"]);
  });

  it("altera Q e a ordenação quando v muda, sem perder precisão", () => {
    const v0 = complete({ ...cloneSample(), v: 0 });
    const v1 = complete({ ...cloneSample(), v: 1 });
    expect(v0.scoresById["alt-b"].q).toBeCloseTo(0, 15);
    expect(v0.scoresById["alt-c"].q).toBeCloseTo(7 / 9, 15);
    expect(v0.scoresById["alt-a"].q).toBeCloseTo(1, 15);
    expect(v1.scoresById["alt-c"].q).toBeCloseTo(65 / 164, 15);
    expect(v1.scoresById["alt-a"].q).toBeCloseTo(1, 15);
    expect(v1.ranked.map((score) => score.alternativeId)).toEqual([
      "alt-b",
      "alt-c",
      "alt-a",
    ]);
  });

  it("é determinístico para a mesma entrada", () => {
    const first = evaluateVikor(sampleProblem);
    const second = evaluateVikor(sampleProblem);
    expect(second).toEqual(first);
  });
});

describe("condições de aceitabilidade e conjunto de compromisso", () => {
  it("C1 e C2 passam no exemplo, com DQ = 1/(J-1)", () => {
    const result = complete(sampleProblem);
    expect(result.dq).toBe(0.5);
    expect(result.conditions.c1Gap).toBeCloseTo(0.587059620596206, 12);
    expect(result.conditions.c1).toBe(true);
    expect(result.conditions.c2).toBe(true);
    expect(result.conditions.qTopIds).toEqual(["alt-b"]);
    expect(result.conditions.sFirstIds).toEqual(["alt-b"]);
    expect(result.conditions.rFirstIds).toEqual(["alt-b"]);
    expect(result.compromise).toEqual({ ids: ["alt-b"], rule: "C1_C2" });
  });

  it("C1 falha quando as duas primeiras posições de Q estão empatadas", () => {
    const result = complete(qTieProblem);
    expect(result.conditions.c1Gap).toBeCloseTo(0, 15);
    expect(result.conditions.topTie).toBe(true);
    expect(result.conditions.c1).toBe(false);
  });

  it("C2 falha quando o grupo de Q mínimo não é co-primeiro em S nem em R", () => {
    const result = complete(c2FailureProblem);
    expect(result.conditions.c1).toBe(false);
    expect(result.conditions.c2).toBe(false);
    expect(result.conditions.c2QualifyingIds).toEqual([]);
    expect(result.conditions.sFirstIds).not.toContain(result.conditions.qTopIds[0]);
    expect(result.conditions.rFirstIds).not.toContain(result.conditions.qTopIds[0]);
  });

  it("trata duas alternativas com DQ = 1 e recomendação única", () => {
    const problem = buildProblem({
      criteria: [{ id: "c1", direction: "max", weight: 1 }],
      alternatives: [
        { id: "a", values: [10] },
        { id: "b", values: [0] },
      ],
    });
    const result = complete(problem);
    expect(result.dq).toBe(1);
    expect(result.conditions.c1).toBe(true);
    expect(result.conditions.c2).toBe(true);
    expect(result.compromise).toEqual({ ids: ["a"], rule: "C1_C2" });
  });

  it("resolve os três ramos do conjunto de compromisso", () => {
    const ordered = [
      { alternativeId: "a1", q: 0 },
      { alternativeId: "a2", q: 0.2 },
      { alternativeId: "a3", q: 0.8 },
    ];
    expect(resolveCompromiseSet(ordered, 0.5, true, true)).toEqual({
      ids: ["a1"],
      rule: "C1_C2",
    });
    expect(resolveCompromiseSet(ordered, 0.5, true, false)).toEqual({
      ids: ["a1", "a2"],
      rule: "C1_NOT_C2",
    });
    expect(resolveCompromiseSet(ordered, 0.5, false, true)).toEqual({
      ids: ["a1", "a2"],
      rule: "NOT_C1",
    });
    expect(
      resolveCompromiseSet(
        [
          { alternativeId: "a1", q: 0 },
          { alternativeId: "a2", q: 1 },
        ],
        1,
        true,
        false,
      ),
    ).toEqual({ ids: ["a1", "a2"], rule: "C1_NOT_C2" });

    const strictBoundary = [
      { alternativeId: "a1", q: 0 },
      { alternativeId: "a2", q: 0.5 },
      { alternativeId: "a3", q: 0.9 },
    ];
    expect(resolveCompromiseSet(strictBoundary, 0.5, false, false).ids).toEqual(["a1"]);

    const ties = [
      { alternativeId: "a1", q: 0 },
      { alternativeId: "a2", q: 0 },
      { alternativeId: "a3", q: 0.4 },
    ];
    expect(resolveCompromiseSet(ties, 0.5, false, false).ids).toEqual(["a1", "a2", "a3"]);
  });

  it("inclui todo o grupo empatado quando C1 falha por empate", () => {
    const result = complete({
      ...qTieProblem,
      v: 0.5,
    });
    expect(result.compromise.rule).toBe("NOT_C1");
    expect(result.compromise.ids).toEqual(["a1", "a3", "a2"]);
  });
});

describe("estados incompletos e inválidos", () => {
  it("não produz resultado com célula de matriz ausente", () => {
    const problem = cloneSample();
    problem.performance = {
      ...problem.performance,
      "alt-a": { "crit-custo": 10000, "crit-qualidade": null, "crit-prazo": 15 },
    };
    const evaluation = evaluateVikor(problem);
    expect(evaluation.status).toBe("incomplete");
    expect(evaluation.result).toBeNull();
    expect(
      evaluation.validation.issues.some((item) => item.code === "performance-cell-missing"),
    ).toBe(true);
  });

  it("não produz resultado com peso ausente", () => {
    const problem = cloneSample();
    problem.criteria[0] = { ...problem.criteria[0], weight: null };
    const evaluation = evaluateVikor(problem);
    expect(evaluation.status).toBe("incomplete");
    expect(evaluation.result).toBeNull();
    expect(evaluation.validation.normalizedWeights).toBeNull();
  });

  it("não produz resultado sem v, com uma alternativa ou sem critérios", () => {
    const withoutV = evaluateVikor({ ...cloneSample(), v: null });
    expect(withoutV.status).toBe("incomplete");
    expect(withoutV.result).toBeNull();

    const oneAlternative = cloneSample();
    oneAlternative.alternatives = [oneAlternative.alternatives[0]];
    oneAlternative.performance = { "alt-a": oneAlternative.performance["alt-a"] };
    const oneEvaluation = evaluateVikor(oneAlternative);
    expect(oneEvaluation.status).toBe("incomplete");
    expect(oneEvaluation.result).toBeNull();
    expect(
      oneEvaluation.validation.issues.some((item) => item.code === "alternatives-one"),
    ).toBe(true);

    const empty = buildProblem({ criteria: [], alternatives: [] });
    const emptyEvaluation = evaluateVikor(empty);
    expect(emptyEvaluation.status).toBe("incomplete");
    expect(emptyEvaluation.result).toBeNull();
  });

  it("rejeita v fora de [0,1], desempenho não finito e ids duplicados", () => {
    expect(evaluateVikor({ ...cloneSample(), v: 1.2 }).status).toBe("invalid");
    expect(evaluateVikor({ ...cloneSample(), v: -0.1 }).status).toBe("invalid");
    expect(evaluateVikor(arrayWithNaN(cloneSample())).status).toBe("invalid");

    const duplicate = cloneSample();
    duplicate.alternatives[1] = { ...duplicate.alternatives[1], id: "alt-a" };
    const report = validateVikorProblem(duplicate);
    expect(report.status).toBe("invalid");
    expect(report.issues.some((item) => item.code === "alternative-id-duplicate")).toBe(true);
  });
});
