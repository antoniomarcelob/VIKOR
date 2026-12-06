"use client";

import { ArrowRight, FilePlus2, Sparkles } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";

import { cn } from "@/lib/cn";
import {
  downloadTextFile,
  mergeImportedScenarios,
  parseImportFile,
  safeFilename,
  ScenarioImportError,
  serializeScenarioCsv,
  serializeScenarioFile,
} from "@/lib/io";
import {
  cloneProblem,
  createEmptyProblem,
  createId,
  createSampleProblem,
  SAMPLE_SCENARIO_ID,
} from "@/lib/scenario";
import { readStoredScenarios, writeStoredScenarios } from "@/lib/storage";
import { moveTabFocus } from "@/lib/tabs";
import { evaluateVikor } from "@/lib/vikor";
import { formatDecimal } from "@/lib/format";
import type { VikorEvaluation, VikorProblem } from "@/types/vikor";

import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { ScenarioToolbar, type IoMessage } from "./ScenarioToolbar";
import { StatusBanner } from "./StatusBanner";
import { StepFiveRanking } from "./StepFiveRanking";
import { StepFourWeighted } from "./StepFourWeighted";
import { StepOneEditor } from "./StepOneEditor";
import { StepSixAudit } from "./StepSixAudit";
import { StepThreeDeviations } from "./StepThreeDeviations";
import { StepTwoIdeals } from "./StepTwoIdeals";
import { VParameterControl } from "./VParameterControl";
import { alternativeName, joinNames } from "./shared";
import type { UpdateProblem } from "./shared";
import { Button } from "./ui/Button";

type CalcTab = "ideals" | "deviations" | "sr" | "q" | "audit";
type FlowStep = "alternatives" | "criteria" | "matrix" | "result" | "explain";

const flowSteps: Array<{ id: FlowStep; label: string }> = [
  { id: "alternatives", label: "Alternativas" },
  { id: "criteria", label: "Critérios e pesos" },
  { id: "matrix", label: "Matriz de desempenho" },
  { id: "result", label: "Resultado" },
  { id: "explain", label: "Entenda o cálculo" },
];

const calcTabs: Array<{ id: CalcTab; number: number; label: string; title: string }> = [
  { id: "ideals", number: 2, label: "Ideais", title: "Ideais e anti-ideais (f⁺, f⁻)" },
  { id: "deviations", number: 3, label: "Desvios", title: "Matriz de desvios normalizados (d_ij)" },
  { id: "sr", number: 4, label: "S / R", title: "Desvios ponderados e agregação S, R" },
  { id: "q", number: 5, label: "Q e ranking", title: "Índice Q, parâmetro v e ordenação" },
  {
    id: "audit",
    number: 6,
    label: "C1/C2 e compromisso",
    title: "C1/C2 e conjunto de compromisso",
  },
];

function uniqueName(base: string, scenarios: VikorProblem[]): string {
  const names = new Set(scenarios.map((scenario) => scenario.name.trim()));
  if (!names.has(base.trim())) return base;
  let counter = 2;
  while (names.has(`${base} (${counter})`.trim())) counter += 1;
  return `${base} (${counter})`;
}

function buildScenario(base: VikorProblem, scenarios: VikorProblem[], name: string): VikorProblem {
  return cloneProblem(base, {
    id: createId("cenario"),
    name: uniqueName(name, scenarios),
  });
}

function ResultSummary({
  problem,
  evaluation,
  onCorrectData,
}: {
  problem: VikorProblem;
  evaluation: VikorEvaluation;
  onCorrectData: () => void;
}) {
  const result = evaluation.result;

  if (!result) {
    const issues = evaluation.validation.issues;
    return (
      <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-800">
          Resultado indisponível
        </p>
        <h3 className="mt-1 text-lg font-bold text-amber-950">
          Complete os dados para ver a recomendação
        </h3>
        <p className="mt-1 text-sm text-amber-900/80">
          Ainda há {issues.length} {issues.length === 1 ? "item a corrigir" : "itens a corrigir"}.
          Nenhum ranking ou vencedor será exibido até lá.
        </p>
        {issues.length > 0 ? (
          <ul className="mt-2 list-inside list-disc text-xs leading-5 text-amber-950/85">
            {issues.slice(0, 3).map((issue, index) => (
              <li key={`${issue.code}-${index}`}>{issue.message}</li>
            ))}
            {issues.length > 3 ? <li>e mais {issues.length - 3} itens</li> : null}
          </ul>
        ) : null}
        <Button className="mt-4" variant="accent" onClick={onCorrectData}>
          Corrigir dados
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Button>
      </section>
    );
  }

  const names = joinNames(result.compromise.ids.map((id) => alternativeName(problem, id)));
  const uniqueDecision = result.conditions.c1 && result.conditions.c2;
  const multiple = result.compromise.ids.length > 1;
  const explanation = uniqueDecision
    ? "A vantagem e a estabilidade da recomendação foram satisfeitas."
    : result.conditions.c1
      ? "A liderança tem vantagem suficiente, mas não passou pela condição de estabilidade (C2)."
      : "A vantagem entre as primeiras opções não foi suficiente (C1); o conjunto inclui as opções próximas no ranking.";

  return (
    <section className="overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-sm">
      <div className="bg-teal-50/70 px-4 py-4 sm:px-5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-teal-800">
          {uniqueDecision ? "Solução de compromisso" : "Recomendação VIKOR"}
        </p>
        <h3 className="mt-1 text-xl font-bold text-navy-950">
          {uniqueDecision ? names : multiple ? `Não há solução única; considere ${names}` : names}
        </h3>
        <p className="mt-1 text-sm text-slate-700">{explanation}</p>
      </div>
      <div className="p-4 sm:p-5">
        <h4 className="text-sm font-bold text-slate-900">Ranking</h4>
        <div className="mt-2 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-sm">
            <caption className="sr-only">Ranking VIKOR em ordem crescente de Q</caption>
            <thead className="bg-slate-50 text-left text-xs text-slate-500">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Posição</th>
                <th scope="col" className="px-3 py-2 font-semibold">Alternativa</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Q</th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">Compromisso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {result.ranked.map((score) => {
                const included = result.compromise.ids.includes(score.alternativeId);
                return (
                  <tr
                    key={score.alternativeId}
                    className={included ? "bg-teal-50/50" : "bg-white"}
                  >
                    <td className="px-3 py-2 tabular-nums text-slate-600">{score.qRank}º</td>
                    <th scope="row" className="px-3 py-2 text-left font-semibold text-slate-800">
                      {alternativeName(problem, score.alternativeId)}
                    </th>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums text-navy-900">
                      {formatDecimal(score.q, 6)}
                    </td>
                    <td className="px-3 py-2 text-right text-xs">
                      {included ? (
                        <span className="font-semibold text-teal-800">Incluída</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function VikorApp() {
  const [hydrated, setHydrated] = useState(false);
  const [scenarios, setScenarios] = useState<VikorProblem[]>([]);
  const scenariosRef = useRef(scenarios);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [ioMessage, setIoMessage] = useState<IoMessage | null>(null);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [flowStep, setFlowStep] = useState<FlowStep>("alternatives");
  const [calcTab, setCalcTab] = useState<CalcTab>("ideals");

  const tabBaseId = useId();
  const flowStepRefs = useRef<Record<FlowStep, HTMLButtonElement | null>>({
    alternatives: null,
    criteria: null,
    matrix: null,
    result: null,
    explain: null,
  });
  const calcTabRefs = useRef<Record<CalcTab, HTMLButtonElement | null>>({
    ideals: null,
    deviations: null,
    sr: null,
    q: null,
    audit: null,
  });

  useLayoutEffect(() => {
    scenariosRef.current = scenarios;
  }, [scenarios]);

  useEffect(() => {
    const stored = readStoredScenarios();
    const initial = stored.scenarios ?? [createSampleProblem()];
    if (stored.error) setLoadWarning(stored.error);
    setScenarios(initial);
    setActiveId(initial[0]?.id ?? null);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || scenarios.length === 0) return;
    const error = writeStoredScenarios(scenarios);
    setSaveError(error);
  }, [hydrated, scenarios]);

  const active = scenarios.find((scenario) => scenario.id === activeId) ?? scenarios[0] ?? null;
  const activeKey = active?.id ?? null;

  const updateProblem: UpdateProblem = useCallback(
    (updater) => {
      if (!activeKey) return;
      setScenarios((current) =>
        current.map((scenario) =>
          scenario.id === activeKey ? updater(scenario) : scenario,
        ),
      );
    },
    [activeKey],
  );

  const evaluation = useMemo(() => (active ? evaluateVikor(active) : null), [active]);
  const pendingDelete = scenarios.find((scenario) => scenario.id === pendingDeleteId) ?? null;

  const handleSelect = (id: string) => {
    setActiveId(id);
    setIoMessage(null);
  };

  const handleSample = () => {
    const existing = scenarios.find(
      (scenario) =>
        scenario.id === SAMPLE_SCENARIO_ID ||
        scenario.id.startsWith(`${SAMPLE_SCENARIO_ID}-`),
    );
    if (existing) {
      setActiveId(existing.id);
      setFlowStep("alternatives");
      setIoMessage({
        tone: "info",
        text:
          existing.id === activeId
            ? "O exemplo de seleção de fornecedores já está ativo."
            : "O exemplo de seleção de fornecedores já existe e foi selecionado.",
      });
      return;
    }

    const sample = createSampleProblem();
    let sampleId = createId(SAMPLE_SCENARIO_ID);
    while (scenarios.some((scenario) => scenario.id === sampleId)) {
      sampleId = createId(SAMPLE_SCENARIO_ID);
    }
    const next: VikorProblem = {
      ...sample,
      id: sampleId,
      name: uniqueName(sample.name, scenarios),
    };
    setScenarios((current) => [...current, next]);
    setActiveId(next.id);
    setFlowStep("alternatives");
    setIoMessage({
      tone: "success",
      text: "Exemplo de seleção de fornecedores carregado.",
    });
  };

  const handleNew = () => {
    const empty = createEmptyProblem();
    const next = { ...empty, name: uniqueName(empty.name, scenarios) };
    setScenarios((current) => [...current, next]);
    setActiveId(next.id);
    setFlowStep("alternatives");
    setIoMessage({
      tone: "info",
      text: "Cenário vazio criado. Adicione alternativas e critérios para começar.",
    });
  };

  const handleDuplicate = () => {
    if (!active) return;
    const copy = buildScenario(active, scenarios, `${active.name.trim() || "Cenário"} (cópia)`);
    setScenarios((current) => [...current, copy]);
    setActiveId(copy.id);
    setIoMessage({ tone: "success", text: "Cenário duplicado. Os ids internos permanecem seguros." });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    const remaining = scenarios.filter((scenario) => scenario.id !== pendingDelete.id);
    if (remaining.length === 0) {
      const empty = createEmptyProblem();
      setScenarios([empty]);
      setActiveId(empty.id);
    } else {
      setScenarios(remaining);
      if (activeId === pendingDelete.id) setActiveId(remaining[0].id);
    }
    setPendingDeleteId(null);
    setIoMessage({ tone: "info", text: "Cenário excluído." });
  };

  const handleExportJson = () => {
    const content = serializeScenarioFile(scenarios);
    const date = new Date().toISOString().slice(0, 10);
    downloadTextFile(`vikor-cenarios-${date}.json`, content, "application/json;charset=utf-8");
    setIoMessage({
      tone: "success",
      text: `JSON exportado com ${scenarios.length} cenário(s), contendo somente entradas.`,
    });
  };

  const handleExportCsv = () => {
    if (!active) return;
    const content = serializeScenarioCsv(active);
    const name = safeFilename(active.name || "cenario", "cenario");
    downloadTextFile(`vikor-${name}.csv`, content, "text/csv;charset=utf-8");
    setIoMessage({
      tone: "success",
      text: `CSV do cenário “${active.name || "sem nome"}” exportado com as entradas.`,
    });
  };

  const handleImportFile = async (file: File) => {
    try {
      if (file.size > 2_000_000) {
        throw new ScenarioImportError("O arquivo excede o limite de 2 MB.");
      }
      const text = await file.text();
      const imported = parseImportFile(text, file.name);
      const currentScenarios = scenariosRef.current;
      const merged = mergeImportedScenarios(currentScenarios, imported.scenarios);
      const firstImported = merged[currentScenarios.length];
      scenariosRef.current = merged;
      setScenarios(merged);
      if (firstImported) setActiveId(firstImported.id);
      setIoMessage({
        tone: "success",
        text: `${imported.scenarios.length} cenário(s) importado(s) em formato ${imported.format.toUpperCase()}. ${
          imported.scenarios.length === 1
            ? "O cenário importado está ativo."
            : "O primeiro cenário importado está ativo."
        }`,
      });
    } catch (error) {
      setIoMessage({
        tone: "danger",
        text:
          error instanceof Error
            ? error.message
            : "Não foi possível importar o arquivo. Verifique o formato e tente novamente.",
      });
    }
  };

  const storageMessage = saveError ?? loadWarning;

  const calcId = (id: CalcTab) => `${tabBaseId}-calc-tab-${id}`;
  const calcPanelId = (id: CalcTab) => `${tabBaseId}-calc-panel-${id}`;

  const activateStep = useCallback((id: FlowStep) => {
    setFlowStep(id);
    window.requestAnimationFrame(() => {
      flowStepRefs.current[id]?.focus();
    });
  }, []);

  const onCalcKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const next = moveTabFocus(
      calcTabs.map((tab) => tab.id),
      calcTab,
      event.key,
    );
    if (!next) return;
    event.preventDefault();
    setCalcTab(next);
    calcTabRefs.current[next]?.focus();
  };

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true">
        <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="mt-4 h-16 animate-pulse rounded-xl border border-slate-200 bg-white/80" />
        <div className="mt-4 h-80 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <p className="sr-only">Carregando cenários salvos neste navegador.</p>
      </div>
    );
  }

  if (!active || !evaluation) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Nenhum cenário ativo</h2>
          <p className="mt-1 text-sm text-slate-500">
            Crie um cenário vazio ou carregue o exemplo de fornecedores para começar.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button variant="accent" onClick={handleNew}>
              <FilePlus2 aria-hidden="true" className="h-4 w-4" />
              Novo cenário vazio
            </Button>
            <Button variant="secondary" onClick={handleSample}>
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              Carregar exemplo
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const activeCalc = calcTabs.find((tab) => tab.id === calcTab) ?? calcTabs[0];
  const flowStepIndex = flowSteps.findIndex((step) => step.id === flowStep);
  const isSampleScenario =
    active.id === SAMPLE_SCENARIO_ID || active.id.startsWith(`${SAMPLE_SCENARIO_ID}-`);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 lg:px-8">
      <header className="mb-3">
        <h2 className="text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
          Vamos comparar suas opções
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Informe os dados, veja o resultado e entenda por quê.
        </p>
      </header>

      <ScenarioToolbar
        scenarios={scenarios}
        activeId={activeId}
        message={ioMessage}
        autosaveError={storageMessage}
        onSelect={handleSelect}
        onNew={handleNew}
        onSample={handleSample}
        onDuplicate={handleDuplicate}
        onDelete={() => setPendingDeleteId(active.id)}
        onExportJson={handleExportJson}
        onExportCsv={handleExportCsv}
        onImportFile={handleImportFile}
      />

      <div className="mt-4 space-y-4">
        <StatusBanner validation={evaluation.validation} />

        <div className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-4 sm:px-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-navy-950">
                Etapa {flowStepIndex + 1} de {flowSteps.length}
                <span className="font-normal text-slate-500">
                  {" "}· {flowSteps[flowStepIndex].label}
                </span>
              </p>
              <span className="text-xs font-semibold tabular-nums text-slate-500">
                {Math.round(((flowStepIndex + 1) / flowSteps.length) * 100)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Progresso do fluxo de decisão"
              aria-valuemin={1}
              aria-valuemax={flowSteps.length}
              aria-valuenow={flowStepIndex + 1}
              aria-valuetext={`Etapa ${flowStepIndex + 1} de ${flowSteps.length}: ${flowSteps[flowStepIndex].label}`}
              className="mb-4 h-1.5 overflow-hidden rounded-full bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-teal-600 transition-[width]"
                style={{ width: `${((flowStepIndex + 1) / flowSteps.length) * 100}%` }}
              />
            </div>
            <nav aria-label="Etapas do fluxo de decisão">
              <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {flowSteps.map((step, index) => {
                  const selected = flowStep === step.id;
                  const completed = index < flowStepIndex;
                  return (
                    <li key={step.id}>
                      <button
                        ref={(node) => {
                          flowStepRefs.current[step.id] = node;
                        }}
                        type="button"
                        aria-current={selected ? "step" : undefined}
                        onClick={() => setFlowStep(step.id)}
                        className={cn(
                          "flex min-h-11 w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 sm:flex-col sm:items-start sm:gap-1 sm:px-3",
                          selected
                            ? "border-teal-300 bg-teal-50 text-teal-950"
                            : completed
                              ? "border-teal-100 bg-white text-teal-800 hover:bg-teal-50/50"
                              : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            selected
                              ? "bg-teal-600 text-white"
                              : completed
                                ? "bg-teal-100 text-teal-800"
                                : "bg-slate-100 text-slate-600",
                          )}
                        >
                          {index + 1}
                        </span>
                        <span>{step.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
          </div>

          <div className="p-4 sm:p-5">
            <div hidden={flowStepIndex > 2} className="space-y-5">
              {isSampleScenario ? (
                <div className="flex flex-col gap-1 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3">
                  <p className="text-sm font-bold text-teal-950">
                    Exemplo pronto: seleção de fornecedores
                  </p>
                  <p className="text-xs text-teal-900/80">
                    Os dados já estão carregados; personalize ou abra cenários para começar do zero.
                  </p>
                </div>
              ) : null}
              <StepOneEditor
                problem={active}
                validation={evaluation.validation}
                updateProblem={updateProblem}
                section={
                  flowStep === "criteria"
                    ? "criteria"
                    : flowStep === "matrix"
                      ? "matrix"
                      : "alternatives"
                }
              />
            </div>

            <div
              hidden={flowStep !== "explain"}
              className="space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-sm text-slate-600">
                    Acompanhe como os dados se transformam em uma recomendação.
                  </p>
                </div>
                <p className="shrink-0 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">
                    Etapa {activeCalc.number}:
                  </span>{" "}
                  {activeCalc.title}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Etapas do cálculo VIKOR"
                className="flex flex-wrap gap-2"
              >
                {calcTabs.map((tab) => {
                  const selected = calcTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(node) => {
                        calcTabRefs.current[tab.id] = node;
                      }}
                      id={calcId(tab.id)}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls={calcPanelId(tab.id)}
                      tabIndex={selected ? 0 : -1}
                      onClick={() => setCalcTab(tab.id)}
                      onKeyDown={onCalcKeyDown}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2",
                        selected
                          ? "border-teal-200 bg-teal-50 text-teal-900"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-[10px] font-bold",
                          selected ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-600",
                        )}
                      >
                        {tab.number}
                      </span>
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/30 p-4 sm:p-5">
                <div
                  id={calcPanelId("ideals")}
                  role="tabpanel"
                  aria-labelledby={calcId("ideals")}
                  tabIndex={0}
                  hidden={calcTab !== "ideals"}
                >
                  <StepTwoIdeals problem={active} evaluation={evaluation} />
                </div>
                <div
                  id={calcPanelId("deviations")}
                  role="tabpanel"
                  aria-labelledby={calcId("deviations")}
                  tabIndex={0}
                  hidden={calcTab !== "deviations"}
                >
                  <StepThreeDeviations problem={active} evaluation={evaluation} />
                </div>
                <div
                  id={calcPanelId("sr")}
                  role="tabpanel"
                  aria-labelledby={calcId("sr")}
                  tabIndex={0}
                  hidden={calcTab !== "sr"}
                >
                  <StepFourWeighted problem={active} evaluation={evaluation} />
                </div>
                <div
                  id={calcPanelId("q")}
                  role="tabpanel"
                  aria-labelledby={calcId("q")}
                  tabIndex={0}
                  hidden={calcTab !== "q"}
                >
                  <StepFiveRanking problem={active} evaluation={evaluation} />
                </div>
                <div
                  id={calcPanelId("audit")}
                  role="tabpanel"
                  aria-labelledby={calcId("audit")}
                  tabIndex={0}
                  hidden={calcTab !== "audit"}
                >
                  <StepSixAudit problem={active} evaluation={evaluation} />
                </div>
              </div>
            </div>

            <div hidden={flowStep !== "result"} className="space-y-4">
              <VParameterControl
                problem={active}
                updateProblem={updateProblem}
                numericInputId={`${tabBaseId}-result-v`}
              />
              <ResultSummary
                problem={active}
                evaluation={evaluation}
                onCorrectData={() => {
                  const firstIssue = evaluation.validation.issues[0];
                  const path = firstIssue?.path ?? "";
                  if (path === "v") {
                    activateStep("result");
                    window.requestAnimationFrame(() => {
                      document.getElementById(`${tabBaseId}-result-v`)?.focus();
                    });
                  } else if (path.startsWith("performance.")) {
                    activateStep("matrix");
                  } else if (path.startsWith("criteria")) {
                    activateStep("criteria");
                  } else {
                    activateStep("alternatives");
                  }
                }}
              />
              <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                As condições C1/C2 e o conjunto de compromisso são detalhados na próxima etapa:
                {" "}5. Entenda o cálculo → C1/C2 e compromisso.
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs leading-5 text-slate-600">
              Dados salvos automaticamente neste navegador.
            </p>
            <div className="flex justify-between gap-2 sm:justify-end">
              <Button
                variant="secondary"
                disabled={flowStepIndex === 0}
                onClick={() => {
                  if (flowStepIndex > 0) activateStep(flowSteps[flowStepIndex - 1].id);
                }}
              >
                Anterior
              </Button>
              {flowStepIndex < flowSteps.length - 1 ? (
                <Button
                  variant="accent"
                  onClick={() => activateStep(flowSteps[flowStepIndex + 1].id)}
                >
                  Continuar
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDeleteDialog
        open={Boolean(pendingDelete)}
        scenarioName={pendingDelete?.name ?? ""}
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
