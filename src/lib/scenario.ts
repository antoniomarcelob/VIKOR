import type { VikorProblem } from "@/types/vikor";

export const SAMPLE_SCENARIO_ID = "fornecedores-exemplo";

/**
 * Cenário inicial. Os pesos são mantidos como percentuais (35, 40, 25):
 * o motor divide pela soma, então 35/40/25 e 0,35/0,40/0,25 convergem.
 */
export function createSampleProblem(): VikorProblem {
  return {
    id: SAMPLE_SCENARIO_ID,
    name: "Seleção de fornecedores",
    alternatives: [
      { id: "alt-a", name: "Fornecedor A" },
      { id: "alt-b", name: "Fornecedor B" },
      { id: "alt-c", name: "Fornecedor C" },
    ],
    criteria: [
      { id: "crit-custo", name: "Custo", direction: "min", weight: 35 },
      { id: "crit-qualidade", name: "Qualidade", direction: "max", weight: 40 },
      { id: "crit-prazo", name: "Prazo", direction: "min", weight: 25 },
    ],
    performance: {
      "alt-a": { "crit-custo": 10000, "crit-qualidade": 7, "crit-prazo": 15 },
      "alt-b": { "crit-custo": 12500, "crit-qualidade": 9, "crit-prazo": 7 },
      "alt-c": { "crit-custo": 15000, "crit-qualidade": 10, "crit-prazo": 10 },
    },
    v: 0.5,
  };
}

export function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createEmptyProblem(): VikorProblem {
  return {
    id: createId("cenario"),
    name: "Novo cenário",
    alternatives: [],
    criteria: [],
    performance: {},
    v: 0.5,
  };
}

export function cloneProblem(problem: VikorProblem, overrides: Partial<VikorProblem> = {}): VikorProblem {
  const copy =
    typeof structuredClone === "function"
      ? structuredClone(problem)
      : (JSON.parse(JSON.stringify(problem)) as VikorProblem);

  return {
    ...copy,
    ...overrides,
    id: overrides.id ?? createId("cenario"),
    alternatives: overrides.alternatives ?? copy.alternatives,
    criteria: overrides.criteria ?? copy.criteria,
    performance: overrides.performance ?? copy.performance,
  };
}

export function addAlternative(problem: VikorProblem): VikorProblem {
  const letter = String.fromCharCode(65 + problem.alternatives.length);
  const id = createId("alt");
  const row: Record<string, number | null> = Object.fromEntries(
    problem.criteria.map((criterion) => [criterion.id, null]),
  );

  return {
    ...problem,
    alternatives: [...problem.alternatives, { id, name: `Alternativa ${letter}` }],
    performance: { ...problem.performance, [id]: row },
  };
}

export function removeAlternative(problem: VikorProblem, alternativeId: string): VikorProblem {
  const performance = { ...problem.performance };
  delete performance[alternativeId];
  return {
    ...problem,
    alternatives: problem.alternatives.filter((alternative) => alternative.id !== alternativeId),
    performance,
  };
}

export function addCriterion(problem: VikorProblem): VikorProblem {
  const index = problem.criteria.length + 1;
  const id = createId("crit");

  const performance = Object.fromEntries(
    problem.alternatives.map((alternative) => {
      const row = { ...(problem.performance[alternative.id] ?? {}) };
      row[id] = null;
      return [alternative.id, row];
    }),
  );

  return {
    ...problem,
    criteria: [
      ...problem.criteria,
      { id, name: `Critério ${index}`, direction: "max", weight: null },
    ],
    performance:
      problem.alternatives.length > 0
        ? { ...problem.performance, ...performance }
        : problem.performance,
  };
}

export function removeCriterion(problem: VikorProblem, criterionId: string): VikorProblem {
  const performance = Object.fromEntries(
    Object.entries(problem.performance).map(([alternativeId, row]) => {
      const nextRow = { ...row };
      delete nextRow[criterionId];
      return [alternativeId, nextRow];
    }),
  );

  return {
    ...problem,
    criteria: problem.criteria.filter((criterion) => criterion.id !== criterionId),
    performance,
  };
}
