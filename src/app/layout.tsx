import type { Metadata } from "next";
import { Scale } from "lucide-react";
import type { ReactNode } from "react";

import { ResetVikorButton } from "@/components/vikor/ResetVikorButton";

import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "VIKOR · Decisão multicritério transparente",
  description:
    "Aplicação didática e funcional do método VIKOR: matriz de desempenho, pesos normalizados, ranking S/R/Q, auditoria C1/C2 e conjunto de compromisso.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-navy-900 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Ir para o conteúdo
        </a>

        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/88 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <a
              href="#inicio"
              className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
              aria-label="VIKOR, ir para o início"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
                <Scale aria-hidden="true" className="h-4.5 w-4.5" />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-extrabold tracking-[0.18em] text-navy-900">
                  VIKOR
                </span>
                <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                  decisão multicritério
                </span>
              </span>
            </a>

            <nav className="flex items-center gap-1 text-sm" aria-label="Navegação principal">
              <a
                href="#etapas"
                className="hidden rounded-lg px-3 py-2 font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
              >
                Método
              </a>
              <a
                href="#cenario"
                className="rounded-lg px-3 py-2 font-semibold text-teal-800 transition-colors hover:bg-teal-50"
              >
                Editor
              </a>
              <span className="ml-2 hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 md:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Cálculo local
              </span>
            </nav>
          </div>
        </header>

        <main id="conteudo">{children}</main>

        <footer className="mt-14 border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              <span className="font-semibold text-slate-700">VIKOR</span> · implementação didática
              do método de compromisso multicritério.
            </p>
            <div className="flex flex-col items-end gap-2">
              <p className="text-xs">
                Os dados permanecem neste navegador. Nenhum cálculo é enviado a um servidor.
              </p>
              <ResetVikorButton />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
