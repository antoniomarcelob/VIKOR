"use client";

import { AlertTriangle, CheckCircle2, CircleAlert, ListChecks } from "lucide-react";

import type { ValidationReport } from "@/types/vikor";

export function StatusBanner({ validation }: { validation: ValidationReport }) {
  if (validation.status === "complete") {
    return (
      <div
        className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900"
        role="status"
      >
        <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">Dados completos · resultado atualizado</p>
        </div>
      </div>
    );
  }

  const invalid = validation.status === "invalid";
  const errors = validation.issues.filter((item) => item.severity === "error");
  const pending = validation.issues.filter((item) => item.severity === "pending");
  const ordered = [...errors, ...pending];
  const hasMixedIssues = invalid && errors.length > 0 && pending.length > 0;

  return (
    <div
      id="status-cenario"
      role="status"
      className={`scroll-mt-24 rounded-xl border p-4 text-sm ${
        invalid
          ? "border-rose-200 bg-rose-50 text-rose-950"
          : "border-amber-200 bg-amber-50 text-amber-950"
      }`}
    >
      <div className="flex items-start gap-3">
        {invalid ? (
          <CircleAlert aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        ) : (
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {invalid ? "Há dados para corrigir" : "Faltam dados para calcular"}
          </p>
          <p className="mt-0.5 text-xs leading-5 opacity-85">
            {invalid
              ? hasMixedIssues
                ? "Revise os itens indicados."
                : "Corrija os valores indicados."
              : "Preencha os itens indicados para ver o resultado."}
          </p>

          <div className="mt-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-75">
            <ListChecks aria-hidden="true" className="h-3.5 w-3.5" />
            {ordered.length} {ordered.length === 1 ? "item" : "itens"}
          </div>
          <ul className="mt-1.5 grid gap-1 text-xs leading-5 sm:grid-cols-2">
            {ordered.map((item, index) => (
              <li key={`${item.code}-${item.path ?? index}-${index}`} className="flex gap-1.5">
                <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
                <span>{item.message}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
