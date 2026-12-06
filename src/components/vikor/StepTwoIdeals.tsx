"use client";

import { ArrowDown, ArrowUp } from "lucide-react";

import { formatFormulaNumber, formatQuantity } from "@/lib/format";
import type { VikorEvaluation, VikorProblem } from "@/types/vikor";

import { Badge } from "./ui/Badge";
import { Formula } from "./ui/Formula";
import { IncompleteNotice } from "./ui/Notice";

export function StepTwoIdeals({
  problem,
  evaluation,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
}) {
  const result = evaluation.result;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex items-center gap-2">
            <Badge tone="teal">
              <ArrowUp aria-hidden="true" className="h-3 w-3" />
              max
            </Badge>
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-slate-600">
              Critério “quanto maior, melhor”
            </h3>
          </div>
          <Formula
            block
            className="mt-2"
            ariaLabel="f j mais é o máximo de x i j; f j menos é o mínimo de x i j."
            math={
              "f_j^{+} = \\max_i x_{ij}, \\qquad f_j^{-} = \\min_i x_{ij}"
            }
          />
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex items-center gap-2">
            <Badge tone="amber">
              <ArrowDown aria-hidden="true" className="h-3 w-3" />
              min
            </Badge>
            <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-slate-600">
              Critério “quanto menor, melhor”
            </h3>
          </div>
          <Formula
            block
            className="mt-2"
            ariaLabel="f j mais é o mínimo de x i j; f j menos é o máximo de x i j."
            math={
              "f_j^{+} = \\min_i x_{ij}, \\qquad f_j^{-} = \\max_i x_{ij}"
            }
          />
        </div>
      </div>

      <p className="text-sm leading-6 text-slate-600">
        <strong className="text-slate-800">f⁺</strong> é o valor ideal (o melhor observado no
        critério) e <strong className="text-slate-800">f⁻</strong> é o anti-ideal (o pior
        observado). A distância entre os dois vira o denominador dos desvios na etapa 3.
      </p>

      {!result ? (
        <IncompleteNotice status={evaluation.status} issues={evaluation.validation.issues} />
      ) : (
        <div className="space-y-4">
          <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Ideais e anti-ideais calculados por critério
              </caption>
              <thead className="bg-slate-50 text-left text-[10px] uppercase tracking-[0.1em] text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Critério
                  </th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">
                    Direção
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    f⁺ ideal
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    f⁻ anti-ideal
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-semibold">
                    amplitude
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {problem.criteria.map((criterion) => {
                  const ideal = result.ideals[criterion.id];
                  return (
                    <tr key={criterion.id}>
                      <th scope="row" className="px-3 py-2.5 text-left font-semibold text-slate-700">
                        {criterion.name.trim() || "Critério sem nome"}
                      </th>
                      <td className="px-3 py-2.5">
                        <Badge tone={criterion.direction === "max" ? "teal" : "amber"}>
                          {criterion.direction}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-teal-800">
                        {formatQuantity(ideal.best)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-rose-700">
                        {formatQuantity(ideal.worst)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">
                        {ideal.constant ? "0 (constante)" : formatQuantity(ideal.best - ideal.worst)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-2 lg:grid-cols-2">
            {problem.criteria.map((criterion, index) => {
              const ideal = result.ideals[criterion.id];
              const values = problem.alternatives.map((alternative) =>
                formatFormulaNumber(
                  problem.performance[alternative.id]?.[criterion.id] as number,
                ),
              );
              const operation = criterion.direction === "max" ? "\\max" : "\\min";
              const antiOperation = criterion.direction === "max" ? "\\min" : "\\max";
              const criterionLabel = criterion.name.trim() || `Critério ${index + 1}`;
              const operationLabel = criterion.direction === "max" ? "máximo" : "mínimo";
              const antiOperationLabel = criterion.direction === "max" ? "mínimo" : "máximo";
              const directionLabel =
                criterion.direction === "max" ? "quanto maior, melhor" : "quanto menor, melhor";
              const ariaValues = problem.alternatives
                .map((alternative) =>
                  formatQuantity(
                    problem.performance[alternative.id]?.[criterion.id] as number,
                  ),
                )
                .join(", ");
              const ariaContext = `Critério ${criterionLabel} (${criterion.direction}; ${directionLabel}). Valores analisados: ${ariaValues}.`;

              return (
                <div
                  key={criterion.id}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2"
                >
                  <p className="mb-1 text-[11px] font-semibold text-slate-500">
                    {criterionLabel} · substituição nos dados
                  </p>
                  <Formula
                    block
                    ariaLabel={`${ariaContext} f⁺ é o ${operationLabel} desses valores; resultado: ${formatQuantity(ideal.best)}.`}
                    math={`f_{${index + 1}}^{+} = ${operation}_i x_{i${index + 1}} = ${operation}(${values.join(
                      ",\\,",
                    )}) = ${formatFormulaNumber(ideal.best)}`}
                  />
                  <Formula
                    block
                    ariaLabel={`${ariaContext} f⁻ é o ${antiOperationLabel} desses valores; resultado: ${formatQuantity(ideal.worst)}.`}
                    math={`f_{${index + 1}}^{-} = ${antiOperation}_i x_{i${index + 1}} = ${antiOperation}(${values.join(
                      ",\\,",
                    )}) = ${formatFormulaNumber(ideal.worst)}`}
                  />
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-5 text-slate-500">
            Quando f⁺ e f⁻ coincidem (critério constante), a amplitude é zero; a etapa 3 adota
            desvio zero para todos, evitando divisão por zero.
          </p>
        </div>
      )}
    </div>
  );
}
