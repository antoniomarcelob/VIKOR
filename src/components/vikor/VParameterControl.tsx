"use client";

import { SlidersHorizontal } from "lucide-react";
import { useId } from "react";

import { nearlyEqual } from "@/lib/numeric";
import { describeVSliderValue } from "@/lib/v-parameter";
import type { VikorProblem } from "@/types/vikor";

import type { UpdateProblem } from "./shared";
import { NumericInput } from "./ui/NumericInput";

function vExplanation(v: number | null): string {
  if (v === null) {
    return "Defina v para controlar a mistura entre a distância agregada S e a pior lacuna R.";
  }
  if (!Number.isFinite(v)) {
    return "O v informado não é um número finito; ajuste o valor para calcular.";
  }
  if (v < 0 || v > 1) {
    return "O v informado está fora do intervalo de 0 a 1; ajuste o valor para calcular o ranking.";
  }
  if (nearlyEqual(v, 0, 1)) {
    return "Com v = 0, o índice usa somente R: o critério de oposição (minimax) domina a decisão.";
  }
  if (nearlyEqual(v, 1, 1)) {
    return "Com v = 1, o índice usa somente S: a distância agregada domina a decisão.";
  }
  if (v < 0.5) {
    return "v abaixo de 0,5 dá mais peso a R, valorizando a alternativa com a menor pior lacuna.";
  }
  if (v > 0.5) {
    return "v acima de 0,5 dá mais peso a S, valorizando a maior parte das distâncias favoráveis.";
  }
  return "v = 0,5 equilibra a maioria (S) e a oposição (R); é o ponto de partida usual do VIKOR.";
}

export function VParameterControl({
  problem,
  updateProblem,
  numericInputId,
}: {
  problem: VikorProblem;
  updateProblem: UpdateProblem;
  numericInputId: string;
}) {
  const id = useId();
  const sliderId = `${id}-slider`;
  const vValue = problem.v;
  // The range input cannot represent invalid values; keep the model untouched
  // and use a defensive display value while its accessible text reports v faithfully.
  const sliderValue =
    vValue === null || !Number.isFinite(vValue) ? 0.5 : Math.min(1, Math.max(0, vValue));
  const vAriaText = describeVSliderValue(vValue, sliderValue);
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-xl border border-navy-200 bg-navy-50/70 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-navy-800" />
          <div>
            <h3 id={`${id}-heading`} className="text-sm font-bold text-navy-950">
              Ajuste o peso da maioria · v
            </h3>
            <p className="text-xs text-navy-700/75">
              Em Resultado, altere v e acompanhe recomendação e condições em tempo real.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={numericInputId} className="text-xs font-semibold text-navy-700">
            Valor atual: v =
          </label>
          <NumericInput
            id={numericInputId}
            value={problem.v}
            onChange={(v) => updateProblem((current) => ({ ...current, v }))}
            ariaLabel="Valor atual do parâmetro v entre zero e um"
            describedBy={`${id}-explanation`}
            className="w-20 bg-white text-right tabular-nums"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <span className="w-5 text-[10px] font-semibold text-navy-600">0</span>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={sliderValue}
          onChange={(event) =>
            updateProblem((current) => ({
              ...current,
              v: Number(event.target.value),
            }))
          }
          aria-label="Controle deslizante do parâmetro v entre zero e um"
          aria-valuetext={vAriaText}
          aria-describedby={`${id}-explanation`}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-navy-200 accent-teal-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
        />
        <span className="w-5 text-right text-[10px] font-semibold text-navy-600">1</span>
      </div>
      <div className="mt-1 flex justify-between px-8 text-[10px] font-medium text-navy-600/70">
        <span>mais peso em R (oposição)</span>
        <span>equilíbrio</span>
        <span>mais peso em S (maioria)</span>
      </div>

      <p
        id={`${id}-explanation`}
        className="mt-3 rounded-lg border border-navy-200/70 bg-white/70 px-3 py-2 text-xs leading-5 text-navy-900"
      >
        {vExplanation(problem.v)}
      </p>
    </section>
  );
}
