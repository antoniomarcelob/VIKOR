import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

type NoticeTone = "info" | "success" | "warning" | "danger";

const styles: Record<NoticeTone, string> = {
  info: "border-slate-200 bg-slate-50 text-slate-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  danger: "border-rose-200 bg-rose-50 text-rose-900",
};

const icons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
};

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: NoticeTone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon = icons[tone];

  return (
    <div
      className={cn("flex gap-3 rounded-xl border p-3.5 text-sm leading-6", styles[tone], className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={cn(title && "mt-0.5")}>{children}</div>
      </div>
    </div>
  );
}

export function IncompleteNotice({
  status,
  issues,
}: {
  status: "incomplete" | "invalid" | "complete";
  issues: Array<{ message: string }>;
}) {
  if (status === "complete") return null;

  return (
    <Notice
      tone={status === "invalid" ? "danger" : "warning"}
      title={
        status === "invalid"
          ? "Corrija os dados inválidos para calcular esta etapa"
          : "Esta etapa ainda não pode ser calculada"
      }
    >
      <p>
        {status === "invalid"
          ? "Há valores fora do domínio matemático do VIKOR."
          : "O motor não exibe resultados parciais para evitar rankings falsos."}{" "}
        <a href="#status-cenario" className="font-semibold underline underline-offset-2">
          Veja as {issues.length} pendência(s) no topo.
        </a>
      </p>
      {issues.length > 0 ? (
        <ul className="mt-2 space-y-1 text-xs leading-5">
          {issues.slice(0, 4).map((issue, index) => (
            <li key={`${issue.message}-${index}`} className="flex gap-1.5">
              <span aria-hidden="true" className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current" />
              <span>{issue.message}</span>
            </li>
          ))}
          {issues.length > 4 ? (
            <li className="pl-2.5 text-[11px] opacity-75">
              + {issues.length - 4} pendência(s) no painel de status.
            </li>
          ) : null}
        </ul>
      ) : null}
    </Notice>
  );
}
