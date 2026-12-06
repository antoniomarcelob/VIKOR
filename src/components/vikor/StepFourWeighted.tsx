"use client";

import { ArrowRight, Layers3 } from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDecimal, formatFormulaNumber } from "@/lib/format";
import { nearlyEqual } from "@/lib/numeric";
import type { VikorEvaluation, VikorProblem } from "@/types/vikor";

import { Badge } from "./ui/Badge";
import { Formula } from "./ui/Formula";
import { IncompleteNotice } from "./ui/Notice";

export function StepFourWeighted({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;
  const allWeighted = result
    ? result.scores.flatMap((score) => Object.values(score.weightedDeviations))
    : [];
  const maxWeighted = allWeighted.length > 0 ? Math.max(...allWeighted) : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Desvio ponderado
          </p>
          <Formula
            block
            className="mt-1.5"
            ariaLabel="t i j é w j normalizado vezes d i j."
            math={"t_{ij} = w_j^{\\text{norm}}\\, d_{ij}"}
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Cada desvio recebe o peso efetivamente usado naquele critério.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Agregação
          </p>
          <Formula
            block
            className="mt-1.5"
            ariaLabel="S i é a soma dos t i j; R i é o máximo dos t i j."
            math={"S_i = \\sum_{j=1}^{n} t_{ij}, \\qquad R_i = \\max_j\\, t_{ij}"}
          />
          <p className="mt-2 text-xs leading-5 text-slate-500">
            <strong>S</strong> acumula todas as distâncias; <strong>R</strong> destaca a pior
            lacuna individual. R não é uma soma.
          </p>
        </div>
      </div>

      {!result ? (
        <IncompleteNotice status={evaluation.status} issues={evaluation.validation.issues} />
      ) : (
        <>
          <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Desvios ponderados, soma S, máximo R e critério responsável por R
              </caption>
              <thead>
                <tr className="bg-slate-50">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 min-w-40 border-b border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500"
                  >
                    Alternativa
                  </th>
                  {problem.criteria.map((criterion, index) => (
                    <th
                      key={criterion.id}
                      scope="col"
                      className="min-w-32 border-b border-l border-slate-200 px-3 py-2.5 text-right align-top"
                    >
                      <span className="block max-w-32 truncate font-semibold text-slate-700">
                        {criterion.name.trim() || `Critério ${index + 1}`}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-normal text-slate-400">
                        w = {formatDecimal(result.normalizedWeights[criterion.id], 4)}
                      </span>
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="min-w-24 border-b border-l border-slate-200 bg-teal-50/70 px-3 py-2.5 text-right font-semibold text-teal-900"
                  >
                    S
                  </th>
                  <th
                    scope="col"
                    className="min-w-24 border-b border-l border-slate-200 bg-amber-50/70 px-3 py-2.5 text-right font-semibold text-amber-900"
                  >
                    R
                  </th>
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
                      {problem.criteria.map((criterion) => (
                        <td
                          key={`${alternative.id}:${criterion.id}`}
                          className="border-l border-slate-100 px-3 py-2.5 text-right tabular-nums text-slate-700"
                        >
                          {formatDecimal(score.weightedDeviations[criterion.id], 6)}
                        </td>
                      ))}
                      <td className="border-l border-slate-100 bg-teal-50/45 px-3 py-2.5 text-right font-bold tabular-nums text-teal-900">
                        {formatDecimal(score.s, 6)}
                      </td>
                      <td className="border-l border-slate-100 bg-amber-50/45 px-3 py-2.5 text-right font-bold tabular-nums text-amber-900">
                        {formatDecimal(score.r, 6)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            {problem.alternatives.map((alternative, alternativeIndex) => {
              const score = result.scoresById[alternative.id];
              const sTerms = problem.criteria.map((criterion) => {
                const weight = result.normalizedWeights[criterion.id];
                const deviation = score.deviations[criterion.id];
                return `${formatFormulaNumber(weight)}\\,( ${formatFormulaNumber(deviation)} )`;
              });
              const weightedTerms = problem.criteria.map((criterion) =>
                formatFormulaNumber(score.weightedDeviations[criterion.id]),
              );

              return (
                <div
                  key={alternative.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-50 text-[11px] font-bold text-navy-800">
                        {alternativeIndex + 1}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">
                        {alternative.name.trim() || `Alternativa ${alternativeIndex + 1}`}
                      </h3>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge tone="teal">S = {formatDecimal(score.s, 6)}</Badge>
                      <Badge tone="amber">R = {formatDecimal(score.r, 6)}</Badge>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    {problem.criteria.map((criterion) => {
                      const weighted = score.weightedDeviations[criterion.id];
                      const isMax = nearlyEqual(
                        weighted,
                        score.r,
                        Math.max(1, Math.abs(score.r)),
                      );
                      const width =
                        maxWeighted > 0
                          ? Math.min(100, Math.max(0, (weighted / maxWeighted) * 100))
                          : 0;
                      return (
                        <div key={criterion.id}>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate font-medium text-slate-600">
                              {criterion.name.trim() || "Critério sem nome"}
                            </span>
                            <span className="shrink-0 tabular-nums text-slate-500">
                              {formatDecimal(result.normalizedWeights[criterion.id], 4)} ×{" "}
                              {formatDecimal(score.deviations[criterion.id], 4)} ={" "}
                              <strong className="text-slate-800">{formatDecimal(weighted, 6)}</strong>
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5">
                            <div
                              className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
                              aria-hidden="true"
                            >
                              <div
                                className={cn(
                                  "h-full rounded-full",
                                  isMax ? "bg-amber-400" : "bg-teal-500",
                                )}
                                style={{ width: `${width}%` }}
                              />
                            </div>
                            {isMax ? (
                              <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-semibold text-amber-700">
                                <ArrowRight aria-hidden="true" className="h-3 w-3" />
                                forma R
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 space-y-1 rounded-lg bg-slate-50 px-3 py-2">
                    <Formula
                      block
                      ariaLabel={`S ${alternativeIndex + 1} igual a ${formatDecimal(score.s, 6)}.`}
                      math={`S_{${alternativeIndex + 1}} = ${sTerms.join(" + ")} = ${formatFormulaNumber(
                        score.s,
                      )}`}
                    />
                    <Formula
                      block
                      ariaLabel={`R ${alternativeIndex + 1} igual ao máximo ${formatDecimal(score.r, 6)}.`}
                      math={`R_{${alternativeIndex + 1}} = \\max(${weightedTerms.join(
                        ",\\,",
                      )}) = ${formatFormulaNumber(score.r)}`}
                    />
                  </div>
                  <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-slate-500">
                    <Layers3 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {(() => {
                      const rNames = problem.criteria
                        .filter((criterion) => score.rCriterionIds.includes(criterion.id))
                        .map((criterion) => criterion.name.trim() || "sem nome");
                      const label = rNames.length > 1 ? "Os critérios" : "O critério";
                      return (
                        <>
                          {label}{" "}
                          <strong className="text-slate-700">{rNames.join("; ") || "sem nome"}</strong>{" "}
                          {rNames.length > 1 ? "empatam e definem R (dentro da tolerância)." : "define R."}
                        </>
                      );
                    })()}{" "}
                    A barra é relativa ao maior desvio ponderado do cenário.
                  </p>
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-5 text-slate-500">
            O motor guarda S e R completos; os valores acima são apenas formatados para leitura. As
            substituições mostram peso × desvio antes da soma.
          </p>
        </>
      )}
    </div>
  );
}
