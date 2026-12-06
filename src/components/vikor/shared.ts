import type { VikorProblem } from "@/types/vikor";

export type UpdateProblem = (updater: (problem: VikorProblem) => VikorProblem) => void;

export function alternativeName(problem: VikorProblem, alternativeId: string): string {
  return (
    problem.alternatives.find((alternative) => alternative.id === alternativeId)?.name.trim() ||
    "Alternativa sem nome"
  );
}

export function alternativeSymbol(problem: VikorProblem, alternativeId: string): string {
  const index = problem.alternatives.findIndex(
    (alternative) => alternative.id === alternativeId,
  );
  return index >= 0 ? `A_{${index + 1}}` : "A_{?}";
}

export function criterionName(problem: VikorProblem, criterionId: string): string {
  return (
    problem.criteria.find((criterion) => criterion.id === criterionId)?.name.trim() ||
    "Critério sem nome"
  );
}

export function joinNames(names: string[]): string {
  if (names.length === 0) return "—";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
}
