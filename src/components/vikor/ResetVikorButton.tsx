"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

import { STORAGE_KEY } from "@/lib/storage";

export function ResetVikorButton() {
  const [error, setError] = useState<string | null>(null);

  const handleReset = () => {
    const confirmed = window.confirm(
      "Isso removerá todos os cenários VIKOR salvos neste navegador e restaurará o exemplo inicial de fornecedores. Deseja continuar?",
    );
    if (!confirmed) return;

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      setError(
        "Não foi possível apagar os dados salvos. Verifique as permissões de armazenamento do navegador e tente novamente.",
      );
      return;
    }

    window.location.reload();
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleReset}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
      >
        <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
        Apagar dados e recomeçar
      </button>
      {error ? (
        <p role="alert" className="max-w-xs text-right text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
