import { formatV } from "@/lib/format";

/**
 * Formata o valor informado de v para mensagens acessíveis sem arredondar
 * para 2 casas (o que esconderia valores fora do intervalo como -0.001).
 */
export function formatVForAnnouncement(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  if (Object.is(value, -0)) return "0";
  return String(value);
}

/**
 * Descreve o estado do controle de v para leitores de tela, distinguindo o
 * valor informado do valor efetivamente exibido pelo slider (clampado).
 */
export function describeVSliderValue(vValue: number | null, sliderValue: number): string {
  const controlValue = formatV(sliderValue);
  if (vValue === null) {
    return `v não definido; o controle mostra ${controlValue}.`;
  }
  if (!Number.isFinite(vValue)) {
    return `v informado não é finito; o controle mostra ${controlValue}.`;
  }
  if (vValue < 0 || vValue > 1) {
    return `v informado igual a ${formatVForAnnouncement(vValue)}, fora do intervalo de 0 a 1; o controle mostra ${controlValue}, no limite permitido.`;
  }
  return `v igual a ${formatVForAnnouncement(vValue)}.`;
}
