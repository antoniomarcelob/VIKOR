"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/cn";

interface StepCardProps {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  children: ReactNode;
  defaultOpen?: boolean;
  actions?: ReactNode;
}

export function StepCard({
  id,
  number,
  title,
  subtitle,
  children,
  defaultOpen = true,
  actions,
}: StepCardProps) {
  const [open, setOpen] = useState(defaultOpen);
  const contentId = `${id}-conteudo`;
  const titleId = `${id}-titulo`;

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex items-start gap-3 p-4 sm:gap-4 sm:p-5">
        <span
          aria-hidden="true"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-navy-200 bg-navy-50 text-sm font-bold text-navy-800"
        >
          {String(number).padStart(2, "0")}
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            aria-controls={contentId}
            className="group flex w-full items-start justify-between gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            <span className="min-w-0">
              <span
                id={titleId}
                className="block text-base font-bold tracking-tight text-slate-900 sm:text-lg"
              >
                {title}
              </span>
              <span className="mt-0.5 block text-xs leading-5 text-slate-500 sm:text-sm">
                {subtitle}
              </span>
            </span>
            <span className="flex items-center gap-2 pt-0.5">
              {actions}
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:text-slate-600",
                  open && "rotate-180",
                )}
              />
            </span>
          </button>
        </div>
      </div>
      <div
        id={contentId}
        hidden={!open}
        className="border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5 sm:pb-6"
      >
        {children}
      </div>
    </section>
  );
}
