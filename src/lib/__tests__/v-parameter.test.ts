import { describe, expect, it } from "vitest";

import { describeVSliderValue, formatVForAnnouncement } from "@/lib/v-parameter";

describe("formatVForAnnouncement", () => {
  it("preserva valores finitos sem arredondamento enganoso", () => {
    expect(formatVForAnnouncement(-0.001)).toBe("-0.001");
    expect(formatVForAnnouncement(1.0000001)).toBe("1.0000001");
    expect(formatVForAnnouncement(0.5)).toBe("0.5");
  });

  it("normaliza zero negativo", () => {
    expect(formatVForAnnouncement(-0)).toBe("0");
  });

  it("retorna representação textual para valores não finitos", () => {
    expect(formatVForAnnouncement(Number.POSITIVE_INFINITY)).toBe("Infinity");
    expect(formatVForAnnouncement(Number.NaN)).toBe("NaN");
  });
});

describe("describeVSliderValue", () => {
  it("descreve valor nulo com o valor exibido no controle", () => {
    expect(describeVSliderValue(null, 0.5)).toBe(
      "v não definido; o controle mostra 0.50.",
    );
  });

  it("descreve valor não finito com o valor exibido no controle", () => {
    expect(describeVSliderValue(Number.POSITIVE_INFINITY, 0.5)).toBe(
      "v informado não é finito; o controle mostra 0.50.",
    );
  });

  it("anuncia valor fora do intervalo sem arredondamento enganoso e mostra o controle clampado", () => {
    expect(describeVSliderValue(-0.001, 0)).toBe(
      "v informado igual a -0.001, fora do intervalo de 0 a 1; o controle mostra 0.00, no limite permitido.",
    );
    expect(describeVSliderValue(1.0000001, 1)).toBe(
      "v informado igual a 1.0000001, fora do intervalo de 0 a 1; o controle mostra 1.00, no limite permitido.",
    );
  });

  it("descreve valores válidos sem esconder o valor informado", () => {
    expect(describeVSliderValue(0.5, 0.5)).toBe("v igual a 0.5.");
    expect(describeVSliderValue(0, 0)).toBe("v igual a 0.");
    expect(describeVSliderValue(1, 1)).toBe("v igual a 1.");
  });
});
