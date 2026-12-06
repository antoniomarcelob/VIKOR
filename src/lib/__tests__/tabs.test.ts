import { describe, expect, it } from "vitest";

import { moveTabFocus } from "@/lib/tabs";

const ids = ["config", "calc", "result"] as const;

describe("moveTabFocus", () => {
  it("avança com ArrowRight e circula do último para o primeiro", () => {
    expect(moveTabFocus(ids, "config", "ArrowRight")).toBe("calc");
    expect(moveTabFocus(ids, "calc", "ArrowRight")).toBe("result");
    expect(moveTabFocus(ids, "result", "ArrowRight")).toBe("config");
  });

  it("retrocede com ArrowLeft e circula do primeiro para o último", () => {
    expect(moveTabFocus(ids, "result", "ArrowLeft")).toBe("calc");
    expect(moveTabFocus(ids, "calc", "ArrowLeft")).toBe("config");
    expect(moveTabFocus(ids, "config", "ArrowLeft")).toBe("result");
  });

  it("vai para o primeiro com Home e para o último com End", () => {
    expect(moveTabFocus(ids, "calc", "Home")).toBe("config");
    expect(moveTabFocus(ids, "calc", "End")).toBe("result");
    expect(moveTabFocus(ids, "config", "End")).toBe("result");
    expect(moveTabFocus(ids, "result", "Home")).toBe("config");
  });

  it("ignora teclas irrelevantes", () => {
    expect(moveTabFocus(ids, "calc", "Enter")).toBeNull();
    expect(moveTabFocus(ids, "calc", " ")).toBeNull();
    expect(moveTabFocus(ids, "calc", "Tab")).toBeNull();
    expect(moveTabFocus(ids, "calc", "ArrowDown")).toBeNull();
  });

  it("ignora uma lista vazia ou um item atual desconhecido", () => {
    expect(moveTabFocus([], "config" as const, "ArrowRight")).toBeNull();
    expect(moveTabFocus(ids, "desconhecido" as (typeof ids)[number], "ArrowRight")).toBeNull();
  });
});
