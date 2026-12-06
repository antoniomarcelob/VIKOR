"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/cn";
import { formatEditableNumber, parseEditableNumber } from "@/lib/format";

interface NumericInputProps {
  id?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  describedBy?: string;
  disabled?: boolean;
}

/**
 * Entrada numérica controlada com rascunho local em texto. Isso preserva
 * "0,", "0." e o foco do usuário sem remontar a célula, enquanto o modelo
 * recebe apenas números finitos (ou null para campo vazio).
 */
export function NumericInput({
  id,
  value,
  onChange,
  ariaLabel,
  placeholder = "—",
  className,
  inputClassName,
  describedBy,
  disabled,
}: NumericInputProps) {
  const [text, setText] = useState(() => formatEditableNumber(value));
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (document.activeElement === inputRef.current) return;
    setText(formatEditableNumber(value));
  }, [value]);

  const parsed = parseEditableNumber(text);
  const invalid = text.trim() !== "" && parsed === null;

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      value={text}
      aria-label={ariaLabel}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(event) => {
        const nextText = event.target.value;
        setText(nextText);
        if (nextText.trim() === "") {
          onChange(null);
          return;
        }
        const nextValue = parseEditableNumber(nextText);
        if (nextValue !== null) onChange(nextValue);
      }}
      onBlur={() => {
        if (text.trim() === "" || parseEditableNumber(text) === null) {
          setText(formatEditableNumber(value));
        }
      }}
      className={cn(
        "h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900 shadow-xs transition-colors placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 disabled:bg-slate-100 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-500/10",
        className,
        inputClassName,
      )}
    />
  );
}
