import { afterEach, describe, expect, it, vi } from "vitest";

import { readStoredScenarios, STORAGE_KEY, writeStoredScenarios } from "@/lib/storage";
import type { VikorProblem } from "@/types/vikor";

import { sampleProblem } from "./fixtures";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() {
      return data.size;
    },
  };
}

function cloneSample(): VikorProblem {
  return structuredClone(sampleProblem);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("autosave local", () => {
  it("preserva um estado de edição inválido para permitir correção após recarregar", () => {
    vi.stubGlobal("window", { localStorage: memoryStorage() });

    const invalid = cloneSample();
    invalid.criteria[0] = { ...invalid.criteria[0], weight: -5 };
    invalid.v = 1.5;
    delete invalid.performance["alt-a"]["crit-custo"];

    expect(writeStoredScenarios([invalid])).toBeNull();

    const read = readStoredScenarios();
    expect(read.error).toBeNull();
    expect(read.scenarios).toHaveLength(1);
    expect(read.scenarios?.[0]?.v).toBe(1.5);
    expect(read.scenarios?.[0]?.criteria[0]?.weight).toBe(-5);
    expect(read.scenarios?.[0]?.performance["alt-a"]).not.toHaveProperty("crit-custo");
  });

  it("ignora armazenamento corrompido com erro legível em vez de lançar", () => {
    vi.stubGlobal(
      "window",
      { localStorage: memoryStorage({ [STORAGE_KEY]: "{ nope" }) },
    );

    const read = readStoredScenarios();
    expect(read.scenarios).toBeNull();
    expect(read.error).toMatch(/armazenamento local/i);
  });

  it("devolve mensagem quando a gravação falha", () => {
    vi.stubGlobal("window", {
      localStorage: {
        ...memoryStorage(),
        setItem: () => {
          throw new Error("quota");
        },
      },
    });

    expect(writeStoredScenarios([cloneSample()])).toMatch(/não foi possível salvar/i);
  });
});
