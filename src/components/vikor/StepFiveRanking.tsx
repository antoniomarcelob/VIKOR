"use client";

import { ArrowRight, Scale } from "lucide-react";

import { formatDecimal, formatFormulaNumber, formatV } from "@/lib/format";
import { nearlyEqual, nearlyZero } from "@/lib/numeric";
import type { VikorEvaluation, VikorProblem } from "@/types/vikor";

import { alternativeName, joinNames } from "./shared";
import { Badge } from "./ui/Badge";
import { Formula } from "./ui/Formula";
import { IncompleteNotice } from "./ui/Notice";

export function StepFiveRanking({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;
  const vValue = problem.v;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-navy-200 bg-navy-50/70 px-3 py-2.5 text-xs text-navy-900">
        v usado ={" "}
        <strong className="tabular-nums">
          {problem.v === null ? "—" : String(problem.v).replace(".", ",")}
        </strong>
        ; ajuste em{" "}
        <strong>Resultado</strong>.
      </div>

      {!result ? (
        <>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Índice VIKOR
            </p>
            <Formula
              block
              className="mt-1.5"
              ariaLabel="Q i igual a v vezes S i menos S mais sobre S menos menos S mais, mais um menos v vezes R i menos R mais sobre R menos menos R mais."
              math={
                "Q_i = v\\,\\dfrac{S_i-S^{+}}{S^{-}-S^{+}} + (1-v)\\,\\dfrac{R_i-R^{+}}{R^{-}-R^{+}}"
              }
            />
          </div>
          <IncompleteNotice status={evaluation.status} issues={evaluation.validation.issues} />
        </>
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: "S⁺ · menor S",
                value: result.extremes.sBest,
                ids: result.extremes.sBestIds,
                tone: "teal" as const,
              },
              {
                label: "S⁻ · maior S",
                value: result.extremes.sWorst,
                ids: result.extremes.sWorstIds,
                tone: "navy" as const,
              },
              {
                label: "R⁺ · menor R",
                value: result.extremes.rBest,
                ids: result.extremes.rBestIds,
                tone: "green" as const,
              },
              {
                label: "R⁻ · maior R",
                value: result.extremes.rWorst,
                ids: result.extremes.rWorstIds,
                tone: "amber" as const,
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-3 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                    {item.label}
                  </p>
                  <Badge tone={item.tone}>{formatDecimal(item.value, 4)}</Badge>
                </div>
                <p className="mt-1.5 truncate text-xs text-slate-600">
                  {joinNames(item.ids.map((id) => alternativeName(problem, id)))}
                </p>
              </div>
            ))}
          </div>

          <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Ranking por Q crescente com posições de S e R e desempate visual
              </caption>
              <thead>
                <tr className="bg-slate-50 text-[10px] uppercase tracking-[0.1em] text-slate-500">
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                    Ordem
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">
                    Alternativa
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    S
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    #S
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    R
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    #R
                  </th>
                  <th scope="col" className="min-w-36 px-3 py-2.5 text-right font-semibold">
                    Q
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.ranked.map((score) => {
                  const index = problem.alternatives.findIndex(
                    (alternative) => alternative.id === score.alternativeId,
                  );
                  const tieCount = result.ranked.filter(
                    (candidate) => candidate.qTieGroup === score.qTieGroup,
                  ).length;
                  const isTop = score.qRank === 1;
                  return (
                    <tr key={score.alternativeId} className={isTop ? "bg-teal-50/55" : "bg-white"}>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-bold text-slate-700">
                          {score.qRank}º
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-800">
                            {alternativeName(problem, score.alternativeId)}
                          </span>
                          {tieCount > 1 ? <Badge tone="amber">empate em Q</Badge> : null}
                        </div>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          A{index + 1} · desempate visual por S, depois R
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                        {formatDecimal(score.s, 6)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-400">
                        {score.sRank}º
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                        {formatDecimal(score.r, 6)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-400">
                        {score.rRank}º
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          <span className="font-bold tabular-nums text-navy-900">
                            {formatDecimal(score.q, 6)}
                          </span>
                          <div
                            className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100"
                            aria-hidden="true"
                          >
                            <div
                              className="h-full rounded-full bg-teal-500"
                              style={{
                                width: `${Math.min(100, Math.max(0, score.q * 100))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <Scale aria-hidden="true" className="h-4 w-4 text-teal-700" />
                <h3 className="text-sm font-bold text-slate-900">Q em escala comparável</h3>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Q mínimo é a melhor posição. Barras usam a escala 0–1 do índice.
              </p>
              <div className="mt-3 space-y-2.5">
                {result.ranked.map((score) => (
                  <div key={score.alternativeId}>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-medium text-slate-600">
                        {alternativeName(problem, score.alternativeId)}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-800">
                        {formatDecimal(score.q, 6)}
                      </span>
                    </div>
                    <div
                      className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-teal-600 to-teal-400"
                        style={{ width: `${Math.min(100, Math.max(0, score.q * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
                Como a ordenação é formada
              </p>
              <ol className="mt-2 space-y-2 text-xs leading-5 text-slate-600">
                <li className="flex gap-2">
                  <span className="font-bold text-slate-400">1.</span>
                  Q crescente é o critério principal. Q menor ocupa posição melhor.
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-slate-400">2.</span>
                  Se Q é matematicamente empatado, S menor vem antes; se S também empata, R menor
                  vem antes.
                </li>
                <li className="flex gap-2">
                  <span className="font-bold text-slate-400">3.</span>
                  Esse desempate é apenas visual. C1 e C2 usam os grupos matemáticos de Q, S e R,
                  não a ordem visual.
                </li>
              </ol>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Substituição dos valores em Q (v = {formatV(problem.v)})
            </h3>
            <div className="grid gap-2 xl:grid-cols-2">
              {result.ranked.map((score) => {
                const sZero = nearlyZero(
                  result.extremes.sWorst - result.extremes.sBest,
                  Math.max(
                    1,
                    Math.abs(result.extremes.sBest),
                    Math.abs(result.extremes.sWorst),
                  ),
                );
                const rZero = nearlyZero(
                  result.extremes.rWorst - result.extremes.rBest,
                  Math.max(
                    1,
                    Math.abs(result.extremes.rBest),
                    Math.abs(result.extremes.rWorst),
                  ),
                );
                const sTerm = sZero
                  ? "0"
                  : `\\dfrac{${formatFormulaNumber(score.s)} - ${formatFormulaNumber(
                      result.extremes.sBest,
                    )}}{${formatFormulaNumber(result.extremes.sWorst)} - ${formatFormulaNumber(
                      result.extremes.sBest,
                    )}}`;
                const rTerm = rZero
                  ? "0"
                  : `\\dfrac{${formatFormulaNumber(score.r)} - ${formatFormulaNumber(
                      result.extremes.rBest,
                    )}}{${formatFormulaNumber(result.extremes.rWorst)} - ${formatFormulaNumber(
                      result.extremes.rBest,
                    )}}`;
                return (
                  <div
                    key={score.alternativeId}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <p className="mb-1 text-[11px] font-semibold text-slate-500">
                      {alternativeName(problem, score.alternativeId)}
                      {sZero ? " · termo S = 0 (amplitude nula)" : ""}
                      {rZero ? " · termo R = 0 (amplitude nula)" : ""}
                    </p>
                    <Formula
                      block
                      ariaLabel={`Q de ${alternativeName(problem, score.alternativeId)} é ${formatDecimal(score.q, 6)}, com v igual a ${formatV(problem.v)}, S igual a ${formatDecimal(score.s, 6)} e R igual a ${formatDecimal(score.r, 6)}.`}
                      math={`Q_i = ${formatFormulaNumber(vValue ?? 0.5)} \\cdot ${sTerm} + ${formatFormulaNumber(
                        1 - (vValue ?? 0.5),
                      )} \\cdot ${rTerm} = ${formatFormulaNumber(score.q)}`}
                    />
                  </div>
                );
              })}
            </div>
            <p className="flex items-start gap-1.5 text-xs leading-5 text-slate-500">
              <ArrowRight aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              As fórmulas mostram os valores completos do motor; a interface arredonda somente a
              exibição. Termos com denominador zero são definidos como zero.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
