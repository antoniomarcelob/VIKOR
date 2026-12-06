import { createId } from "@/lib/scenario";
import {
  formatZodError,
  scenarioCollectionSchema,
  scenarioFileSchema,
  vikorProblemSchema,
} from "@/lib/validation";
import type { ImportResult, ScenarioFile, VikorProblem } from "@/types/vikor";

const MAX_IMPORT_BYTES = 2_000_000;

export class ScenarioImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ScenarioImportError";
  }
}

export function serializeScenarioFile(scenarios: VikorProblem[]): string {
  const payload: ScenarioFile = {
    app: "vikor",
    version: 1,
    exportedAt: new Date().toISOString(),
    scenarios,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseScenarioFile(text: string): ImportResult {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    throw new ScenarioImportError("O arquivo excede o limite de 2 MB.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw new ScenarioImportError("O arquivo não contém um JSON válido.");
  }

  if (Array.isArray(parsed)) {
    const result = scenarioCollectionSchema.safeParse(parsed);
    if (!result.success) {
      throw new ScenarioImportError(`JSON inválido: ${formatZodError(result.error)}`);
    }
    return { scenarios: result.data, format: "json" };
  }

  if (typeof parsed === "object" && parsed !== null && "scenarios" in parsed) {
    const result = scenarioFileSchema.safeParse(parsed);
    if (!result.success) {
      throw new ScenarioImportError(`JSON inválido: ${formatZodError(result.error)}`);
    }
    return { scenarios: result.data.scenarios, format: "json" };
  }

  const single = vikorProblemSchema.safeParse(parsed);
  if (!single.success) {
    throw new ScenarioImportError(
      `JSON inválido: ${formatZodError(single.error)}. Exporte um arquivo por esta aplicação.`,
    );
  }

  return { scenarios: [single.data], format: "json" };
}

function escapeCsv(value: string | number | null): string {
  if (value === null) return "";
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * CSV largo e legível: metadados, critérios e a matriz de desempenhos.
 * Apenas entradas são exportadas.
 */
export function serializeScenarioCsv(problem: VikorProblem): string {
  const rows: Array<Array<string | number | null>> = [
    ["VIKOR_CSV_V1"],
    ["Scenario ID", problem.id],
    ["Scenario Name", problem.name],
    ["v", problem.v],
    [],
    ["Criterion ID", "Criterion Name", "Direction", "Weight"],
  ];

  problem.criteria.forEach((criterion) => {
    rows.push([
      criterion.id,
      criterion.name,
      criterion.direction,
      criterion.weight,
    ]);
  });

  rows.push([]);
  rows.push([
    "Alternative ID",
    "Alternative Name",
    ...problem.criteria.map((criterion) => criterion.id),
  ]);

  problem.alternatives.forEach((alternative) => {
    rows.push([
      alternative.id,
      alternative.name,
      ...problem.criteria.map(
        (criterion) => problem.performance[alternative.id]?.[criterion.id] ?? null,
      ),
    ]);
  });

  return `\uFEFF${rows.map((row) => row.map(escapeCsv).join(",")).join("\n")}`;
}

/** Parser CSV com suporte a aspas, vírgulas e quebras de linha em campos. */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const source = text.replace(/^\uFEFF/, "");

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];

    if (inQuotes) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += character;
      }
      continue;
    }

    if (character === '"') {
      inQuotes = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (character === "\r") {
      if (source[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function csvNumber(value: string | undefined): number | null {
  const trimmed = (value ?? "").trim();
  if (trimmed === "") return null;
  return Number(trimmed.replace(",", "."));
}

function normalizeHeader(value: string | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

/** Importa o formato CSV produzido por `serializeScenarioCsv`. */
export function parseScenarioCsv(text: string): ImportResult {
  if (new Blob([text]).size > MAX_IMPORT_BYTES) {
    throw new ScenarioImportError("O arquivo excede o limite de 2 MB.");
  }

  const rows = parseCsvRows(text);
  let scenarioId: string | null = null;
  let scenarioName: string | null = null;
  let v: number | null = null;
  let criterionHeaderIndex = -1;
  let alternativeHeaderIndex = -1;

  const isSectionHeader = (row: string[] | undefined, expected: string[]): boolean => {
    if (!row) return false;
    return expected.every(
      (label, index) => normalizeHeader(row[index]) === normalizeHeader(label),
    );
  };
  const isBlankRow = (row: string[] | undefined): boolean =>
    !row || row.every((cell) => cell.trim() === "");

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row) continue;

    if (
      isSectionHeader(row, ["Criterion ID", "Criterion Name", "Direction", "Weight"])
    ) {
      criterionHeaderIndex = index;
      continue;
    }

    // O cabeçalho de alternativas é uma seção própria no formato exportado:
    // ele vem depois da linha vazia que encerra a lista de critérios. A posição
    // evita tratar um registro com esses mesmos valores como cabeçalho.
    if (
      criterionHeaderIndex >= 0 &&
      index > criterionHeaderIndex &&
      isBlankRow(rows[index - 1]) &&
      normalizeHeader(row[0]) === "alternative id" &&
      normalizeHeader(row[1]) === "alternative name"
    ) {
      alternativeHeaderIndex = index;
      continue;
    }

    // Metadados apenas antes da seção de critérios.
    if (criterionHeaderIndex < 0) {
      const label = normalizeHeader(row[0]);
      const value = row[1] ?? "";
      if (label === "scenario id") {
        scenarioId = value.trim();
      } else if (label === "scenario name") {
        scenarioName = value;
      } else if (label === "v") {
        v = csvNumber(value);
      }
    }
  }

  if (scenarioId === null || criterionHeaderIndex < 0 || alternativeHeaderIndex < 0) {
    throw new ScenarioImportError(
      "O CSV não segue o formato exportado pela aplicação (Scenario ID, Criterion ID e Alternative ID).",
    );
  }

  const criteria: VikorProblem["criteria"] = [];
  for (let index = criterionHeaderIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    // A seção de critérios termina no cabeçalho de alternativas já localizado,
    // não por conteúdo: um critério pode ter id/nome iguais a esses rótulos.
    if (index === alternativeHeaderIndex) break;
    if (!row || row.every((cell) => cell.trim() === "")) break;
    const id = (row[0] ?? "").trim();
    if (!id) break;
    const direction = (row[2] ?? "").trim();
    if (direction !== "max" && direction !== "min") {
      throw new ScenarioImportError(
        `Direção inválida para o critério ${id}: use "max" ou "min".`,
      );
    }
    criteria.push({
      id,
      name: row[1] ?? "",
      direction,
      weight: csvNumber(row[3]),
    });
  }

  const alternativeHeader = rows[alternativeHeaderIndex] ?? [];
  if (alternativeHeader.length < 2) {
    throw new ScenarioImportError("O cabeçalho de alternativas do CSV está incompleto.");
  }

  const criteriaIdsInHeader = alternativeHeader
    .slice(2)
    .map((cell) => cell.trim())
    .filter(Boolean);

  const alternatives: VikorProblem["alternatives"] = [];
  const performance: VikorProblem["performance"] = {};

  for (let index = alternativeHeaderIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (!row || row.every((cell) => cell.trim() === "")) break;
    const id = (row[0] ?? "").trim();
    if (!id) break;
    alternatives.push({ id, name: row[1] ?? "" });
    const rowValues: Record<string, number | null> = {};
    criteriaIdsInHeader.forEach((criterionId, criterionIndex) => {
      rowValues[criterionId] = csvNumber(row[criterionIndex + 2]);
    });
    performance[id] = rowValues;
  }

  const candidate: VikorProblem = {
    id: scenarioId,
    name: scenarioName ?? "",
    alternatives,
    criteria,
    performance,
    v,
  };

  const parsed = vikorProblemSchema.safeParse(candidate);
  if (!parsed.success) {
    throw new ScenarioImportError(`CSV inválido: ${formatZodError(parsed.error)}`);
  }

  return { scenarios: [parsed.data], format: "csv" };
}

export function parseImportFile(text: string, filename: string): ImportResult {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".csv")) return parseScenarioCsv(text);
  if (lower.endsWith(".json")) return parseScenarioFile(text);
  return text.trimStart().startsWith("{") || text.trimStart().startsWith("[")
    ? parseScenarioFile(text)
    : parseScenarioCsv(text);
}

export function mergeImportedScenarios(
  existing: VikorProblem[],
  imported: VikorProblem[],
): VikorProblem[] {
  const ids = new Set(existing.map((scenario) => scenario.id));
  const names = new Set(existing.map((scenario) => scenario.name.trim().toLowerCase()));
  const merged = [...existing];

  imported.forEach((scenario) => {
    const id = ids.has(scenario.id) ? createId("cenario") : scenario.id;
    ids.add(id);
    const normalizedName = scenario.name.trim().toLowerCase();
    let name = scenario.name;
    if (names.has(normalizedName)) {
      const base = scenario.name.trim() || "Cenário sem nome";
      let counter = 2;
      name = `${base} (${counter})`;
      while (names.has(name.trim().toLowerCase())) {
        counter += 1;
        name = `${base} (${counter})`;
      }
    }
    names.add(name.trim().toLowerCase());
    merged.push(id === scenario.id && name === scenario.name ? scenario : { ...scenario, id, name });
  });

  return merged;
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  if (typeof document === "undefined") return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function safeFilename(name: string, fallback: string): string {
  const safe = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return safe || fallback;
}
