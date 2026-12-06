"use client";

import {
  ArrowDown,
  ArrowUp,
  Calculator,
  Check,
  Plus,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/cn";
import { formatDecimal, formatQuantity } from "@/lib/format";
import { nearlyEqual } from "@/lib/numeric";
import {
  addAlternative,
  addCriterion,
  removeAlternative,
  removeCriterion,
} from "@/lib/scenario";
import { getCriterionSurfaceStats } from "@/lib/validation";
import type { ValidationReport, VikorProblem } from "@/types/vikor";

import type { UpdateProblem } from "./shared";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Formula } from "./ui/Formula";
import { NumericInput } from "./ui/NumericInput";

interface StepOneEditorProps {
  problem: VikorProblem;
  validation: ValidationReport;
  updateProblem: UpdateProblem;
  section: "alternatives" | "criteria" | "matrix";
}

const fieldClass =
  "h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15";

export function StepOneEditor({
  problem,
  validation,
  updateProblem,
  section,
}: StepOneEditorProps) {
  const surface = getCriterionSurfaceStats(problem);
  const normalized = validation.normalizedWeights;
  const normalizedSum = normalized
    ? Object.values(normalized).reduce((total, value) => total + value, 0)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <label htmlFor="nome-problema" className="sr-only">
            Nome do cenário
          </label>
          <input
            id="nome-problema"
            value={problem.name}
            onChange={(event) =>
              updateProblem((current) => ({ ...current, name: event.target.value }))
            }
            placeholder="Nome do cenário"
            className={cn(fieldClass, "h-9 font-semibold")}
          />
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
          <Badge tone="neutral">{problem.alternatives.length} alternativas</Badge>
          <Badge tone="neutral">{problem.criteria.length} critérios</Badge>
        </div>
      </div>

      <div
        hidden={section !== "alternatives"}
        className="space-y-4"
      >
      <section aria-labelledby="alternativas-titulo" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 id="alternativas-titulo" className="text-sm font-bold text-slate-900">
              Alternativas
            </h3>
            <p className="text-xs text-slate-500">
              Opções que você quer comparar.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => updateProblem(addAlternative)}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Adicionar alternativa
          </Button>
        </div>

        {problem.alternatives.length === 0 ? (
          <button
            type="button"
            onClick={() => updateProblem(addAlternative)}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-7 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Plus aria-hidden="true" className="h-5 w-5 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">
              Adicione a primeira alternativa
            </span>
            <span className="text-xs text-slate-500">
              O ranking exige pelo menos duas alternativas.
            </span>
          </button>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {problem.alternatives.map((alternative, index) => (
              <div
                key={alternative.id}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
              >
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-[11px] font-bold text-navy-800"
                >
                  {index + 1}
                </span>
                <input
                  value={alternative.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    updateProblem((current) => ({
                      ...current,
                      alternatives: current.alternatives.map((item) =>
                        item.id === alternative.id ? { ...item, name } : item,
                      ),
                    }));
                  }}
                  aria-label={`Nome da alternativa ${index + 1}`}
                  placeholder={`Alternativa ${index + 1}`}
                  className={cn(fieldClass, "border-transparent bg-slate-50 focus:bg-white")}
                />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() =>
                    updateProblem((current) => removeAlternative(current, alternative.id))
                  }
                  aria-label={`Remover alternativa ${alternative.name || index + 1}`}
                  title="Remover alternativa"
                  className="h-8 w-8 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      </div>

      <div
        hidden={section !== "criteria"}
        className="space-y-4"
      >
      <section aria-labelledby="criterios-titulo" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 id="criterios-titulo" className="text-sm font-bold text-slate-900">
              Critérios e pesos
            </h3>
            <p className="text-xs text-slate-500">
              Classifique cada critério como benefício ou custo e informe seu peso.
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => updateProblem(addCriterion)}>
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Adicionar critério
          </Button>
        </div>

        {problem.criteria.length === 0 ? (
          <button
            type="button"
            onClick={() => updateProblem(addCriterion)}
            className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-7 text-center transition-colors hover:border-teal-400 hover:bg-teal-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <Plus aria-hidden="true" className="h-5 w-5 text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">Adicione o primeiro critério</span>
            <span className="text-xs text-slate-500">É necessário pelo menos um critério.</span>
          </button>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {problem.criteria.map((criterion, index) => {
              const usedWeight = normalized?.[criterion.id] ?? null;
              return (
                <div
                  key={criterion.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs"
                >
                  <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-end gap-2 min-[400px]:grid-cols-[auto_minmax(0,1fr)_7rem_auto]">
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[11px] font-bold text-teal-800"
                    >
                      C{index + 1}
                    </span>
                    <div className="min-w-0">
                      <label
                        htmlFor={`nome-criterio-${criterion.id}`}
                        className="sr-only"
                      >
                        Nome do critério {index + 1}
                      </label>
                      <input
                        id={`nome-criterio-${criterion.id}`}
                        value={criterion.name}
                        onChange={(event) => {
                          const name = event.target.value;
                          updateProblem((current) => ({
                            ...current,
                            criteria: current.criteria.map((item) =>
                              item.id === criterion.id ? { ...item, name } : item,
                            ),
                          }));
                        }}
                        placeholder={`Critério ${index + 1}`}
                        className={cn(fieldClass, "font-semibold")}
                      />
                    </div>
                    <div className="col-start-2 col-span-2 w-28 min-[400px]:col-auto min-[400px]:col-span-1">
                      <label
                        htmlFor={`peso-${criterion.id}`}
                        className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500"
                      >
                        Peso informado
                      </label>
                      <NumericInput
                        id={`peso-${criterion.id}`}
                        value={criterion.weight}
                        onChange={(weight) =>
                          updateProblem((current) => ({
                            ...current,
                            criteria: current.criteria.map((item) =>
                              item.id === criterion.id ? { ...item, weight } : item,
                            ),
                          }))
                        }
                        ariaLabel={`Peso do critério ${criterion.name || index + 1}`}
                        placeholder="35 ou 0,35"
                        className="mt-1 text-right tabular-nums"
                      />
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() =>
                        updateProblem((current) => removeCriterion(current, criterion.id))
                      }
                      aria-label={`Remover critério ${criterion.name || index + 1}`}
                      title="Remover critério"
                      className="row-start-1 col-start-3 h-8 w-8 text-slate-400 hover:bg-rose-50 hover:text-rose-700 min-[400px]:row-auto min-[400px]:col-auto"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                        Direção
                      </span>
                      <div
                        role="group"
                        aria-label={`Direção do critério ${criterion.name || index + 1}`}
                        className="mt-1.5 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2"
                      >
                        <button
                          type="button"
                          aria-pressed={criterion.direction === "max"}
                          onClick={() =>
                            updateProblem((current) => ({
                              ...current,
                              criteria: current.criteria.map((item) =>
                                item.id === criterion.id
                                  ? { ...item, direction: "max" }
                                  : item,
                              ),
                            }))
                          }
                          className={cn(
                            "relative flex min-h-16 w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2",
                            criterion.direction === "max"
                              ? "border-teal-700 bg-teal-50 text-teal-950 shadow-xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40",
                          )}
                        >
                          <ArrowUp
                            aria-hidden="true"
                            className={cn(
                              "h-5 w-5 shrink-0",
                              criterion.direction === "max" ? "text-teal-700" : "text-slate-500",
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">Benefício</span>
                            <span className="mt-0.5 block text-[11px] leading-4 text-slate-600">
                              Maior é melhor
                            </span>
                          </span>
                          {criterion.direction === "max" ? (
                            <Check
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 text-teal-700"
                            />
                          ) : null}
                        </button>
                        <button
                          type="button"
                          aria-pressed={criterion.direction === "min"}
                          onClick={() =>
                            updateProblem((current) => ({
                              ...current,
                              criteria: current.criteria.map((item) =>
                                item.id === criterion.id
                                  ? { ...item, direction: "min" }
                                  : item,
                              ),
                            }))
                          }
                          className={cn(
                            "relative flex min-h-16 w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2",
                            criterion.direction === "min"
                              ? "border-teal-700 bg-teal-50 text-teal-950 shadow-xs"
                              : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/40",
                          )}
                        >
                          <ArrowDown
                            aria-hidden="true"
                            className={cn(
                              "h-5 w-5 shrink-0",
                              criterion.direction === "min" ? "text-teal-700" : "text-slate-500",
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold">Custo</span>
                            <span className="mt-0.5 block text-[11px] leading-4 text-slate-600">
                              Menor é melhor
                            </span>
                          </span>
                          {criterion.direction === "min" ? (
                            <Check
                              aria-hidden="true"
                              className="h-4 w-4 shrink-0 text-teal-700"
                            />
                          ) : null}
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-1 text-[11px] font-semibold text-teal-800">
                        normalizado{" "}
                        {usedWeight === null ? "—" : formatDecimal(usedWeight, 4)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section
        aria-labelledby="normalizacao-titulo"
        className="rounded-xl border border-teal-200 bg-teal-50/40 p-4"
      >
        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <div className="flex items-center gap-2">
              <Calculator aria-hidden="true" className="h-4 w-4 text-teal-700" />
              <h3 id="normalizacao-titulo" className="text-sm font-bold text-slate-900">
                Como os pesos são usados
              </h3>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              Os pesos inseridos são mantidos. A normalização ocorre automaticamente no cálculo:
              35/40/25 → 0,35/0,40/0,25.
            </p>
            <div className="mt-3 rounded-xl border border-teal-100 bg-white px-3 py-2">
              <Formula
                block
                ariaLabel="w j normalizado é igual a w j dividido pela soma de w k."
                math={"w_j^{\\text{norm}} = \\dfrac{w_j}{\\sum_{k=1}^{n} w_k}"}
              />
            </div>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Soma dos pesos:{" "}
              <strong className="text-slate-700">
                {validation.weightSum === null ? "—" : formatDecimal(validation.weightSum, 8)}
              </strong>{" "}
              · Soma normalizada:{" "}
              <strong className="text-slate-700">
                {normalizedSum === null ? "—" : formatDecimal(normalizedSum, 8)}
              </strong>
            </p>
          </div>

          <div>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-xs">
                <caption className="sr-only">
                  Peso informado e peso normalizado por critério
                </caption>
                <thead className="bg-slate-50 text-left text-[10px] uppercase tracking-[0.1em] text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Critério
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      Informado
                    </th>
                    <th scope="col" className="px-3 py-2 text-right font-semibold">
                      Usado
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {problem.criteria.map((criterion) => (
                    <tr key={criterion.id}>
                      <td className="max-w-44 truncate px-3 py-2 text-slate-700">
                        {criterion.name.trim() || "Critério sem nome"}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                        {criterion.weight === null ? "—" : formatDecimal(criterion.weight, 8)}
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-teal-800">
                        {normalized?.[criterion.id] === undefined
                          ? "—"
                          : formatDecimal(normalized[criterion.id], 4)}
                      </td>
                    </tr>
                  ))}
                  {problem.criteria.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-slate-500">
                        Adicione critérios para ver a normalização.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      </div>

      <div
        hidden={section !== "matrix"}
        className="space-y-4"
      >
      <section aria-labelledby="matriz-titulo" className="space-y-3">
        <div>
          <h3 id="matriz-titulo" className="text-sm font-bold text-slate-900">
            Matriz de desempenho
          </h3>
          <p className="text-xs leading-5 text-slate-500">
            Preencha o desempenho de cada alternativa em cada critério.
          </p>
        </div>

        {problem.alternatives.length === 0 || problem.criteria.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center">
            <p className="text-sm font-semibold text-slate-700">A matriz ainda está vazia</p>
            <p className="mt-1 text-xs text-slate-500">
              Adicione pelo menos uma alternativa e um critério para começar a preencher.
            </p>
          </div>
        ) : (
          <div className="table-scroll overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">
                Matriz editável de desempenhos por alternativa e critério
              </caption>
              <thead>
                <tr className="bg-slate-50">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 min-w-44 border-b border-slate-200 bg-slate-50 px-3 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500"
                  >
                    Alternativa
                  </th>
                  {problem.criteria.map((criterion, index) => {
                    const stats = surface[criterion.id];
                    return (
                      <th
                        key={criterion.id}
                        scope="col"
                        className="min-w-40 border-b border-l border-slate-200 px-3 py-3 text-left align-top"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="max-w-36 truncate font-semibold text-slate-800">
                            {criterion.name.trim() || `Critério ${index + 1}`}
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-500 ring-1 ring-slate-200"
                            title={
                              criterion.direction === "max"
                                ? "Benefício: maior é melhor"
                                : "Custo: menor é melhor"
                            }
                          >
                            {criterion.direction === "max" ? (
                              <ArrowUp aria-hidden="true" className="h-2.5 w-2.5" />
                            ) : (
                              <ArrowDown aria-hidden="true" className="h-2.5 w-2.5" />
                            )}
                            {criterion.direction === "max" ? "Benefício" : "Custo"}
                          </span>
                        </div>
                        <p className="mt-1 text-[10px] font-normal text-slate-500">
                          peso{" "}
                          {criterion.weight === null
                            ? "—"
                            : formatDecimal(criterion.weight, 8)}{" "}
                          · norm.{" "}
                          {normalized?.[criterion.id] === undefined
                            ? "—"
                            : formatDecimal(normalized[criterion.id], 4)}
                        </p>
                        {stats?.complete ? (
                          <p className="mt-0.5 text-[10px] font-normal text-slate-400">
                            {stats.constant
                              ? "critério constante"
                              : `melhor ${formatQuantity(stats.best as number)} · pior ${formatQuantity(
                                  stats.worst as number,
                                )}`}
                          </p>
                        ) : null}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {problem.alternatives.map((alternative, alternativeIndex) => (
                  <tr key={alternative.id} className="bg-white">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 min-w-44 border-r border-slate-100 bg-white px-3 py-2 text-left font-semibold text-slate-700"
                    >
                      <span className="mr-1.5 text-[10px] font-bold text-slate-400">
                        {alternativeIndex + 1}
                      </span>
                      {alternative.name.trim() || `Alternativa ${alternativeIndex + 1}`}
                    </th>
                    {problem.criteria.map((criterion) => {
                      const value = problem.performance[alternative.id]?.[criterion.id];
                      const stats = surface[criterion.id];
                      const numericValue =
                        value === undefined || value === null ? null : value;
                      const scale =
                        stats && stats.best !== null && stats.worst !== null
                          ? Math.max(1, Math.abs(stats.best), Math.abs(stats.worst))
                          : 1;
                      const isBest =
                        stats?.complete &&
                        !stats.constant &&
                        numericValue !== null &&
                        stats.best !== null &&
                        nearlyEqual(numericValue, stats.best, scale);
                      const isWorst =
                        stats?.complete &&
                        !stats.constant &&
                        numericValue !== null &&
                        stats.worst !== null &&
                        nearlyEqual(numericValue, stats.worst, scale);

                      return (
                        <td
                          key={`${alternative.id}:${criterion.id}`}
                          className={cn(
                            "border-l border-slate-100 p-2",
                            isBest && "bg-teal-50/80",
                            isWorst && "bg-rose-50/80",
                          )}
                        >
                          <NumericInput
                            value={numericValue}
                            onChange={(nextValue) =>
                              updateProblem((current) => ({
                                ...current,
                                performance: {
                                  ...current.performance,
                                  [alternative.id]: {
                                    ...(current.performance[alternative.id] ?? {}),
                                    [criterion.id]: nextValue,
                                  },
                                },
                              }))
                            }
                            ariaLabel={`Desempenho de ${alternative.name || alternativeIndex + 1} em ${
                              criterion.name || criterion.id
                            }`}
                            placeholder="—"
                            inputClassName="border-slate-200 bg-white/90 text-right tabular-nums"
                          />
                          <span className="sr-only">
                            {isBest ? "Melhor valor do critério." : ""}
                            {isWorst ? "Pior valor do critério." : ""}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap gap-4 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal-100 ring-1 ring-teal-200" />
            melhor desempenho
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-rose-100 ring-1 ring-rose-200" />
            pior desempenho
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-white ring-1 ring-slate-300" />
            sem destaque / empate constante
          </span>
        </div>
      </section>
      </div>
    </div>
  );
}
