/** Direção de otimização de um critério. */
export type CriterionDirection = "max" | "min";

/**
 * Alternativa do problema. Os ids são estáveis dentro do cenário e ligam a
 * alternativa à matriz de desempenhos.
 */
export interface Alternative {
  id: string;
  name: string;
}

/**
 * Critério do problema. `weight` guarda o valor exatamente como foi informado
 * (porcentagem ou fração). A normalização acontece sempre no motor.
 * `null` representa um campo ainda não preenchido.
 */
export interface Criterion {
  id: string;
  name: string;
  direction: CriterionDirection;
  weight: number | null;
}

/**
 * Matriz de desempenhos indexada por ids: performance[alternativeId][criterionId].
 * `null` representa uma célula vazia.
 */
export type PerformanceMatrix = Record<
  string,
  Record<string, number | null | undefined>
>;

export interface VikorProblem {
  id: string;
  name: string;
  alternatives: Alternative[];
  criteria: Criterion[];
  performance: PerformanceMatrix;
  /** Peso da estratégia da maioria (S). Deve estar em [0, 1]. */
  v: number | null;
}

export type ProblemStatus = "complete" | "incomplete" | "invalid";
export type IssueSeverity = "pending" | "error";

export interface VikorIssue {
  code: string;
  message: string;
  path?: string;
  severity: IssueSeverity;
}

export interface ValidationReport {
  status: ProblemStatus;
  issues: VikorIssue[];
  /** Soma dos pesos informados quando todos estão presentes e são finitos. */
  weightSum: number | null;
  /** Pesos efetivamente usados pelo motor; presentes quando normalizáveis. */
  normalizedWeights: Record<string, number> | null;
}

export interface CriterionSurfaceStats {
  criterionId: string;
  best: number | null;
  worst: number | null;
  constant: boolean;
  complete: boolean;
}

export interface CriterionExtremes {
  criterionId: string;
  direction: CriterionDirection;
  best: number;
  worst: number;
  constant: boolean;
}

export interface AlternativeScore {
  alternativeId: string;
  /** d_ij para cada critério, na ordem dos critérios. */
  deviations: Record<string, number>;
  /** w_j * d_ij para cada critério. */
  weightedDeviations: Record<string, number>;
  /** S_i = soma dos desvios ponderados. */
  s: number;
  /** R_i = maior desvio ponderado. */
  r: number;
  /**
   * Critério principal responsável por R (primeiro na ordem dos critérios entre
   * os valores empatados dentro da tolerância numérica).
   */
  rCriterionId: string;
  /**
   * Todos os critérios cujo desvio ponderado é indistinguível do máximo R.
   * Útil para marcar empate/explicação de forma consistente com a tolerância.
   */
  rCriterionIds: string[];
  /** Termo normalizado (S_i - S+)/(S- - S+). */
  sTerm: number;
  /** Termo normalizado (R_i - R+)/(R- - R+). */
  rTerm: number;
  q: number;
  /** Posições de competição; empates recebem a mesma posição. */
  qRank: number;
  sRank: number;
  rRank: number;
  /** Grupo de empate matemático em Q (não depende do desempate visual). */
  qTieGroup: number;
  sCoFirst: boolean;
  rCoFirst: boolean;
}

export interface VikorExtremes {
  sBest: number;
  sWorst: number;
  rBest: number;
  rWorst: number;
  qBest: number;
  qWorst: number;
  /** Nomes/ids das alternativas que atingem cada extremo. */
  sBestIds: string[];
  sWorstIds: string[];
  rBestIds: string[];
  rWorstIds: string[];
}

export interface AcceptabilityConditions {
  c1: boolean;
  c1Gap: number;
  c1Threshold: number;
  topTie: boolean;
  c2: boolean;
  /** Alternativas co-primeiras em Q (grupo matemático, não visual). */
  qTopIds: string[];
  /** Alternativas co-primeiras em S e em R, respectivamente. */
  sFirstIds: string[];
  rFirstIds: string[];
  /** Interseção do grupo de Q mínimo com as co-primeiras de S ou R. */
  c2QualifyingIds: string[];
}

export type CompromiseRule = "C1_C2" | "C1_NOT_C2" | "NOT_C1";

export interface CompromiseSet {
  ids: string[];
  rule: CompromiseRule;
}

export interface VikorResult {
  originalWeights: Record<string, number>;
  normalizedWeights: Record<string, number>;
  weightSum: number;
  ideals: Record<string, CriterionExtremes>;
  extremes: VikorExtremes;
  /** Pontuações na ordem original das alternativas. */
  scores: AlternativeScore[];
  scoresById: Record<string, AlternativeScore>;
  /** Ordenação visual: Q crescente, desempate por S e depois R. */
  ranked: AlternativeScore[];
  dq: number;
  conditions: AcceptabilityConditions;
  compromise: CompromiseSet;
}

export interface VikorEvaluation {
  status: ProblemStatus;
  validation: ValidationReport;
  /** Nunca é preenchido quando o cenário está incompleto ou inválido. */
  result: VikorResult | null;
}

export interface ScenarioFile {
  app: "vikor";
  version: 1;
  exportedAt: string;
  scenarios: VikorProblem[];
}

export interface ImportResult {
  scenarios: VikorProblem[];
  format: "json" | "csv";
}
