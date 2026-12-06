"use client";

import { ArrowDown, ArrowUp } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDecimal, formatFormulaNumber } from "@/lib/format";
import type { VikorEvaluation, VikorProblem } from "@/types/vikor";

import { joinNames } from "./shared";
import { Badge } from "./ui/Badge";
import { Formula } from "./ui/Formula";
import { IncompleteNotice } from "./ui/Notice";

function barTone(value: number): string {
  if (value <= 0.25) return "bg-teal-500";
  if (value <= 0.6) return "bg-amber-400";
  return "bg-rose-400";
}

export function StepThreeDeviations({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;
  const constantCriteria = result
    ? problem.criteria.filter((criterion) => result.ideals[criterion.id]?.constant)
    : [];

  return (
    <div className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <Badge tone="teal">
            <ArrowUp aria-hidden="true" className="h-3 w-3" />
            direção max
          </Badge>
          <Formula
            block
            className="mt-2"
            ariaLabel="d i j é f j mais menos x i j, dividido por f j mais menos f j menos."
            math={"d_{ij} = \\dfrac{f_j^{+} - x_{ij}}{f_j^{+} - f_j^{-}}"}
          />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <Badge tone="amber">
            <ArrowDown aria-hidden="true" className="h-3 w-3" />
            direção min
          </Badge>
          <Formula
            block
            className="mt-2"
            ariaLabel="d i j é x i j menos f j mais, dividido por f j menos menos f j mais."
            math={"d_{ij} = \\dfrac{x_{ij} - f_j^{+}}{f_j^{-} - f_j^{+}}"}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-6 text-slate-600">
        <p>
          O desvio <strong className="text-slate-800">d_ij</strong> mede o afastamento de uma
          célula em relação ao ideal daquele critério: <strong>0</strong> é o melhor valor
          observado e <strong>1</strong> é o pior. Se o critério for constante, definimos
          d_ij = 0 para todos, sem divisão por denominador nulo.
        </p>
        {constantCriteria.length > 0 ? (
          <p className="mt-2 text-xs text-amber-800">
            Critério(s) constante(s) nesta matriz:{" "}
            <strong>{joinNames(constantCriteria.map((criterion) => criterion.name || "sem nome"))}</strong>
            . Desvios fixados em zero.
          </p>
        ) : null}
      </div>

      {!result ? (
        <IncompleteNotice status={evaluation.status} issues={evaluation.validation.issues} />
      ) : (
        <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">
              Matriz de desvios normalizados com barras proporcionais
            </caption>
            <thead>
              <tr className="bg-slate-50">
                <th
                  scope="col"
                  className="sticky left-0 z-10 min-w-40 border-b border-slate-200 bg-slate-50 px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500"
                >
                  Alternativa
                </th>
                {problem.criteria.map((criterion, index) => (
                  <th
                    key={criterion.id}
                    scope="col"
                    className="min-w-36 border-b border-l border-slate-200 px-3 py-3 text-left align-top"
                  >
                    <span className="block max-w-32 truncate font-semibold text-slate-800">
                      {criterion.name.trim() || `Critério ${index + 1}`}
                    </span>
                    <span className="mt-0.5 block text-[10px] font-normal text-slate-400">
                      d_ij · {criterion.direction}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {problem.alternatives.map((alternative, alternativeIndex) => {
                const score = result.scoresById[alternative.id];
                return (
                  <tr key={alternative.id} className="bg-white">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 min-w-40 border-r border-slate-100 bg-white px-3 py-2.5 text-left font-semibold text-slate-700"
                    >
                      <span className="mr-1.5 text-[10px] font-bold text-slate-400">
                        {alternativeIndex + 1}
                      </span>
                      {alternative.name.trim() || `Alternativa ${alternativeIndex + 1}`}
                    </th>
                    {problem.criteria.map((criterion) => {
                      const deviation = score.deviations[criterion.id];
                      const clamped = Math.min(1, Math.max(0, deviation));
                      return (
                        <td
                          key={`${alternative.id}:${criterion.id}`}
                          className="border-l border-slate-100 px-3 py-2.5 align-middle"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-semibold tabular-nums text-slate-800">
                              {formatDecimal(deviation, 6)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {Math.round(clamped * 100)}%
                            </span>
                          </div>
                          <div
                            className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"
                            aria-hidden="true"
                          >
                            <div
                              className={cn("h-full rounded-full", barTone(clamped))}
                              style={{ width: `${clamped * 100}%` }}
                            />
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {result ? (
        <details className="rounded-xl border border-slate-200 bg-white">
          <summary className="cursor-pointer list-none rounded-xl px-4 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600">
            Ver substituições numéricas de d_ij
            <span className="ml-2 text-xs font-normal text-slate-400">
              valores completos, critério por critério
            </span>
          </summary>
          <div className="grid gap-3 border-t border-slate-100 p-4 lg:grid-cols-2">
            {problem.alternatives.map((alternative, alternativeIndex) => {
              const score = result.scoresById[alternative.id];
              return (
                <div key={alternative.id} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <p className="mb-1 text-[11px] font-semibold text-slate-600">
                    {alternative.name.trim() || `Alternativa ${alternativeIndex + 1}`}
                  </p>
                  <div className="space-y-1.5">
                    {problem.criteria.map((criterion, criterionIndex) => {
                      const ideal = result.ideals[criterion.id];
                      const value = problem.performance[alternative.id]?.[criterion.id] as number;
                      const deviation = score.deviations[criterion.id];
                      const left =
                        criterion.direction === "max"
                          ? `${formatFormulaNumber(ideal.best)} - ${formatFormulaNumber(value)}`
                          : `${formatFormulaNumber(value)} - ${formatFormulaNumber(ideal.best)}`;
                      const right =
                        criterion.direction === "max"
                          ? `${formatFormulaNumber(ideal.best)} - ${formatFormulaNumber(ideal.worst)}`
                          : `${formatFormulaNumber(ideal.worst)} - ${formatFormulaNumber(ideal.best)}`;
                      const math = ideal.constant
                        ? `d_{${alternativeIndex + 1}${criterionIndex + 1}} = 0 \\quad (\\text{critério constante})`
                        : `d_{${alternativeIndex + 1}${criterionIndex + 1}} = \\dfrac{${left}}{${right}} = ${formatFormulaNumber(deviation)}`;
                      const ariaLabel = ideal.constant
                        ? `Desvio d ${alternativeIndex + 1} ${criterionIndex + 1} é zero porque o critério é constante.`
                        : `Desvio d ${alternativeIndex + 1} ${criterionIndex + 1} igual a ${left.replace(' - ', ' menos ')} dividido por ${right.replace(' - ', ' menos ')}, resultado ${formatDecimal(deviation, 6)}.`;
                      return <Formula key={criterion.id} block math={math} ariaLabel={ariaLabel} />;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      ) : null}

      <p className="text-xs leading-5 text-slate-500">
        A barra é apenas leitura visual do desvio: começa em 0 (ideal) e cresce até 1 (anti-ideal).
        O texto ao lado mantém o valor sem arredondamento interno.
      </p>
    </div>
  );
}
