/** Formatação apenas para exibição; nenhum arredondamento é aplicado ao motor. */

export function formatDecimal(value: number, digits = 6): string {
  if (!Number.isFinite(value)) return "—";
  const rounded = Number(value.toFixed(digits));
  return Object.is(rounded, -0) ? "0" : String(rounded);
}

/** Números para dentro de fórmulas KaTeX, com ponto decimal. */
export function formatFormulaNumber(value: number, digits = 9): string {
  return formatDecimal(value, digits);
}

/** Quantidades de entrada, com separador de milhar em português. */
export function formatQuantity(value: number, digits = 4): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: digits,
  }).format(value);
}

export function formatPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "—";
  return `${formatDecimal(value * 100, digits)}%`;
}

export function formatV(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return value.toFixed(2);
}

export function formatEditableNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "";
  return Object.is(value, -0) ? "0" : String(value);
}

export function parseEditableNumber(raw: string): number | null {
  const normalized = raw.trim().replace(/\s/g, "").replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}
