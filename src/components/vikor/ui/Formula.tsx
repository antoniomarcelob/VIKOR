"use client";

import katex from "katex";
import { useMemo } from "react";

import { cn } from "@/lib/cn";

interface FormulaProps {
  math: string;
  block?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Renderização local de KaTeX. A string é construída pelo código da aplicação
 * (números e símbolos), nunca a partir de HTML digitado pelo usuário.
 */
export function Formula({ math, block = false, ariaLabel, className }: FormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
        strict: "ignore",
        trust: false,
        output: "html",
      });
    } catch {
      return null;
    }
  }, [block, math]);

  if (!html) {
    return (
      <code
        aria-label={ariaLabel ?? math}
        className={cn("break-all rounded bg-slate-100 px-2 py-1 text-xs", className)}
      >
        {math}
      </code>
    );
  }

  return (
    <div
      role="img"
      aria-label={ariaLabel ?? math}
      className={cn(
        "max-w-full text-slate-800",
        block ? "overflow-x-auto py-1" : "inline-block align-middle",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
