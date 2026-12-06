"use client";

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Copy,
  FileJson,
  FileSpreadsheet,
  FilePlus2,
  Info,
  Save,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { useEffect, useId, useRef } from "react";

import type { VikorProblem } from "@/types/vikor";

import { Button } from "./ui/Button";

export type IoMessage = {
  tone: "info" | "success" | "warning" | "danger";
  text: string;
};

interface ScenarioToolbarProps {
  scenarios: VikorProblem[];
  activeId: string | null;
  message: IoMessage | null;
  autosaveError: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onSample: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onExportJson: () => void;
  onExportCsv: () => void;
  onImportFile: (file: File) => void;
}

const messageStyles: Record<IoMessage["tone"], string> = {
  info: "border-slate-200 bg-slate-50 text-slate-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  danger: "border-rose-200 bg-rose-50 text-rose-900",
};

const messageIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

export function ScenarioToolbar({
  scenarios,
  activeId,
  message,
  autosaveError,
  onSelect,
  onNew,
  onSample,
  onDuplicate,
  onDelete,
  onExportJson,
  onExportCsv,
  onImportFile,
}: ScenarioToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const managerRef = useRef<HTMLDetailsElement>(null);
  const selectId = useId();
  const MessageIcon = message ? messageIcons[message.tone] : null;

  useEffect(() => {
    function handleDocumentPointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;

      const manager = managerRef.current;
      if (manager?.open && !manager.contains(target)) {
        manager.open = false;
      }

      const activeElement = document.activeElement;
      if (
        activeElement instanceof HTMLSelectElement &&
        !activeElement.contains(target)
      ) {
        activeElement.blur();
      }
    }

    document.addEventListener("pointerdown", handleDocumentPointerDown, true);
    return () => {
      document.removeEventListener("pointerdown", handleDocumentPointerDown, true);
    };
  }, []);

  function closeManager() {
    const manager = managerRef.current;
    if (!manager) return;
    manager.open = false;
    manager.querySelector("summary")?.focus();
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <label htmlFor={selectId} className="text-xs font-semibold text-slate-600">
              Cenário ativo
            </label>
          </div>
          <div className="relative mt-1.5">
            <select
              id={selectId}
              value={activeId ?? ""}
              onChange={(event) => onSelect(event.target.value)}
              className="h-10 w-full appearance-none rounded-xl border border-slate-300 bg-white py-2 pl-3 pr-10 text-sm font-semibold text-slate-800 shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15"
            >
              {scenarios.map((scenario) => (
                <option key={scenario.id} value={scenario.id}>
                  {scenario.name.trim() || "Cenário sem nome"}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            />
          </div>
        </div>

        <details ref={managerRef} className="group relative">
          <summary
            className="inline-flex h-10 cursor-pointer list-none items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            Gerenciar cenários
            <ChevronDown aria-hidden="true" className="h-4 w-4 transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:absolute sm:right-0 sm:z-20 sm:w-[min(34rem,calc(100vw-2rem))] sm:shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="accent"
                onClick={() => {
                  closeManager();
                  onSample();
                }}
              >
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                Usar exemplo de fornecedores
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  closeManager();
                  onNew();
                }}
              >
                <FilePlus2 aria-hidden="true" className="h-3.5 w-3.5" />
                Novo vazio
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  closeManager();
                  onDuplicate();
                }}
                aria-label="Duplicar cenário ativo"
                title="Duplicar cenário"
              >
                <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                Duplicar
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  closeManager();
                  onDelete();
                }}
                aria-label="Excluir cenário ativo"
                title="Excluir cenário"
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Excluir
              </Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
              <span className="mr-1 text-[11px] font-semibold text-slate-500">
                Arquivos
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  closeManager();
                  onExportJson();
                }}
              >
                <FileJson aria-hidden="true" className="h-3.5 w-3.5" />
                Exportar JSON
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  closeManager();
                  onExportCsv();
                }}
              >
                <FileSpreadsheet aria-hidden="true" className="h-3.5 w-3.5" />
                Exportar CSV
              </Button>
              <label className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-teal-600 focus-within:ring-offset-2">
                <Upload aria-hidden="true" className="h-3.5 w-3.5" />
                Importar JSON/CSV
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  className="sr-only"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) {
                      closeManager();
                      onImportFile(file);
                    }
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                />
              </label>
            </div>
          </div>
        </details>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
        <p className="inline-flex items-center gap-1.5">
          <Save aria-hidden="true" className="h-3.5 w-3.5 text-emerald-600" />
          Salvamento automático neste navegador
        </p>
      </div>

      {autosaveError ? (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800"
        >
          {autosaveError}
        </p>
      ) : null}

      <div aria-live="polite" className="min-h-0">
        {message ? (
          <p
            className={`mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-5 ${messageStyles[message.tone]}`}
          >
            {MessageIcon ? (
              <MessageIcon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            ) : null}
            <span>{message.text}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
