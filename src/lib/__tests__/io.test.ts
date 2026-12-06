import { describe, expect, it } from "vitest";

import {
  mergeImportedScenarios,
  parseCsvRows,
  parseImportFile,
  parseScenarioCsv,
  parseScenarioFile,
  serializeScenarioCsv,
  serializeScenarioFile,
  ScenarioImportError,
} from "@/lib/io";
import type { VikorProblem } from "@/types/vikor";

import { sampleProblem } from "./fixtures";

function cloneSample(): VikorProblem {
  return structuredClone(sampleProblem);
}

describe("exportação e importação JSON", () => {
  it("faz round-trip de todos os cenários exportados", () => {
    const second = cloneSample();
    second.id = "outro";
    second.name = "Outro cenário";
    const parsed = parseScenarioFile(serializeScenarioFile([sampleProblem, second]));
    expect(parsed.format).toBe("json");
    expect(parsed.scenarios).toEqual([sampleProblem, second]);
  });

  it("aceita um cenário isolado e um array simples", () => {
    expect(parseScenarioFile(JSON.stringify(sampleProblem)).scenarios).toEqual([sampleProblem]);
    expect(parseScenarioFile(JSON.stringify([sampleProblem])).scenarios).toEqual([sampleProblem]);
  });

  it("rejeita JSON malformado e cenário estruturalmente inválido", () => {
    expect(() => parseScenarioFile("{ nope")).toThrow(ScenarioImportError);

    const invalid = cloneSample();
    invalid.criteria[0] = { ...invalid.criteria[0], weight: -10 };
    expect(() => parseScenarioFile(JSON.stringify(invalid))).toThrow(/inválido/i);

    expect(() => parseScenarioFile("[]")).toThrow(/não contém cenários/i);
  });

  it("exporta apenas entradas, sem resultados calculados", () => {
    const parsed = JSON.parse(serializeScenarioFile([sampleProblem])) as Record<string, unknown>;
    expect(parsed).not.toHaveProperty("result");
    expect(parsed).not.toHaveProperty("ranked");
    expect(parsed).not.toHaveProperty("performance_result");
    expect(parsed).toHaveProperty("scenarios");
  });
});

describe("exportação e importação CSV", () => {
  it("faz round-trip de nomes com vírgula, aspas e quebra de linha", () => {
    const problem = cloneSample();
    problem.name = 'Seleção, "especial"\nfornecedores';
    problem.criteria[0] = {
      ...problem.criteria[0],
      name: "Custo, total",
    };
    problem.alternatives[0] = {
      ...problem.alternatives[0],
      name: 'Fornecedor "A"\nmatriz',
    };

    const parsed = parseScenarioCsv(serializeScenarioCsv(problem));
    expect(parsed.format).toBe("csv");
    expect(parsed.scenarios[0]).toEqual(problem);
  });

  it("detecta o formato pelo nome do arquivo", () => {
    expect(parseImportFile(serializeScenarioCsv(sampleProblem), "dados.csv").format).toBe("csv");
    expect(parseImportFile(serializeScenarioFile([sampleProblem]), "dados.json").format).toBe(
      "json",
    );
  });

  it("rejeita direção desconhecida e CSV fora do formato", () => {
    const csv = serializeScenarioCsv(sampleProblem).replace(
      "crit-custo,Custo,min,35",
      "crit-custo,Custo,talvez,35",
    );
    expect(() => parseScenarioCsv(csv)).toThrow(/Direção inválida/i);
    expect(() => parseScenarioCsv("a,b\n1,2")).toThrow(/formato/i);
  });

  it("preserva aspas escapadas duplicadas no parser bruto", () => {
    expect(parseCsvRows('a,"b ""c""",d\n1,2,3')).toEqual([
      ["a", 'b "c"', "d"],
      ["1", "2", "3"],
    ]);
  });

  it("faz round-trip CSV com critério de id v e ids que colidem com rótulos", () => {
    const problem = cloneSample();
    problem.id = "cenario-v";
    problem.name = "Nome, v";
    problem.v = 0.25;
    problem.criteria = [
      { id: "v", name: "Scenario Name", direction: "max", weight: 1 },
      { id: "criterion id", name: "v", direction: "min", weight: 2 },
    ];
    problem.alternatives = [
      { id: "alternative id", name: "v" },
      { id: "scenario id", name: "Linha" },
    ];
    problem.performance = {
      "alternative id": { v: 10, "criterion id": 20 },
      "scenario id": { v: 30, "criterion id": 40 },
    };

    const parsed = parseScenarioCsv(serializeScenarioCsv(problem));
    expect(parsed.format).toBe("csv");
    expect(parsed.scenarios[0]).toEqual(problem);
  });

  it("faz round-trip CSV com critério cujo id e nome colidem com o cabeçalho de alternativas", () => {
    const problem = cloneSample();
    problem.criteria = [
      { id: "crit-custo", name: "Custo", direction: "min", weight: 0.6 },
      { id: "alternative id", name: "alternative name", direction: "max", weight: 0.4 },
    ];
    problem.alternatives = [
      { id: "alt-a", name: "Alternativa A" },
      { id: "alt-b", name: "Alternativa B" },
    ];
    problem.performance = {
      "alt-a": { "crit-custo": 20, "alternative id": 10 },
      "alt-b": { "crit-custo": 40, "alternative id": 30 },
    };

    const parsed = parseScenarioCsv(serializeScenarioCsv(problem));
    expect(parsed.format).toBe("csv");
    expect(parsed.scenarios[0]).toEqual(problem);
  });

  it("faz round-trip CSV quando alternativa usa literalmente os rótulos do cabeçalho", () => {
    const problem = cloneSample();
    problem.alternatives = [
      { id: "Alternative ID", name: "Alternative Name" },
      { id: "alt-b", name: "Alternativa B" },
    ];
    problem.performance = {
      "Alternative ID": { "crit-custo": 20, "crit-qualidade": 8, "crit-prazo": 10 },
      "alt-b": { "crit-custo": 40, "crit-qualidade": 9, "crit-prazo": 7 },
    };

    const parsed = parseScenarioCsv(serializeScenarioCsv(problem));
    expect(parsed.scenarios[0]).toEqual(problem);
  });

  it("atribui novo id ao importar cenário com id já existente", () => {
    const imported = cloneSample();
    const merged = mergeImportedScenarios([sampleProblem], [imported, imported]);
    expect(merged).toHaveLength(3);
    expect(merged[0].id).toBe(sampleProblem.id);
    expect(merged[1].id).not.toBe(sampleProblem.id);
    expect(merged[2].id).not.toBe(merged[1].id);
  });

  it("preserva o estado mais recente ao mesclar e seleciona o primeiro importado após colisão", () => {
    const recentlyEdited = cloneSample();
    recentlyEdited.name = "Cenário editado durante a leitura";
    recentlyEdited.v = 0.75;
    const recentlyCreated = cloneSample();
    recentlyCreated.id = "cenario-criado-durante-leitura";
    recentlyCreated.name = "Cenário criado durante a leitura";
    const latestScenarios = [recentlyEdited, recentlyCreated];
    const imported = cloneSample();

    const merged = mergeImportedScenarios(latestScenarios, [imported]);
    const firstImported = merged[latestScenarios.length];

    expect(merged.slice(0, latestScenarios.length)).toEqual(latestScenarios);
    expect(firstImported).toBeDefined();
    expect(firstImported?.id).not.toBe(imported.id);
    expect(firstImported?.name).toBe("Seleção de fornecedores");
  });

  it("torna nomes importados repetidos visivelmente únicos sem mutar a entrada", () => {
    const existing = cloneSample();
    existing.name = " Fornecedores ";
    const first = cloneSample();
    first.name = "fornecedores";
    const second = cloneSample();
    second.name = "FORNECEDORES";
    second.id = "cenario-extra";
    const third = cloneSample();
    third.name = "Fornecedores (2)";
    third.id = "cenario-terceiro";
    const imported = [first, second, third];
    const originalNames = imported.map((scenario) => scenario.name);

    const merged = mergeImportedScenarios([existing], imported);

    expect(merged.slice(1).map((scenario) => scenario.name)).toEqual([
      "fornecedores (2)",
      "FORNECEDORES (3)",
      "Fornecedores (2) (2)",
    ]);
    expect(new Set(merged.map((scenario) => scenario.name.trim().toLowerCase())).size).toBe(4);
    expect(imported.map((scenario) => scenario.name)).toEqual(originalNames);
    expect(imported[0]).toBe(first);
  });
});
