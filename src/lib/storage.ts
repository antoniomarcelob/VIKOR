import { z } from "zod";

import { formatZodError, storedVikorProblemSchema } from "@/lib/validation";
import type { VikorProblem } from "@/types/vikor";

/** Guardamos apenas entradas do usuário: nunca avaliações, rankings ou Q. */
export const STORAGE_KEY = "vikor.scenarios.v1";

const storedDataSchema = z
  .object({
    version: z.literal(1),
    scenarios: z.array(storedVikorProblemSchema).min(1),
  })
  .strict();

export interface StorageReadResult {
  scenarios: VikorProblem[] | null;
  error: string | null;
}

export function readStoredScenarios(): StorageReadResult {
  if (typeof window === "undefined") return { scenarios: null, error: null };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { scenarios: null, error: null };

    const parsed: unknown = JSON.parse(raw);
    const result = storedDataSchema.safeParse(parsed);
    if (!result.success) {
      return {
        scenarios: null,
        error: `Os cenários salvos não puderam ser lidos: ${formatZodError(result.error)}`,
      };
    }

    return { scenarios: result.data.scenarios, error: null };
  } catch {
    return {
      scenarios: null,
      error: "Não foi possível acessar o armazenamento local deste navegador.",
    };
  }
}

export function writeStoredScenarios(scenarios: VikorProblem[]): string | null {
  if (typeof window === "undefined") return null;

  try {
    const payload = JSON.stringify({ version: 1, scenarios });
    window.localStorage.setItem(STORAGE_KEY, payload);
    return null;
  } catch {
    return "Não foi possível salvar automaticamente. Verifique o espaço ou as permissões do navegador.";
  }
}
