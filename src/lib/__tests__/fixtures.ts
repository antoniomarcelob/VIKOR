import type { CriterionDirection, VikorProblem } from "@/types/vikor";

export const sampleProblem: VikorProblem = {
  id: "fornecedores-exemplo",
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

export interface FixtureCriterion {
  id: string;
  name?: string;
  direction: CriterionDirection;
  weight: number | null;
}

export interface FixtureAlternative {
  id: string;
  name?: string;
  values: Array<number | null>;
}

export function buildProblem(options: {
  id?: string;
  name?: string;
  criteria: FixtureCriterion[];
  alternatives: FixtureAlternative[];
  v?: number | null;
}): VikorProblem {
  const performance: VikorProblem["performance"] = {};
  options.alternatives.forEach((alternative) => {
    const row: Record<string, number | null> = {};
    options.criteria.forEach((criterion, index) => {
      row[criterion.id] = alternative.values[index] ?? null;
    });
    performance[alternative.id] = row;
  });

  return {
    id: options.id ?? "fixture",
    name: options.name ?? "Fixture",
    alternatives: options.alternatives.map((alternative, index) => ({
      id: alternative.id,
      name: alternative.name ?? `Alternativa ${index + 1}`,
    })),
    criteria: options.criteria.map((criterion, index) => ({
      id: criterion.id,
      name: criterion.name ?? `Critério ${index + 1}`,
      direction: criterion.direction,
      weight: criterion.weight,
    })),
    performance,
    v: options.v === undefined ? 0.5 : options.v,
  };
}

/** Fixture em que o líder de Q não é co-primeiro nem em S nem em R. */
export const c2FailureProblem = buildProblem({
  id: "c2-falha",
  criteria: [
    { id: "c1", direction: "max", weight: 0.4 },
    { id: "c2", direction: "min", weight: 0.35 },
    { id: "c3", direction: "min", weight: 0.6 },
    { id: "c4", direction: "max", weight: 0.3 },
  ],
  alternatives: [
    { id: "a1", values: [3.306, 2.433, 0.319, 2.942] },
    { id: "a2", values: [9.343, 0.247, 9.899, 6.73] },
    { id: "a3", values: [4.469, 6.234, 3.146, 3.222] },
  ],
  v: 0.6,
});

/** Duas alternativas empatadas no Q mínimo, mas com S diferente. */
export const qTieProblem = buildProblem({
  id: "q-tie",
  criteria: [
    { id: "c1", direction: "min", weight: 0.5 },
    { id: "c2", direction: "max", weight: 0.1 },
    { id: "c3", direction: "max", weight: 0.5 },
  ],
  alternatives: [
    { id: "a1", values: [7.763, 5.345, 0.573] },
    { id: "a2", values: [9.75, 4.933, 8.54] },
    { id: "a3", values: [9.177, 5.876, 4.387] },
  ],
  v: 0.5,
});

/**
 * Todos os S iguais: o termo de S em Q precisa virar zero sem dividir por
 * zero. R ainda varia, então o ranking continua existindo.
 */
export const equalSProblem = buildProblem({
  id: "s-constante",
  criteria: [
    { id: "c1", direction: "max", weight: 0.5 },
    { id: "c2", direction: "max", weight: 0.5 },
  ],
  alternatives: [
    { id: "a1", values: [1, 0] },
    { id: "a2", values: [0.5, 0.5] },
    { id: "a3", values: [0, 1] },
  ],
  v: 0.5,
});

export function arrayWithNaN(problem: VikorProblem): VikorProblem {
  return {
    ...problem,
    performance: {
      ...problem.performance,
      "alt-a": { "crit-custo": Number.NaN, "crit-qualidade": 7, "crit-prazo": 15 },
    },
  };
}
