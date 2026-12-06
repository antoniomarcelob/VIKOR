import { z } from "zod";

import { nearlyZero } from "@/lib/numeric";
import type {
  CriterionSurfaceStats,
  ValidationReport,
  VikorIssue,
  VikorProblem,
} from "@/types/vikor";

const criterionSchema = z
  .object({
    id: z.string().min(1, "O id do critério não pode ser vazio."),
    name: z.string(),
    direction: z.enum(["max", "min"]),
    weight: z
      .number()
      .finite("O peso deve ser um número finito.")
      .nonnegative("O peso não pode ser negativo.")
      .nullable(),
  })
  .strict();

const alternativeSchema = z
  .object({
    id: z.string().min(1, "O id da alternativa não pode ser vazio."),
    name: z.string(),
  })
  .strict();

const performanceValueSchema = z.number().finite("O desempenho deve ser finito.").nullable();

/**
 * Schema usado na importação (JSON/CSV) e na leitura do localStorage.
 * Campos ausentes de desempenho são permitidos no modelo de edição, mas a
 * importação exige que cada alternativa tenha uma linha de desempenhos.
 */
export const vikorProblemSchema = z
  .object({
    id: z.string().min(1, "O id do cenário não pode ser vazio."),
    name: z.string(),
    alternatives: z.array(alternativeSchema),
    criteria: z.array(criterionSchema),
    performance: z.record(
      z.string(),
      z.record(z.string(), performanceValueSchema),
    ),
    v: z
      .number()
      .finite("O parâmetro v deve ser finito.")
      .min(0, "O parâmetro v deve ser maior ou igual a 0.")
      .max(1, "O parâmetro v deve ser menor ou igual a 1.")
      .nullable(),
  })
  .strict()
  .superRefine((problem, ctx) => {
    const alternativeIds = new Set<string>();
    problem.alternatives.forEach((alternative, index) => {
      if (alternativeIds.has(alternative.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["alternatives", index, "id"],
          message: `Id de alternativa duplicado: ${alternative.id}.`,
        });
      }
      alternativeIds.add(alternative.id);

      const row = problem.performance[alternative.id];
      if (!row) {
        ctx.addIssue({
          code: "custom",
          path: ["performance", alternative.id],
          message: `A matriz não contém a linha da alternativa ${alternative.name || alternative.id}.`,
        });
        return;
      }

      problem.criteria.forEach((criterion, criterionIndex) => {
        if (!(criterion.id in row)) {
          ctx.addIssue({
            code: "custom",
            path: ["performance", alternative.id, criterion.id],
            message: `A matriz não contém a célula ${alternative.id} × ${criterion.id} (critério ${criterionIndex + 1}).`,
          });
        }
      });
    });

    const criterionIds = new Set<string>();
    problem.criteria.forEach((criterion, index) => {
      if (criterionIds.has(criterion.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["criteria", index, "id"],
          message: `Id de critério duplicado: ${criterion.id}.`,
        });
      }
      criterionIds.add(criterion.id);
    });
  });

/**
 * Schema de leitura do autosave. O editor precisa persistir também estados
 * temporariamente inválidos (peso negativo, v fora de 0–1) para que o usuário
 * possa corrigi-los depois. A estrutura é validada; o domínio matemático é
 * reavaliado por `validateVikorProblem` ao carregar.
 */
export const storedVikorProblemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string(),
    alternatives: z.array(alternativeSchema),
    criteria: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string(),
          direction: z.enum(["max", "min"]),
          weight: z.number().finite().nullable(),
        })
        .strict(),
    ),
    performance: z.record(
      z.string(),
      z.record(z.string(), performanceValueSchema),
    ),
    v: z.number().finite().nullable(),
  })
  .strict();

export const scenarioCollectionSchema = z
  .array(vikorProblemSchema)
  .min(1, "O arquivo não contém cenários.");export const scenarioFileSchema = z
  .object({
    app: z.literal("vikor"),
    version: z.literal(1),
    exportedAt: z.string(),
    scenarios: z.array(vikorProblemSchema).min(1, "O arquivo não contém cenários."),
  })
  .strict();

export function formatZodError(error: z.ZodError): string {
  const details = error.issues.slice(0, 6).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.map(String).join(".") : "arquivo";
    return `${path}: ${issue.message}`;
  });
  const suffix = error.issues.length > 6 ? ` (+${error.issues.length - 6})` : "";
  return `${details.join("; ")}${suffix}`;
}

function issue(
  severity: VikorIssue["severity"],
  code: string,
  message: string,
  path?: string,
): VikorIssue {
  return { severity, code, message, path };
}

/**
 * Validação de domínio independente do Zod. Distingue dados pendentes (o
 * usuário ainda está editando) de dados inválidos (precisam ser corrigidos).
 * Nenhum resultado é produzido enquanto o status não for "complete".
 */
export function validateVikorProblem(problem: VikorProblem): ValidationReport {
  const issues: VikorIssue[] = [];
  let weightSum: number | null = null;
  let normalizedWeights: Record<string, number> | null = null;

  const alternativeIds = new Set<string>();
  problem.alternatives.forEach((alternative, index) => {
    if (!alternative.id.trim()) {
      issues.push(
        issue("error", "alternative-id-empty", "Há uma alternativa com id vazio.", `alternatives.${index}.id`),
      );
    }
    if (alternativeIds.has(alternative.id)) {
      issues.push(
        issue(
          "error",
          "alternative-id-duplicate",
          `O id da alternativa "${alternative.name || alternative.id}" está duplicado.`,
          `alternatives.${index}.id`,
        ),
      );
    }
    alternativeIds.add(alternative.id);
    if (!alternative.name.trim()) {
      issues.push(
        issue(
          "pending",
          "alternative-name-missing",
          `Informe o nome da alternativa ${index + 1}.`,
          `alternatives.${index}.name`,
        ),
      );
    }
  });

  const criterionIds = new Set<string>();
  problem.criteria.forEach((criterion, index) => {
    if (!criterion.id.trim()) {
      issues.push(
        issue("error", "criterion-id-empty", "Há um critério com id vazio.", `criteria.${index}.id`),
      );
    }
    if (criterionIds.has(criterion.id)) {
      issues.push(
        issue(
          "error",
          "criterion-id-duplicate",
          `O id do critério "${criterion.name || criterion.id}" está duplicado.`,
          `criteria.${index}.id`,
        ),
      );
    }
    criterionIds.add(criterion.id);

    if (!criterion.name.trim()) {
      issues.push(
        issue(
          "pending",
          "criterion-name-missing",
          `Informe o nome do critério ${index + 1}.`,
          `criteria.${index}.name`,
        ),
      );
    }

    if (criterion.weight === null) {
      issues.push(
        issue(
          "pending",
          "criterion-weight-missing",
          `Informe o peso do critério "${criterion.name || index + 1}".`,
          `criteria.${index}.weight`,
        ),
      );
      return;
    }

    if (!Number.isFinite(criterion.weight)) {
      issues.push(
        issue(
          "error",
          "criterion-weight-not-finite",
          `O peso do critério "${criterion.name || index + 1}" deve ser finito.`,
          `criteria.${index}.weight`,
        ),
      );
      return;
    }

    if (criterion.weight < 0) {
      issues.push(
        issue(
          "error",
          "criterion-weight-negative",
          `O peso do critério "${criterion.name || index + 1}" não pode ser negativo.`,
          `criteria.${index}.weight`,
        ),
      );
    }
  });

  if (problem.criteria.length === 0) {
    issues.push(
      issue(
        "pending",
        "criteria-empty",
        "Adicione pelo menos um critério para iniciar o cálculo.",
        "criteria",
      ),
    );
  }

  if (problem.alternatives.length === 0) {
    issues.push(
      issue(
        "pending",
        "alternatives-empty",
        "Adicione pelo menos duas alternativas para formar o ranking.",
        "alternatives",
      ),
    );
  } else if (problem.alternatives.length === 1) {
    issues.push(
      issue(
        "pending",
        "alternatives-one",
        "Adicione mais uma alternativa: o ranking VIKOR exige pelo menos duas.",
        "alternatives",
      ),
    );
  }

  const allWeightsPresent =
    problem.criteria.length > 0 &&
    problem.criteria.every(
      (criterion) => criterion.weight !== null && Number.isFinite(criterion.weight),
    );
  const allWeightsNonNegative =
    allWeightsPresent &&
    problem.criteria.every(
      (criterion) => (criterion.weight as number) >= 0,
    );

  if (allWeightsPresent) {
    const sum = problem.criteria.reduce(
      (total, criterion) => total + (criterion.weight as number),
      0,
    );
    weightSum = sum;

    if (!Number.isFinite(sum) || sum <= 0) {
      issues.push(
        issue(
          "error",
          "weights-sum-zero",
          "A soma dos pesos deve ser positiva. Ajuste os pesos informados.",
          "criteria",
        ),
      );
    } else if (allWeightsNonNegative) {
      normalizedWeights = Object.fromEntries(
        problem.criteria.map((criterion) => [
          criterion.id,
          (criterion.weight as number) / sum,
        ]),
      );
    }
  }

  problem.alternatives.forEach((alternative) => {
    const row = problem.performance[alternative.id];
    if (!row) {
      issues.push(
        issue(
          "pending",
          "performance-row-missing",
          `Preencha os desempenhos da alternativa "${alternative.name || alternative.id}".`,
          `performance.${alternative.id}`,
        ),
      );
      return;
    }

    problem.criteria.forEach((criterion) => {
      const value = row[criterion.id];
      if (value === undefined || value === null) {
        issues.push(
          issue(
            "pending",
            "performance-cell-missing",
            `Preencha o desempenho de "${alternative.name || alternative.id}" em "${criterion.name || criterion.id}".`,
            `performance.${alternative.id}.${criterion.id}`,
          ),
        );
      } else if (!Number.isFinite(value)) {
        issues.push(
          issue(
            "error",
            "performance-not-finite",
            `O desempenho de "${alternative.name || alternative.id}" em "${criterion.name || criterion.id}" deve ser finito.`,
            `performance.${alternative.id}.${criterion.id}`,
          ),
        );
      }
    });
  });

  if (problem.v === null) {
    issues.push(
      issue("pending", "v-missing", "Defina o parâmetro v entre 0 e 1.", "v"),
    );
  } else if (!Number.isFinite(problem.v) || problem.v < 0 || problem.v > 1) {
    issues.push(
      issue("error", "v-out-of-range", "O parâmetro v deve ser um número entre 0 e 1.", "v"),
    );
  }

  const hasError = issues.some((item) => item.severity === "error");
  const status = hasError ? "invalid" : issues.length > 0 ? "incomplete" : "complete";

  return {
    status,
    issues,
    weightSum,
    normalizedWeights,
  };
}

/**
 * Estatísticas de superfície usadas para destacar melhor/pior na matriz,
 * inclusive enquanto o cenário está incompleto.
 */
export function getCriterionSurfaceStats(
  problem: VikorProblem,
): Record<string, CriterionSurfaceStats> {
  const result: Record<string, CriterionSurfaceStats> = {};

  problem.criteria.forEach((criterion) => {
    const values = problem.alternatives.map(
      (alternative) => problem.performance[alternative.id]?.[criterion.id],
    );
    const complete = values.every(
      (value): value is number => value !== undefined && value !== null && Number.isFinite(value),
    );

    if (!complete) {
      result[criterion.id] = {
        criterionId: criterion.id,
        best: null,
        worst: null,
        constant: false,
        complete: false,
      };
      return;
    }

    const numericValues = values as number[];
    const best =
      criterion.direction === "max"
        ? Math.max(...numericValues)
        : Math.min(...numericValues);
    const worst =
      criterion.direction === "max"
        ? Math.min(...numericValues)
        : Math.max(...numericValues);
    const scale = Math.max(1, ...numericValues.map((value) => Math.abs(value)));

    result[criterion.id] = {
      criterionId: criterion.id,
      best,
      worst,
      constant: nearlyZero(best - worst, scale),
      complete: true,
    };
  });

  return result;
}
