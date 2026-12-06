/**
 * Constantes e comparações numéricas compartilhadas pelo motor, validação e UI.
 * Resultados decimais nunca são comparados com igualdade estrita.
 */
export const EPSILON = 1e-9;

/**
 * Compara dois números com tolerância relativa (e piso absoluto de EPSILON).
 * `scale` pode receber a magnitude esperada do domínio (por exemplo, um valor
 * de 10.000) para que ruído de ponto flutuante não seja confundido com empate.
 */
export function nearlyEqual(a: number, b: number, scale?: number): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  const magnitude =
    scale === undefined ? Math.max(1, Math.abs(a), Math.abs(b)) : Math.max(1, Math.abs(scale));
  return Math.abs(a - b) <= EPSILON * magnitude;
}

/** Indica se um valor é indistinguível de zero na escala informada. */
export function nearlyZero(value: number, scale = 1): boolean {
  if (!Number.isFinite(value)) return false;
  return Math.abs(value) <= EPSILON * Math.max(1, Math.abs(scale));
}
